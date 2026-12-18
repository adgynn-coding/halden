"use client";

import {
  IconBell,
  IconBellCheck,
  IconDownload,
  IconLogout,
  IconMoon,
  IconRefresh,
  IconSun,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  clearOfflineData,
  flushOutbox,
  readOutboxActions,
  subscribeOutboxChanges,
} from "@/lib/offline/store";

type Theme = "light" | "dark";

type SupportState =
  | "checking"
  | "unsupported"
  | "ios-install-required"
  | "unconfigured"
  | "ready";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function applyTheme(next: Theme) {
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem("halden-theme", next);
  } catch {
    // Ignore storage errors
  }
  const color = next === "dark" ? "#252525" : "#F5F1EA";
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute("content", color));
}

export function SettingsClient({
  userName,
  userEmail,
  prospectCount,
}: {
  userName: string;
  userEmail: string;
  prospectCount: number;
}) {
  const router = useRouter();

  // Theme state
  const [theme, setTheme] = useState<Theme>("light");

  // Push notification state
  const [pushSupport, setPushSupport] = useState<SupportState>("checking");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [deviceCount, setDeviceCount] = useState(0);
  const [permission, setPermission] =
    useState<NotificationPermission>("default");
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  // Offline / cache state
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [cacheFeedback, setCacheFeedback] = useState<string | null>(null);

  // Sign-out state
  const [signingOut, setSigningOut] = useState(false);

  const loadPushState = useCallback(async () => {
    if (typeof window === "undefined") return;

    const ua = navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isIos && !isStandalone) {
      setPushSupport("ios-install-required");
      return;
    }

    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setPushSupport("unsupported");
      return;
    }

    setPermission(Notification.permission);

    try {
      const res = await fetch("/api/push/subscription");
      if (!res.ok) return;
      const data = (await res.json()) as {
        configured: boolean;
        publicKey: string | null;
        count: number;
        endpoints: string[];
      };

      if (!data.configured || !data.publicKey) {
        setPushSupport("unconfigured");
        return;
      }

      setPublicKey(data.publicKey);
      setDeviceCount(data.count);

      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      setSubscribed(
        Boolean(existing && data.endpoints.includes(existing.endpoint)),
      );
      setPushSupport("ready");
    } catch {
      setPushSupport("ready");
    }
  }, []);

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "dark" || current === "light") {
      setTheme(current);
    }

    void loadPushState();
    void readOutboxActions().then((a) => setPendingCount(a.length));
    return subscribeOutboxChanges(() => {
      void readOutboxActions().then((a) => setPendingCount(a.length));
    });
  }, [loadPushState]);

  const handleSelectTheme = (next: Theme) => {
    setTheme(next);
    applyTheme(next);
  };

  const handleEnablePush = async () => {
    if (!publicKey) return;
    setPushBusy(true);
    setPushFeedback(null);

    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") {
        setPushFeedback({
          tone: "error",
          text: "Autorisation refusée dans le navigateur.",
        });
        return;
      }

      const registration =
        (await navigator.serviceWorker.getRegistration("/")) ??
        (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const json = subscription.toJSON();
      const res = await fetch("/api/push/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: { p256dh: json.keys?.p256dh, auth: json.keys?.auth },
        }),
      });

      if (!res.ok) {
        setPushFeedback({
          tone: "error",
          text: "Impossible d'enregistrer cet appareil.",
        });
        return;
      }

      setSubscribed(true);
      setDeviceCount((c) => Math.max(c, 1));
      setPushFeedback({
        tone: "success",
        text: "Rappels activés sur cet appareil.",
      });
    } catch {
      setPushFeedback({
        tone: "error",
        text: "Échec de l'activation. Vérifiez votre connexion.",
      });
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisablePush = async () => {
    setPushBusy(true);
    setPushFeedback(null);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push/subscription", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setSubscribed(false);
      setDeviceCount((c) => Math.max(0, c - 1));
      setPushFeedback({
        tone: "success",
        text: "Rappels désactivés sur cet appareil.",
      });
    } catch {
      setPushFeedback({
        tone: "error",
        text: "Impossible de désactiver pour le moment.",
      });
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestPush = async () => {
    setPushBusy(true);
    setPushFeedback(null);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      if (!res.ok) {
        setPushFeedback({ tone: "error", text: "Échec de l'envoi." });
        return;
      }
      const data = (await res.json()) as { sent: number };
      setPushFeedback({
        tone: data.sent > 0 ? "success" : "error",
        text:
          data.sent > 0
            ? `Notification envoyée (${data.sent} appareil${data.sent > 1 ? "s" : ""}).`
            : "Aucun appareil joint. Réactivez les rappels.",
      });
    } catch {
      setPushFeedback({ tone: "error", text: "Réseau indisponible." });
    } finally {
      setPushBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setCacheFeedback(null);
    try {
      const result = await flushOutbox({ force: true });
      setPendingCount(result.remainingCount);
      setCacheFeedback(
        result.error
          ? result.error
          : result.syncedCount > 0
            ? `${result.syncedCount} modification(s) synchronisée(s).`
            : "Aucune modification en attente.",
      );
      if (result.syncedCount > 0) {
        router.refresh();
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleClearCache = async () => {
    await clearOfflineData();
    setPendingCount(0);
    setCacheFeedback("Cache local vidé.");
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await clearOfflineData();
      await authClient.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="max-w-2xl divide-y divide-hairline border-y border-hairline">
      {/* 1. Apparence */}
      <section className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-ink">
            Apparence
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Thème appliqué sur cet appareil.
          </p>
        </div>
        <div className="flex items-center gap-2" role="group" aria-label="Thème">
          <button
            type="button"
            aria-pressed={theme === "light"}
            onClick={() => handleSelectTheme("light")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-md px-3.5 text-sm font-medium ${
              theme === "light" ? "btn-primary" : "btn-secondary"
            }`}
          >
            <IconSun size={18} stroke={1.5} aria-hidden="true" />
            <span>Clair</span>
          </button>
          <button
            type="button"
            aria-pressed={theme === "dark"}
            onClick={() => handleSelectTheme("dark")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-md px-3.5 text-sm font-medium ${
              theme === "dark" ? "btn-primary" : "btn-secondary"
            }`}
          >
            <IconMoon size={18} stroke={1.5} aria-hidden="true" />
            <span>Sombre</span>
          </button>
        </div>
      </section>

      {/* 2. Notifications Push */}
      <section className="space-y-3 py-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-ink">
              Notifications de relance
            </h2>
            {pushSupport === "ios-install-required" ? (
              <p className="text-xs text-ink-secondary">
                Sur iPhone, ajoutez Halden à l&apos;écran d&apos;accueil via
                Safari pour activer les notifications.
              </p>
            ) : pushSupport === "unsupported" ? (
              <p className="text-xs text-ink-secondary">
                Non pris en charge par ce navigateur.
              </p>
            ) : pushSupport === "unconfigured" ? (
              <p className="text-xs text-ink-secondary">
                Clés VAPID absentes sur le serveur.
              </p>
            ) : (
              <p className="text-xs text-ink-secondary">
                {subscribed
                  ? `Actives sur cet appareil (${deviceCount} enregistré${deviceCount > 1 ? "s" : ""}). Rappels à 8h et 14h (Abidjan).`
                  : permission === "denied"
                    ? "Autorisation bloquée dans les réglages du navigateur."
                    : "Rappels automatiques à 8h et 14h (Abidjan) dès qu'une relance est due."}
              </p>
            )}
          </div>

          {pushSupport === "ready" ? (
            <div className="flex flex-wrap items-center gap-2">
              {subscribed ? (
                <>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleTestPush()}
                    className="btn-primary inline-flex min-h-11 items-center gap-1.5 rounded-md px-3.5 text-sm font-medium disabled:opacity-60"
                  >
                    <IconBellCheck size={18} stroke={1.5} aria-hidden="true" />
                    <span>Tester</span>
                  </button>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleDisablePush()}
                    className="btn-secondary min-h-11 rounded-md px-3.5 text-sm font-medium disabled:opacity-60"
                  >
                    Désactiver
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={() => void handleEnablePush()}
                  className="btn-primary inline-flex min-h-11 items-center gap-1.5 rounded-md px-4 text-sm font-medium disabled:opacity-60"
                >
                  <IconBell size={18} stroke={1.5} aria-hidden="true" />
                  <span>{pushBusy ? "Activation..." : "Activer"}</span>
                </button>
              )}
            </div>
          ) : null}
        </div>

        {pushFeedback ? (
          <p
            role={pushFeedback.tone === "error" ? "alert" : "status"}
            className={`border-l-2 pl-3 text-xs font-medium ${
              pushFeedback.tone === "error"
                ? "border-danger text-danger"
                : "border-success text-success"
            }`}
          >
            {pushFeedback.text}
          </p>
        ) : null}
      </section>

      {/* 3. Données & Hors-ligne */}
      <section className="space-y-4 py-6">
        <div>
          <h2 className="font-display text-base font-bold text-ink">
            Données et hors-ligne
          </h2>
          <p className="tabular-nums mt-0.5 text-xs text-ink-secondary">
            {prospectCount} prospect{prospectCount > 1 ? "s" : ""} enregistré
            {prospectCount > 1 ? "s" : ""} — {pendingCount} en attente de
            synchro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/prospects/export"
            download
            className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-md px-3.5 text-sm font-medium"
          >
            <IconDownload size={18} stroke={1.5} aria-hidden="true" />
            <span>Exporter CSV</span>
          </a>
          <Link
            href="/prospects/import"
            className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-md px-3.5 text-sm font-medium"
          >
            <IconUpload size={18} stroke={1.5} aria-hidden="true" />
            <span>Importer CSV</span>
          </Link>
          {pendingCount > 0 ? (
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleSyncNow()}
              className="btn-primary inline-flex min-h-11 items-center gap-2 rounded-md px-3.5 text-sm font-medium disabled:opacity-60"
            >
              <IconRefresh size={18} stroke={1.5} aria-hidden="true" />
              <span>{syncing ? "Synchro..." : "Synchroniser"}</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void handleClearCache()}
            className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-md px-3.5 text-sm font-medium"
          >
            <IconTrash size={18} stroke={1.5} aria-hidden="true" />
            <span>Vider le cache local</span>
          </button>
        </div>

        {cacheFeedback ? (
          <p role="status" className="text-xs font-medium text-ink-secondary">
            {cacheFeedback}
          </p>
        ) : null}
      </section>

      {/* 4. Informations & légal */}
      <section className="space-y-3 py-6">
        <h2 className="font-display text-base font-bold text-ink">
          Informations légales
        </h2>
        <div className="flex flex-wrap gap-5 text-sm text-ink-secondary">
          <Link
            href="/presentation"
            className="py-1 underline-offset-4 hover:text-ink hover:underline"
          >
            Page de présentation
          </Link>
          <Link
            href="/cgu"
            className="py-1 underline-offset-4 hover:text-ink hover:underline"
          >
            CGU
          </Link>
          <Link
            href="/confidentialite"
            className="py-1 underline-offset-4 hover:text-ink hover:underline"
          >
            Confidentialité et RGPD
          </Link>
        </div>
      </section>

      {/* 5. Compte & Déconnexion */}
      <section className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-ink">Compte</h2>
          <p className="truncate text-sm text-ink-secondary">{userName}</p>
          <p className="truncate text-xs text-ink-muted">{userEmail}</p>
        </div>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-danger px-4 text-sm font-medium text-danger disabled:opacity-60"
        >
          <IconLogout size={18} stroke={1.5} aria-hidden="true" />
          <span>{signingOut ? "Déconnexion..." : "Se déconnecter"}</span>
        </button>
      </section>
    </div>
  );
}
