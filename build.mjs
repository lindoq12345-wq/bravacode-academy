/**
 * Build the public static artifact. Source-only modules, API handlers, tests,
 * database migrations, environment files and local configuration stay out.
 */
import { copyFile, lstat, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildReact } from "./scripts/build-react.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const output = path.join(root, "dist");
const publicFiles = [
  // Páginas React (bundle + tema) — gerados pelo buildReact() antes da cópia.
  "react-bundle.js", "react.css",
  // Pages and site discovery
  "index.html", "estudar.html", "ingles-entrevistas.html", "noticias.html", "radar-esporte.html", "bravatv.html", "atendeai-demo.html", "atendeai-documentacao.html", "atendeai-teste-real.svg",
  "vagas-tech.html", "verificar.html", "certificacao-ia.html", "system-design.html", "system-design.css", "system-design.js", "system-design-core.js", "ciberseguranca.html", "ciberseguranca.css", "ciberseguranca.js", "ciberseguranca-core.js", "robots.txt", "sitemap.xml", "manifest.webmanifest",
  // Public course guides and practice fixtures
  "GUIA-AUTOMACAO.md", "GUIA-ENGENHARIA-WEB.md", "GUIA-PYTHON.md", "triagem-de-pautas.json",
  // Visual assets
  "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "radar-canivete-icone-192.png", "radar-canivete-icone-512.png",
  "portal-art.svg", "portal-art-light.svg", "bravacode-social.png", "capa-radar-bravacode.jpg",
  "brava-cinema.css", "brava-nav.css", "brava-press.css", "brava-press.js", "brava-tv-esporte.css", "brava-tv-esporte.js", "bravatv.css", "bravatv.js", "bravatv-esportes.js", "bravatv-esportes.json", "brava-orbit.svg", "carreira.css", "course-catalog.css", "home-animado.css", "home-brava-media.css", "home-redesign.css", "home-brava-media.js", "noticias.css", "portal-front.css",
  "python-lab.css", "radio-radar.css", "radar-banner.css", "radar-esporte.css", "sala-de-estudo.css", "style.css", "theme-switch.css", "visual-refresh.css",
  // Browser modules, workers and public config defaults
  "account-manager.js", "account.js", "ai-architecture.js", "ai-workshops.js", "apoio-pix.js", "app.js",
  "assistant-faq.js", "brava-motion.js", "certificado-assinado.js", "certificates.js", "config.js", "courses.js", "cursos-abertos.js", "data.js",
  "home-animado.js", "home-redesign.js", "radio-radar.js", "radio-radar-core.js", "radar-midia.js", "radar-idiomas.js", "radar-traducoes.js", "radar-acervo.js", "radar-translation-schema.js", "radar-acervo-editorial.js", "radar-acervo-revisao.js", "radar-acervo-revisoes.js", "news-community.js", "news-geography.js", "news-links.js", "i18n.js", "ingles-entrevistas.js", "logic.js", "navigation.js", "noticias.js", "portal-front.js", "radar-esporte-noticias.js", "radar-esporte-tema.js", "radar-escudos.js", "radar-champions.js", "radar-champions-dados.js", "radar-placar.js", "radar-placar-data.js", "radar-campeonatos.js", "radar-campeonatos-dados.js", "radar-tabelas-data.js",
  "practice-answer-key.js", "practice-labs.js", "practice-logic.js", "python-criteria.js",
  "python-editor.js", "python-grader.js", "python-lab.js", "python-projects.js",
  "python-quizzes.js", "python-stdin.js", "python-worker.js", "sala-de-estudo.js",
  "service-worker.js", "swarm-cursores.js", "sync-utils.js", "theme.js", "vagas-tech.js", "verificar.js", "certificacao-ia.js",
];

const stage = await mkdtemp(path.join(root, ".dist-tmp-"));
try {
  // 1) Bundle React + SSR das páginas migradas (src/react/*).
  const { fragments, initial } = await buildReact();
  for (const name of publicFiles) {
    const source = path.join(root, name);
    const entry = await lstat(source);
    if (!entry.isFile()) throw new Error(`O arquivo público deve ser um arquivo regular: ${name}`);
    await copyFile(source, path.join(stage, name));
  }
  // 2) Injeta o HTML inicial (SSR) nas páginas React, marcando hidratação,
  // e as props iniciais (window.__REACT_INITIAL__) com os MESMOS dados do
  // SSR — sem elas o cliente hidrata com lista vazia e o React acusa erro
  // de hidratação (#418). O script inline roda antes do bundle (module).
  const ssrPages = { "index.html": "home", "noticias.html": "radar", "radar-esporte.html": "esporte", "bravatv.html": "tv", "vagas-tech.html": "vagas", "atendeai-demo.html": "atendeai", "atendeai-documentacao.html": "atendeaidocs" };
  for (const [file, page] of Object.entries(ssrPages)) {
    const target = path.join(stage, file);
    const html = await readFile(target, "utf8");
    const placeholder = `<!--react-ssr:${page}-->`;
    if (!html.includes(placeholder)) throw new Error(`Página sem placeholder React SSR: ${file}`);
    if (!html.includes(`<div id="react-root"`)) throw new Error(`Página sem raiz React: ${file}`);
    const initialJson = JSON.stringify(initial[page] ?? {})
      .replace(/[<>&]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
    const initialScript = `<script>window.__REACT_INITIAL__=${initialJson};</script>`;
    await writeFile(target, html
      .replace(placeholder, fragments[page])
      .replace(`data-page="${page}"`, `data-page="${page}" data-ssr="1"`)
      .replace(`<div id="react-root"`, `${initialScript}<div id="react-root"`), "utf8");
  }
  // 3) Vercel Web Analytics (plano Hobby, gratuito, sem cookie): o script de
  // insights é servido pela Vercel em /_vercel/insights/script.js quando o
  // Analytics está ativado no dashboard do projeto. O site é estático e não
  // usa framework, então não há pacote @vercel/analytics — o snippet é
  // injetado aqui para cobrir TODAS as páginas publicadas, inclusive as que
  // o bloqueio de assinantes vai publicar depois (vendas.html e as telas de
  // bloqueio). Sem a ativação no dashboard o script responde 404 e nada é
  // medido; nada é cobrado (Hobby: 50 mil eventos/mês, histórico de 1 mês).
  const analyticsScript = `<script defer src="/_vercel/insights/script.js"></script>`;
  for (const name of await readdir(stage)) {
    if (!name.endsWith(".html")) continue;
    const target = path.join(stage, name);
    const html = await readFile(target, "utf8");
    if (html.includes("/_vercel/insights/script.js")) continue;
    if (!html.includes("</head>")) throw new Error(`Página sem </head> para o Analytics: ${name}`);
    await writeFile(target, html.replace("</head>", `${analyticsScript}\n</head>`), "utf8");
  }
  await rm(output, { recursive: true, force: true });
  await rename(stage, output);
  console.log("Artefato público criado em dist/.");
} finally {
  await rm(stage, { recursive: true, force: true });
}

