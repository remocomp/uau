// Works offline: the app itself and every picture or voice already heard are kept on the
// tablet; the list of cards is fetched fresh whenever there is a connection.
const SHELL = "uau-shell-v1";
const MEDIA = "uau-media-v1";
const FILES = ["./", "index.html", "app.css", "app.js", "manifest.webmanifest", "icon.svg", "icon-192.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) =>
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SHELL && k !== MEDIA).map((k) => caches.delete(k)))).then(() => self.clients.claim())),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (/\/(audio|img)\//.test(url.pathname)) {
    e.respondWith(
      caches.open(MEDIA).then(async (c) => {
        const hit = await c.match(e.request);
        if (hit) return hit;
        const r = await fetch(e.request);
        if (r.ok && r.status === 200) c.put(e.request, r.clone());
        return r;
      }),
    );
    return;
  }
  // Everything else: network first, the saved copy when offline.
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) caches.open(SHELL).then((c) => c.put(e.request, r.clone()));
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
