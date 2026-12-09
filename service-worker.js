const CACHE_NAME = "paid-toolbox-public-v7";
const CORE_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./pdf-to-dxf-ui.js",
  "./vendor/pdf-to-dxf.bundle.js",
  "./vendor/pdf-worker-pdf.worker.min.mjs",
  "./manifest.webmanifest",
  "./paid-toolbox-icon.svg",
  "./offline.html",
  "./offline-guide.html",
  "./software-library.html",
  "./modeller.html",
  "./plate-sketch.html",
  "./steel-plate-calculator.html",
  "./pipe-volume-calculator.html",
  "./bolt-circle-calculator.html",
  "./src/pipe-volume-calculator.mjs",
  "./src/bolt-circle-calculator.mjs",
  "./src/steel-plate-calculator.mjs"
];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache each core asset independently. addAll() is atomic: one stale or\n    // optional path returning 404 would reject the whole install and leave\n    // navigator.serviceWorker.ready pending forever on the standalone tools.\n    const results = await Promise.allSettled(CORE_FILES.map(path => cache.add(path)));\n    const failed = results.flatMap((result, index) => result.status === "rejected" ? [CORE_FILES[index]] : []);\n    if (failed.length) console.warn("PaiD offline cache skipped unavailable assets:", failed);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    // Prefer the current page when online; fall back to the last cached copy,
    // then the offline guide. This prevents old HTML from masking deployments.
    event.respondWith(fetch(request).then(async response => {
      if (response && response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    }).catch(async () => {
      return (await caches.match(request)) || (await caches.match("./offline.html"));
    }));
    return;
  }
  event.respondWith(caches.match(request).then(cached => {
    if (cached) return cached;
    return fetch(request).then(async response => {
      if (response && response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    }).catch(() => caches.match("./offline.html"));
  }));
});
