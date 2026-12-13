"use client";

import { IconBell, IconBellCheck, IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useState } from "react";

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

type SupportState =
  | "checking"
  | "unsupported"
  | "ios-install-required"
  | "unconfigured"
  | "ready";

export function PushNotificationsButton({
  open,
  onToggle,
  subscribed,
}: {
  open: boolean;
  onToggle: () => void;
  subscribed: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-label={
        subscribed ? "Notifications actives" : "Gérer les notifications"
      }
      className="btn-secondary inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-3 text-sm font-medium"
    >
      {subscribed ? (
        <IconBellCheck size={18} stroke={1.5} aria-hidden="true" />
      ) : (
        <IconBell size={18} stroke={1.5} aria-hidden="true" />
      )}
    </button>
  );
}

export function PushNotificationsPanel({
  open,
  onClose,
  onSubscriptionChange,
}: {
  open: boolean;
  onClose: () => void;
  onSubscriptionChange: (subscribed: boolean) => void;
}) {
  const [support, setSupport] = useState<SupportState>("checking");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [deviceCount, setDeviceCount] = useState(0);
  const [permission, setPermission] =
    useState<NotificationPermission>("default");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const loadState = useCallback(async () => {
    if (typeof window === "undefined") return;

    const ua = navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isIos && !isStandalone) {
      setSupport("ios-install-required");
      return;
    }

    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setSupport("unsupported");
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
        setSupport("unconfigured");
        return;
      }

      setPublicKey(data.publicKey);
      setDeviceCount(data.count);

      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const isThisDeviceSubscribed = Boolean(
        existing && data.endpoints.includes(existing.endpoint),
      );
      setSubscribed(isThisDeviceSubscribed);
      onSubscriptionChange(isThisDeviceSubscribed);
      setSupport("ready");
    } catch {
      setSupport("ready");
    }
  }, [onSubscriptionChange]);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const handleEnable = async () => {
    if (!publicKey) return;
    setBusy(true);
    setFeedback(null);

    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") {
        setFeedback({
          tone: "error",
          text: "Autorisation refusée. Activez les notifications dans les réglages du navigateur.",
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
          keys: {
            p256dh: json.keys?.p256dh,
            auth: json.keys?.auth,
          },
        }),
      });

      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: "Impossible d'enregistrer cet appareil.",
        });
        return;
      }

      setSubscribed(true);
      setDeviceCount((c) => Math.max(c, 1));
      onSubscriptionChange(true);
      setFeedback({
        tone: "success",
        text: "Rappels activés sur cet appareil.",
      });
    } catch {
      setFeedback({
        tone: "error",
        text: "Échec de l'activation. Vérifiez votre connexion.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    setFeedback(null);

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
      onSubscriptionChange(false);
      setFeedback({
        tone: "success",
        text: "Rappels désactivés sur cet appareil.",
      });
    } catch {
      setFeedback({
        tone: "error",
        text: "Impossible de désactiver pour le moment.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      if (!res.ok) {
        setFeedback({ tone: "error", text: "Échec de l'envoi du test." });
        return;
      }
      const data = (await res.json()) as { sent: number };
      setFeedback({
        tone: data.sent > 0 ? "success" : "error",
        text:
          data.sent > 0
            ? `Notification envoyée (${data.sent} appareil${data.sent > 1 ? "s" : ""}).`
            : "Aucun appareil joint. Réactivez les notifications.",
      });
    } catch {
      setFeedback({ tone: "error", text: "Réseau indisponible." });
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <section
      aria-label="Rappels par notification"
      className="border-b border-hairline bg-subtle px-4 py-4 lg:px-8"
    >
      <div className="mx-auto flex max-w-[1120px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-ink">
              Notifications de relance
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le panneau notifications"
              className="btn-secondary inline-flex min-h-9 min-w-9 items-center justify-center rounded-md sm:hidden"
            >
              <IconX size={16} stroke={1.5} aria-hidden="true" />
            </button>
          </div>

          {support === "ios-install-required" ? (
            <p className="text-xs text-ink-secondary">
              Sur iPhone, ajoutez Halden à l&apos;écran d&apos;accueil (Partager
              puis Sur l&apos;écran d&apos;accueil) pour activer les
              notifications.
            </p>
          ) : support === "unsupported" ? (
            <p className="text-xs text-ink-secondary">
              Les notifications push ne sont pas prises en charge par ce
              navigateur.
            </p>
          ) : support === "unconfigured" ? (
            <p className="text-xs text-ink-secondary">
              Clés VAPID absentes sur le serveur.
            </p>
          ) : (
            <p className="text-xs text-ink-secondary">
              {subscribed
                ? `Actives sur cet appareil (${deviceCount} appareil${deviceCount > 1 ? "s" : ""} enregistré${deviceCount > 1 ? "s" : ""}). Rappels à 8h et 14h (Abidjan) si vous avez des relances.`
                : permission === "denied"
                  ? "Autorisation bloquée dans le navigateur."
                  : "Recevez un rappel à 8h et 14h (Abidjan) dès que vous avez des prospects à relancer."}
            </p>
          )}

          {feedback ? (
            <p
              role={feedback.tone === "error" ? "alert" : "status"}
              className={`text-xs font-medium ${
                feedback.tone === "error" ? "text-danger" : "text-success"
              }`}
            >
              {feedback.text}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {support === "ready" ? (
            subscribed ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleTest()}
                  className="btn-primary min-h-11 rounded-md px-3.5 text-sm font-medium disabled:opacity-60"
                >
                  Tester
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDisable()}
                  className="btn-secondary min-h-11 rounded-md px-3.5 text-sm font-medium disabled:opacity-60"
                >
                  Désactiver
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleEnable()}
                className="btn-primary min-h-11 rounded-md px-4 text-sm font-medium disabled:opacity-60"
              >
                {busy ? "Activation..." : "Activer"}
              </button>
            )
          ) : null}

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panneau notifications"
            className="btn-secondary hidden min-h-11 min-w-11 items-center justify-center rounded-md sm:inline-flex"
          >
            <IconX size={16} stroke={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
