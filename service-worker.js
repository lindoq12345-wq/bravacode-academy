const CACHE_NAME = "bravacode-shell-v0.4.0-lab2";
const PRECACHE = [
  "./", "./index.html", "./manifest.webmanifest", "./GUIA-PYTHON.md", "./GUIA-ENGENHARIA-WEB.md", "./GUIA-AUTOMACAO.md",
  "./icon.svg", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png",
  "./style.css?v=0.4.0-lab2", "./python-lab.css?v=0.4.0-lab2", "./app.js?v=0.4.0-lab2",
  "./python-lab.js?v=0.4.0-lab2", "./python-worker.js?v=0.4.0-lab2",
  "./python-editor.js?v=0.4.0-lab2", "./python-stdin.js?v=0.4.0-lab2",
  "./python-criteria.js?v=0.4.0-lab2", "./python-projects.js?v=0.4.0-lab2",
  "./i18n.js?v=0.4.0-intl5", "./certificates.js?v=0.4.0-intl5",
  "./data.js?v=0.4.0-lab2", "./courses.js?v=0.4.0-lab2",
  "./config.js?v=0.4.0-lab2", "./config.js?v=0.4.0-curriculum1", "./logic.js?v=0.4.0-r6",
  "./practice-logic.js?v=0.4.0-hands-on2", "./practice-labs.js?v=0.4.0-hands-on2",
  "./account-manager.js?v=0.4.0-lab2", "./account.js?v=0.4.0-hands-on2",
  "./sync-utils.js?v=0.4.0-hands-on2",
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith("bravacode-shell-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return await cache.match("./index.html") ?? Response.error();
    }));
    return;
  }
  if (!PRECACHE.some(path => new URL(path, self.location.href).href === url.href)) return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache => await cache.match(request) ?? fetch(request)));
});
