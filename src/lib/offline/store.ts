"use client";

import type { CachedProspect, OutboxAction } from "./types";

const DB_NAME = "halden-offline-v1";
const DB_VERSION = 1;
const STORE_PROSPECTS = "prospects";
const STORE_OUTBOX = "outbox";
const OUTBOX_EVENT = "halden:outbox-changed";

function hasIndexedDb(): boolean {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROSPECTS)) {
        db.createObjectStore(STORE_PROSPECTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        db.createObjectStore(STORE_OUTBOX, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function notifyOutboxChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OUTBOX_EVENT));
  }
}

export function subscribeOutboxChanges(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(OUTBOX_EVENT, listener);
  return () => window.removeEventListener(OUTBOX_EVENT, listener);
}

export async function saveCachedProspects(
  rows: readonly CachedProspect[],
): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROSPECTS, "readwrite");
      const store = tx.objectStore(STORE_PROSPECTS);
      store.clear();
      for (const row of rows) {
        store.put(row);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export async function readCachedProspects(): Promise<CachedProspect[]> {
  if (!hasIndexedDb()) return [];
  try {
    const db = await openDatabase();
    const rows = await new Promise<CachedProspect[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROSPECTS, "readonly");
      const req = tx.objectStore(STORE_PROSPECTS).getAll();
      req.onsuccess = () => resolve((req.result as CachedProspect[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows;
  } catch {
    return [];
  }
}

export async function readOutboxActions(): Promise<OutboxAction[]> {
  if (!hasIndexedDb()) return [];
  try {
    const db = await openDatabase();
    const actions = await new Promise<OutboxAction[]>((resolve, reject) => {
      const tx = db.transaction(STORE_OUTBOX, "readonly");
      const req = tx.objectStore(STORE_OUTBOX).getAll();
      req.onsuccess = () => resolve((req.result as OutboxAction[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return actions.sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    return [];
  }
}

export async function enqueueOutboxAction(action: OutboxAction): Promise<void> {
  if (!hasIndexedDb()) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_OUTBOX, "readwrite");
    tx.objectStore(STORE_OUTBOX).put(action);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  notifyOutboxChanged();
}

export async function removeOutboxAction(id: string): Promise<void> {
  if (!hasIndexedDb()) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_OUTBOX, "readwrite");
    tx.objectStore(STORE_OUTBOX).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  notifyOutboxChanged();
}

export async function clearOfflineData(): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: "HALDEN_CLEAR_CACHES",
    });
  }
  if (!hasIndexedDb()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_PROSPECTS, STORE_OUTBOX], "readwrite");
      tx.objectStore(STORE_PROSPECTS).clear();
      tx.objectStore(STORE_OUTBOX).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    notifyOutboxChanged();
  } catch {
    // Ignore errors during logout cleanup
  }
}

export type FlushResult = {
  syncedCount: number;
  remainingCount: number;
  error: string | null;
};

let activeFlush: Promise<FlushResult> | null = null;

/**
 * Replays queued offline mutations sequentially against the authenticated Halden API.
 * Maps temporary offline IDs to real server IDs for dependent edits queued while offline.
 */
export function flushOutbox(options?: { force?: boolean }): Promise<FlushResult> {
  if (activeFlush) return activeFlush;
  activeFlush = runFlush(options?.force ?? false).finally(() => {
    activeFlush = null;
  });
  return activeFlush;
}

async function runFlush(force: boolean): Promise<FlushResult> {
  if (!force && typeof navigator !== "undefined" && !navigator.onLine) {
    const pending = await readOutboxActions();
    return { syncedCount: 0, remainingCount: pending.length, error: null };
  }

  const actions = await readOutboxActions();
  if (actions.length === 0) {
    return { syncedCount: 0, remainingCount: 0, error: null };
  }

  const tempIdMap = new Map<string, string>();
  let syncedCount = 0;

  for (const action of actions) {
    try {
      if (action.kind === "create") {
        const res = await fetch("/api/prospects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(action.payload),
        });
        if (res.status === 401) {
          return {
            syncedCount,
            remainingCount: actions.length - syncedCount,
            error: "Session expirée. Reconnectez-vous pour synchroniser.",
          };
        }
        if (!res.ok) {
          return {
            syncedCount,
            remainingCount: actions.length - syncedCount,
            error: `Erreur serveur (${res.status}). Réessayez.`,
          };
        }
        const data = (await res.json()) as { prospect?: { id: string } };
        if (data.prospect?.id) {
          tempIdMap.set(action.tempId, data.prospect.id);
        }
        await removeOutboxAction(action.id);
        syncedCount += 1;
      } else if (action.kind === "update") {
        const resolvedId = tempIdMap.get(action.targetId) ?? action.targetId;
        const res = await fetch(`/api/prospects/${resolvedId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(action.payload),
        });
        if (res.status === 401) {
          return {
            syncedCount,
            remainingCount: actions.length - syncedCount,
            error: "Session expirée. Reconnectez-vous pour synchroniser.",
          };
        }
        if (!res.ok && res.status !== 404) {
          return {
            syncedCount,
            remainingCount: actions.length - syncedCount,
            error: `Erreur serveur (${res.status}). Réessayez.`,
          };
        }
        await removeOutboxAction(action.id);
        syncedCount += 1;
      } else if (action.kind === "quick") {
        const resolvedId = tempIdMap.get(action.targetId) ?? action.targetId;
        const res = await fetch(`/api/prospects/${resolvedId}/quick`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(action.payload),
        });
        if (res.status === 401) {
          return {
            syncedCount,
            remainingCount: actions.length - syncedCount,
            error: "Session expirée. Reconnectez-vous pour synchroniser.",
          };
        }
        if (!res.ok && res.status !== 404) {
          return {
            syncedCount,
            remainingCount: actions.length - syncedCount,
            error: `Erreur serveur (${res.status}). Réessayez.`,
          };
        }
        await removeOutboxAction(action.id);
        syncedCount += 1;
      } else if (action.kind === "delete") {
        const resolvedId = tempIdMap.get(action.targetId) ?? action.targetId;
        if (!resolvedId.startsWith("offline-")) {
          const res = await fetch(`/api/prospects/${resolvedId}`, {
            method: "DELETE",
            credentials: "same-origin",
          });
          if (res.status === 401) {
            return {
              syncedCount,
              remainingCount: actions.length - syncedCount,
              error: "Session expirée. Reconnectez-vous pour synchroniser.",
            };
          }
          if (!res.ok && res.status !== 404) {
            return {
              syncedCount,
              remainingCount: actions.length - syncedCount,
              error: `Erreur serveur (${res.status}). Réessayez.`,
            };
          }
        }
        await removeOutboxAction(action.id);
        syncedCount += 1;
      }
    } catch {
      const remaining = await readOutboxActions();
      return {
        syncedCount,
        remainingCount: remaining.length,
        error: "Connexion impossible pour le moment. Réessayez.",
      };
    }
  }

  return { syncedCount, remainingCount: 0, error: null };
}
