"use client";

import { IconCloudOff, IconRefresh } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  flushOutbox,
  readOutboxActions,
  subscribeOutboxChanges,
} from "@/lib/offline/store";

export function OfflineStatusBar() {
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const refreshPending = useCallback(async () => {
    const actions = await readOutboxActions();
    setPendingCount(actions.length);
  }, []);

  const triggerSync = useCallback(
    async (force = false) => {
      if (!force && typeof navigator !== "undefined" && !navigator.onLine) {
        return;
      }
      setSyncing(true);
      setSyncError(null);
      try {
        const result = await flushOutbox({ force });
        setPendingCount(result.remainingCount);
        if (result.error) {
          setSyncError(result.error);
        } else {
          setIsOnline(true);
          if (result.syncedCount > 0) {
            router.refresh();
          }
        }
      } finally {
        setSyncing(false);
      }
    },
    [router],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Register Halden Service Worker only in production so local dev on localhost:3000
    // never hijacks other projects sharing the same port.
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      } else {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => undefined);
      }
    }

    setIsOnline(navigator.onLine);
    void refreshPending().then(() => {
      if (navigator.onLine) {
        void triggerSync();
      }
    });

    const handleOnline = () => {
      setIsOnline(true);
      void triggerSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    const unsubscribe = subscribeOutboxChanges(() => {
      void refreshPending();
    });

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      unsubscribe();
    };
  }, [refreshPending, triggerSync]);

  if (isOnline && pendingCount === 0 && !syncError) {
    return null;
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-subtle px-4 py-2.5 text-xs lg:px-8"
    >
      <div className="flex items-center gap-2 font-medium text-warning">
        <IconCloudOff
          size={16}
          stroke={1.5}
          aria-hidden="true"
          className="shrink-0"
        />
        <span>
          {!isOnline
            ? pendingCount > 0
              ? `Hors ligne (${pendingCount} en attente de synchro)`
              : "Hors ligne — lecture en cache et saisie enregistrée localement"
            : syncError
              ? syncError
              : `${pendingCount} modification${pendingCount > 1 ? "s" : ""} en attente de synchro`}
        </span>
      </div>

      {isOnline && pendingCount > 0 ? (
        <button
          type="button"
          onClick={() => void triggerSync(true)}
          disabled={syncing}
          className="btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium disabled:opacity-60"
        >
          <IconRefresh size={14} stroke={1.5} aria-hidden="true" />
          <span>{syncing ? "Synchronisation..." : "Synchroniser"}</span>
        </button>
      ) : null}
    </div>
  );
}
