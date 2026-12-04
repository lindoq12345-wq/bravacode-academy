const CACHE_NAME = "bravacode-shell-radar-push1";
const PRECACHE = [
  "./radar-push.js?v=1", "./radar-push.css?v=1",
  "./brava-cinema.css?v=reel1", "./brava-orbit.svg?v=reel1", "./brava-motion.js?v=reel1",
  "./", "./index.html", "./manifest.webmanifest", "./manifest.webmanifest?v=0.4.0-rubi2", "./GUIA-PYTHON.md", "./GUIA-ENGENHARIA-WEB.md", "./GUIA-AUTOMACAO.md",
  "./icon.svg", "./icon.svg?v=0.4.0-rubi2", "./icon-192.png", "./icon-192.png?v=0.4.0-rubi2", "./icon-512.png", "./icon-512.png?v=0.4.0-rubi2", "./icon-maskable-512.png", "./icon-maskable-512.png?v=0.4.0-rubi2",
  "./style.css?v=0.4.0-visual1", "./visual-refresh.css?v=0.4.1-nav1", "./course-catalog.css?v=oficinas-ia1", "./python-lab.css?v=0.4.0-pratica4", "./app.js?v=menu-tv1", "./assistant-faq.js?v=0.4.0-faq1", "./ai-architecture.js?v=1", "./ai-workshops.js?v=1", "./triagem-de-pautas.json",
  "./portal-front.js?v=4", "./portal-front.css?v=menu-radio1", "./portal-art.svg", "./portal-art-light.svg", "./theme-switch.css?v=1", "./theme.js?v=2",
  "./news-community.js?v=radar-cabecalho1", "./noticias.html", "./noticias.js?v=radar-cabecalho1", "./noticias.css?v=radar-cabecalho1",
  "./ingles-entrevistas.html", "./ingles-entrevistas.js", "./vagas-tech.html", "./vagas-tech.js?v=1", "./carreira.css", "./carreira.css?v=1", "./theme.js",
  "./estudar.html", "./sala-de-estudo.js?v=4", "./cursos-abertos.js?v=2", "./sala-de-estudo.css?v=1",
  "./practice-answer-key.js?v=0.1.0",
  "./python-lab.js?v=0.4.0-respostas1", "./python-worker.js?v=0.4.0-pratica4",
  "./python-grader.js?v=0.4.0-pratica4", "./python-quizzes.js?v=0.4.0-pratica4",
  "./python-editor.js?v=0.4.0-lab2", "./python-stdin.js?v=0.4.0-lab2",
  "./python-criteria.js?v=0.4.0-pratica4", "./python-projects.js?v=0.4.0-pratica4",
  "./theme.js?v=1", "./navigation.js?v=menu-topo1", "./i18n.js?v=0.4.1-nav1", "./certificates.js?v=0.4.0-intl5",
  "./data.js?v=0.4.0-pratica4", "./courses.js?v=0.4.0-unidades1",
  "./config.js?v=renovacao1", "./apoio-pix.js", "./verificar.html", "./verificar.js", "./certificado-assinado.js", "./config.js?v=0.4.0-pix2", "./logic.js?v=0.4.0-r6",
  "./practice-logic.js?v=0.4.0-unidades1", "./practice-labs.js?v=0.4.0-unidades1",
  "./account-manager.js?v=noticias-sociais1", "./account.js?v=noticias-sociais1",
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
      const staticPages = new Set(["/estudar.html", "/ingles-entrevistas.html", "/vagas-tech.html", "/noticias.html", "/verificar.html"]);
      const page = staticPages.has(url.pathname) ? "." + url.pathname : url.pathname === "/" || url.pathname === "/index.html" ? "./index.html" : null;
      return page ? await cache.match(page) ?? Response.error() : Response.error();
    }));
    return;
  }
  if (!PRECACHE.some(path => new URL(path, self.location.href).href === url.href)) return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache => await cache.match(request) ?? fetch(request)));
});

self.addEventListener("push", event => {
  let item;
  try { item = event.data?.json(); } catch { return; }
  if (!/^[a-f0-9]{16}$/.test(item?.id ?? "") || typeof item.title !== "string" || !item.title.trim()) return;
  const extra = Number.isInteger(item.count) && item.count > 1 && item.count <= 100
    ? " (+" + (item.count - 1) + " no Radar)" : "";
  event.waitUntil(self.registration.showNotification("Radar BravaCode", {
    body: item.title.slice(0,180) + extra,
    icon: "/icon-192.png", badge: "/icon-192.png",
    tag: "radar-bravacode",
    data: { id:item.id },
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const id = event.notification.data?.id;
  if (!/^[a-f0-9]{16}$/.test(id ?? "")) return;
  const url = new URL("/noticias.html#noticia-" + id, self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type:"window", includeUncontrolled:true });
    const candidates = windows.filter(client => new URL(client.url).pathname === "/noticias.html");
    const exact = candidates.find(client => client.url === url);
    if (exact) return exact.focus();
    const moved = await candidates[0]?.navigate(url).catch(()=>null);
    return moved ? moved.focus() : self.clients.openWindow(url);
  })());
});
