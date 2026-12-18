const STATIC_CACHE = "halden-static-v4";
const PAGE_CACHE = "halden-pages-v4";

const PRECACHE_URLS = [
  "/icons/halden.svg",
  "/icons/halden-180.png",
  "/icons/halden-192.png",
  "/icons/halden-512.png",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== PAGE_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "HALDEN_CLEAR_CACHES") {
    event.waitUntil(caches.delete(PAGE_CACHE).catch(() => undefined));
  }
});

// Web Push: display incoming follow-up reminders on desktop and mobile PWA
self.addEventListener("push", (event) => {
  let payload = {
    title: "Halden",
    body: "Vous avez des relances à consulter.",
    url: "/",
    tag: "halden-notification",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || payload.body,
        url: parsed.url || "/",
        tag: parsed.tag || payload.tag,
      };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/halden-192.png",
      badge: "/icons/halden-192.png",
      tag: payload.tag,
      data: { url: payload.url },
    }),
  );
});

// Focus an open Halden window or open a new one when the user taps a notification
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawTarget =
    (event.notification.data && event.notification.data.url) || "/";
  let targetUrl = "/";
  try {
    const resolved = new URL(rawTarget, self.location.origin);
    if (resolved.origin === self.location.origin) {
      targetUrl = `${resolved.pathname}${resolved.search}${resolved.hash}`;
    }
  } catch {
    targetUrl = "/";
  }

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(self.location.origin) && "focus" in client) {
            if ("navigate" in client) {
              return client.navigate(targetUrl).then(() => client.focus());
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      }),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API or auth endpoints in the Service Worker
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/login")) {
    return;
  }

  // Cache-first for immutable Next.js static bundles, fonts, and PWA icons
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest";

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
    return;
  }

  // Network-first with cached HTML fallback for app navigations
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && !response.redirected) {
            const copy = response.clone();
            caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const homeCached = await caches.match("/");
          if (homeCached) return homeCached;
          return new Response(
            "<!doctype html><html lang='fr'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Halden — Hors ligne</title><style>body{font-family:system-ui,sans-serif;background:#F5F1EA;color:#252525;padding:32px;max-width:480px;margin:0 auto;line-height:1.5}h1{font-size:20px}p{color:#443A35;font-size:14px}</style></head><body><h1>Hors ligne</h1><p>Cette page n'est pas encore en cache. Reconnectez-vous puis rechargez Halden.</p></body></html>",
            {
              status: 503,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            },
          );
        }),
    );
  }
});
