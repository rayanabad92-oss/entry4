const CACHE_NAME = "entry4-shell-v1";
const APP_ROOT = new URL("./", self.registration.scope);
const CORE_FILES = [
  "./",
  "./index.html",
  "./assets/styles/main.css",
  "./assets/icons/favicon.svg",
  "./assets/icons/favicon-tab.svg",
  "./src/web/bootstrap.js",
  "./src/web/app-controller.js",
  "./src/web/app-view.js",
  "./src/web/firmware-registry.js",
  "./src/shared/int64.js",
  "./src/firmware/13xx/config.js",
  "./src/firmware/13xx/core.js",
  "./src/firmware/13xx/memory.js",
  "./src/firmware/13xx/offsets.js",
  "./src/firmware/13xx/rpc-worker.js",
  "./src/firmware/13xx/runner.js",
  "./src/firmware/1400/config.js",
  "./src/firmware/1400/core.js",
  "./src/firmware/1400/hx1400_port.js",
  "./src/firmware/1400/hx_kevent.js",
  "./src/firmware/1400/hx_tables.js",
  "./src/firmware/1400/memory.js",
  "./src/firmware/1400/offsets.js",
  "./src/firmware/1400/rpc-worker.js",
  "./src/firmware/1400/runner.js",
  "./src/firmware/1402/afterglow.js",
  "./src/firmware/1402/config.js",
  "./src/firmware/1402/core.js",
  "./src/firmware/1402/int64.js",
  "./src/firmware/1402/memory.js",
  "./src/firmware/1402/offsets.js",
  "./src/firmware/1402/runner.js"
].map(path => new URL(path, APP_ROOT).href);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("entry4-") && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.cache === "only-if-cached" && request.mode !== "same-origin") return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);

    // HTML and JavaScript try the network first so updates are picked up;
    // previously cached copies remain available when offline.
    const isDocumentOrScript =
      request.mode === "navigate" ||
      /\\.(?:html?|mjs|js|css)$/i.test(url.pathname);

    if (isDocumentOrScript) {
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        if (cached) return cached;
        if (request.mode === "navigate") {
          return (await cache.match(new URL("./index.html", APP_ROOT).href)) ||
            new Response("Offline: this page has not been cached yet.", {
              status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
            });
        }
        throw new Error("Offline and resource is not cached.");
      }
    }

    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      return new Response("Offline: resource is not cached.", {
        status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});
