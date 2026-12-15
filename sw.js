const prefix = "verso:" + self.registration.scope + ":";
const cacheName = prefix + "10";
const files = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "style.css",
  "js/app.js",
  "js/learning.js",
  "js/correction.js",
  "js/poems.js",
  "data/initial.json",
  "data/authors.json",
  "data/poems.json",
  "data/collections.json",
  "js/scheduler.js",
  "js/reviews.js",
  "js/vendor/ts-fsrs-5.2.3.js",
  "js/storage.js",
  "icons/180.png",
  "icons/192.png",
  "icons/512.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          files.map((path) => new Request(path, { cache: "reload" })),
        ),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  url.search = "";
  event.respondWith(
    caches
      .open(cacheName)
      .then(
        async (cache) => (await cache.match(url.href)) || fetch(event.request),
      ),
  );
});
