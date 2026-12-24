const CACHE_NAME = "bravacode-shell-radar-em-foco-radarcode1-semcursores1-midia2-systemdesign1-ciberseguranca1";
const PRECACHE = [
  "./app.js?v=pro1-destaques-radarcode1", "./portal-front.js?v=capa7h1-radarcode1", "./noticias.js?v=temas1-radarcode1", "./radar-idiomas.js?v=radarcode1", "./radio-radar.js?v=radioaovivo1", "./brava-tv-esporte.js?v=tvaovivo1", "./sala-de-estudo.js?v=6",
  "./brava-cinema.css?v=reel1", "./brava-nav.css?v=temas1", "./brava-press.css?v=icones1", "./brava-press.js?v=icone-unico1", "./style.css?v=pix-menu1", "./brava-orbit.svg?v=reel1", "./brava-motion.js?v=semcursores1", "./swarm-cursores.js",
  "./", "./index.html", "./manifest.webmanifest", "./manifest.webmanifest?v=0.4.0-rubi2", "./manifest.webmanifest?v=radar-em-foco1", "./GUIA-PYTHON.md", "./GUIA-ENGENHARIA-WEB.md", "./GUIA-AUTOMACAO.md",
  "./icon.svg", "./icon.svg?v=0.4.0-rubi2", "./icon-192.png", "./icon-192.png?v=0.4.0-rubi2", "./icon-512.png", "./icon-512.png?v=0.4.0-rubi2", "./icon-maskable-512.png", "./icon-maskable-512.png?v=0.4.0-rubi2",
  "./style.css?v=0.4.0-visual1", "./visual-refresh.css?v=0.4.1-nav1", "./course-catalog.css?v=oficinas-ia1", "./python-lab.css?v=0.4.0-pratica4", "./app.js?v=pix-menu1", "./home-animado.js?v=home1", "./home-animado.css?v=home1", "./home-redesign.js?v=pro1", "./home-redesign.css?v=pro1", "./home-redesign.css?v=pro1-destaques1", "./app.js?v=pro1", "./app.js?v=pro1-filosofia1", "./app.js?v=pro1-destaques1", "./assistant-faq.js?v=0.4.0-faq1", "./ai-architecture.js?v=1", "./ai-workshops.js?v=1", "./triagem-de-pautas.json",
  "./home-brava-media.css?v=volume1", "./home-brava-media.js?v=volume1",
  "./portal-front.js?v=capa7h1", "./portal-front.js?v=capa7h1-filosofia1", "./portal-front.js?v=capa7h1-destaques1", "./portal-front.css?v=esteira1", "./portal-art.svg", "./portal-art-light.svg", "./theme-switch.css?v=1", "./theme.js?v=2",
  "./radar-idiomas.js?v=arquivo1", "./radar-idiomas.js?v=filosofia1", "./radar-idiomas.js?v=acervo1", "./radar-traducoes.js", "./radar-traducoes.js?v=mundoextra1", "./radar-acervo.js", "./radar-translation-schema.js", "./radar-acervo-editorial.js", "./radar-acervo-revisao.js", "./radar-acervo-revisoes.js", "./i18n.js", "./news-geography.js", "./news-links.js", "./news-community.js?v=previa1", "./news-community.js?v=idiomas1", "./noticias.html", "./noticias.js?v=temas1", "./noticias.js?v=temas1-filosofia1", "./noticias.css?v=cabecalho1",
  "./brava-tv-esporte.css?v=controles1", "./brava-tv-esporte.js?v=janela1", "./brava-tv-esporte.js?v=volume1", "./brava-tv-esporte.js?v=fifa2", "./brava-tv-esporte.js?v=controles1", "./bravatv-esportes.js?v=aovivo1", "./radar-esporte.html", "./radar-esporte-noticias.js?v=unida1", "./radar-esporte.css?v=fifa2", "./radar-banner.css?v=1", "./radar-banner.css?v=azul1", "./radio-radar.css?v=mini2", "./radio-radar.css?v=arrastar1", "./radio-radar.js?v=controle1", "./radio-radar.js?v=arrastar1", "./radio-radar-core.js", "./radar-midia.js", "./radar-banner.css?v=fundo1", "./radar-esporte-tema.js?v=1", "./radar-escudos.js?v=1", "./radar-champions.js?v=1", "./radar-champions-dados.js?v=1", "./radar-placar.js?v=times1", "./radar-placar-data.js?v=times1", "./radar-campeonatos.js?v=times1", "./radar-campeonatos-dados.js?v=times1", "./radar-tabelas-data.js?v=times1",
  "./ingles-entrevistas.html", "./ingles-entrevistas.js", "./certificacao-ia.html", "./certificacao-ia.js", "./vagas-tech.html", "./vagas-tech.js?v=1", "./carreira.css", "./carreira.css?v=1", "./theme.js",
  "./estudar.html", "./system-design.html", "./system-design.css", "./system-design.js", "./system-design-core.js", "./ciberseguranca.html", "./ciberseguranca.css", "./ciberseguranca.js", "./ciberseguranca-core.js", "./style.css?v=0.4.1-certificado1", "./sala-de-estudo.js?v=4", "./cursos-abertos.js?v=3", "./cursos-abertos.js?v=gov1", "./sala-de-estudo.css?v=1", "./sala-de-estudo.css?v=3",
  "./practice-answer-key.js?v=0.1.0",
  "./python-lab.js?v=0.4.0-respostas1", "./python-worker.js?v=0.4.0-pratica4",
  "./python-grader.js?v=0.4.0-pratica4", "./python-quizzes.js?v=0.4.0-pratica4",
  "./python-editor.js?v=0.4.0-lab2", "./python-stdin.js?v=0.4.0-lab2",
  "./python-criteria.js?v=0.4.0-pratica4", "./python-projects.js?v=0.4.0-pratica4",
  "./theme.js?v=1", "./navigation.js?v=radar-nav1", "./i18n.js?v=0.4.2-certificado1", "./certificates.js?v=0.4.0-intl5",
  "./data.js?v=0.4.0-pratica4", "./courses.js?v=0.4.0-unidades1",
  "./config.js?v=pix-menu1", "./apoio-pix.js?v=pix-menu1", "./verificar.html", "./verificar.js", "./certificado-assinado.js", "./config.js?v=0.4.0-pix2", "./logic.js?v=0.4.0-r6",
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
      const staticPages = new Set(["/estudar.html", "/ingles-entrevistas.html", "/vagas-tech.html", "/noticias.html", "/radar-esporte.html", "/verificar.html", "/certificacao-ia.html", "/system-design.html", "/ciberseguranca.html"]);
      const page = staticPages.has(url.pathname) ? "." + url.pathname : url.pathname === "/" || url.pathname === "/index.html" ? "./index.html" : null;
      return page ? await cache.match(page) ?? Response.error() : Response.error();
    }));
    return;
  }
  if (!PRECACHE.some(path => new URL(path, self.location.href).href === url.href)) return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache => await cache.match(request) ?? fetch(request)));
});

