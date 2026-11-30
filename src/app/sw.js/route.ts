import { NextResponse } from "next/server";

export const dynamic = "force-static";

const BUILD_ID =
  (
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.VERCEL_DEPLOYMENT_ID ||
    String(Date.now())
  ).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || String(Date.now());

const SW_SOURCE = `const CACHE_NAME = "hisaab-shell-${BUILD_ID}";
const PRECACHE_URLS = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-512-maskable.png",
  "/icons/apple-touch-icon.png",
  "/icons/icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  const payload = event.data;
  if (!payload || typeof payload !== "object") return;

  if (payload.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (payload.type === "CACHE_ASSETS" && Array.isArray(payload.urls)) {
    const validUrls = payload.urls.filter(
      (u) => typeof u === "string" && u.startsWith("/")
    );
    if (validUrls.length > 0) {
      event.waitUntil(
        caches.open(CACHE_NAME).then((cache) =>
          Promise.allSettled(
            validUrls.map(async (url) => {
              const existing = await cache.match(url);
              if (!existing) {
                const res = await fetch(url);
                if (res.ok) {
                  await cache.put(url, res);
                }
              }
            })
          )
        )
      );
    }
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML page navigations so deployments update immediately
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, copy.clone());
              cache.put("/", copy);
            });
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((res) => res || caches.match("/"))
        )
    );
    return;
  }

  // Immutable Next.js static bundles: cache-first
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Icons & manifest: stale-while-revalidate so updates propagate cleanly
  if (
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});
`;

export function GET() {
  return new NextResponse(SW_SOURCE, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
