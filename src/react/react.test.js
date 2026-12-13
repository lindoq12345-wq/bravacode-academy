// Testes React: renderizam as páginas no servidor (SSR) e verificam marca,
// navegação, conteúdo editorial, Pix e ausência de tragédia nos títulos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const tmp = await mkdtemp(path.join(tmpdir(), "react-test-"));
const entry = path.join(tmp, "ssr-entry.cjs");
buildSync({
  entryPoints: ["src/react/ssr-entry.jsx"],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node22",
  outfile: entry,
  logLevel: "silent",
});
const { renderAll } = createRequire(import.meta.url)(entry);
const { renderAllWithInitial } = createRequire(import.meta.url)(entry);
const pages = renderAll();
const { fragments, initial } = renderAllWithInitial();

// parseStatValue vem do bundle de componentes (não do SSR).
const componentsEntry = path.join(tmp, "components.cjs");
buildSync({
  entryPoints: ["src/react/components.jsx"],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node22",
  outfile: componentsEntry,
  logLevel: "silent",
});
const { parseStatValue } = createRequire(import.meta.url)(componentsEntry);

// As props iniciais do cliente têm que ser exatamente os dados do SSR:
// sem elas o cliente hidrata com lista vazia e o React acusa erro #418.
test("Hidratação: props iniciais idênticas aos dados do SSR", () => {
  assert.equal(typeof fragments.radar, "string");
  assert.ok(initial.radar.initialItems.length >= 9, "radar tem itens iniciais");
  assert.ok(initial.home.initialItems.length >= 9, "home tem itens iniciais");
  assert.equal(initial.radar.initialItems[0].id, initial.home.initialItems[0].id);
  assert.ok(pages.radar.includes(initial.radar.initialItems[0].title), "primeira manchete no SSR");
  assert.ok(initial.esporte.initialItems.every((item) => item.category === "esportes"));
  assert.deepEqual(initial.vagas, { initialJobs: [] });
  assert.deepEqual(initial.tv, {});
  assert.deepEqual(initial.atendeai, {});
});

test("SSR gera todas as páginas migradas", () => {
  for (const page of ["home", "radar", "esporte", "tv", "vagas", "atendeai"]) {
    assert.equal(typeof pages[page], "string", page);
    assert.ok(pages[page].length > 100, `${page} tem conteúdo`);
  }
});

test("Radar: cartões de notícia com título, fonte e link de artigo", () => {
  assert.match(pages.radar, /Radar <span>em Foco<\/span>/);
  assert.match(pages.radar, /Últimas notícias/);
  assert.match(pages.radar, /noticia-[a-f0-9]{16}\.html/);
  assert.match(pages.radar, /Sobre as fontes/);
  assert.match(pages.radar, /Seguir no WhatsApp/);
});

test("Radar: nenhuma manchete de tragédia nos títulos renderizados", () => {
  // O cartão fiel ao vanilla tem h3 com o título em texto (o link "Ler" é
  // separado, com data-news-open); o título não fica dentro de <a>.
  const titles = [...pages.radar.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map((m) => m[1]);
  assert.ok(titles.length >= 9, "há manchetes renderizadas");
  const forbidden = /morte|morreu|assassin|homicídio|crime violento|acidente fatal/i;
  for (const title of titles) assert.doesNotMatch(title, forbidden, title);
});

test("Home: painel com estatísticas, últimas notícias e Filosofia", () => {
  // O painel React NÃO duplica o hub nem a seção Pix: a capa já tem o hub
  // do portal (app.js) e a seção #apoio estática com o widget Pix — duas
  // cópias geravam nomes acessíveis duplicados e ids #apoio duplicados.
  assert.match(pages.home, /Painel Radar em Foco/);
  assert.match(pages.home, /480h/);
  assert.match(pages.home, /Últimas do Radar/);
  assert.match(pages.home, /Filosofia · Pensamento do dia/);
  assert.doesNotMatch(pages.home, /id="apoio"/);
});

test("Home: estatísticas com os valores finais do SSR", () => {
  // O contador animado só roda no cliente; o SSR tem que trazer o valor
  // final, senão o conteúdo some sem JavaScript e a hidratação quebra.
  assert.match(pages.home, /<strong>480h<\/strong>/);
  assert.match(pages.home, /<strong>12<\/strong>/);
  assert.match(pages.home, /<strong>R\$ 0<\/strong>/);
  assert.match(pages.home, /<strong>\d+<\/strong><span>notícias no Radar<\/span>/);
});

test("Contador: parseStatValue separa prefixo, número e sufixo", () => {
  assert.deepEqual(parseStatValue("480h"), { prefix: "", number: 480, suffix: "h" });
  assert.deepEqual(parseStatValue("12"), { prefix: "", number: 12, suffix: "" });
  assert.deepEqual(parseStatValue("R$ 0"), { prefix: "R$ ", number: 0, suffix: "" });
  assert.deepEqual(parseStatValue("100"), { prefix: "", number: 100, suffix: "" });
  assert.equal(parseStatValue("grátis"), null);
});

test("Reveal ao rolar: home-animado.css tem regra para [data-brava-arrival]", async () => {
  // Regressão do bug: o JS marcava data-brava-arrival, mas nenhum CSS
  // reagia ao atributo e o reveal não produzia efeito visual nenhum.
  const { readFile } = await import("node:fs/promises");
  const css = await readFile("home-animado.css", "utf8");
  const js = await readFile("home-animado.js", "utf8");
  assert.match(css, /opacity: 0;\s*\n\s*transform: translateY\(14px\);/);
  assert.match(css, /\[data-brava-arrival\]/);
  assert.match(css, /opacity: 1;\s*\n\s*transform: none;/);
  // O estado escondido só existe quando o JS ativou a animação: sem JS
  // o conteúdo continua visível.
  assert.ok(css.includes("html[data-brava-anim]"), "reveal condicionado ao JS");
  assert.ok(js.includes("document.documentElement.dataset.bravaAnim"), "JS ativa o reveal");
  // Movimento reduzido desliga a transição do reveal.
  const reduced = css.slice(css.indexOf("prefers-reduced-motion"));
  assert.ok(reduced.includes("[data-brava-arrival]") || reduced.includes("html[data-brava-anim]"), "reveal respeita movimento reduzido");
});

test("Stagger: cards do feed entram com atraso incremental", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile("react.css", "utf8");
  assert.match(css, /\.react-news-grid \.react-news-card\s*\{[^}]*animation: react-fade-in 0\.45s ease both;/);
  // O segundo card do SSR já traz o atraso inline (70ms por índice).
  assert.match(pages.home, /animation-delay:70ms/);
  assert.match(pages.home, /animation-delay:0ms/);
});

test("TV: os 13 canais com os mesmos data-attributes do bravatv.js", () => {
  const cards = [...pages.tv.matchAll(/data-channel-id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(cards.length, 13);
  assert.ok(cards.includes("UCgCKagVhzGnZcuP9bSMgMCg"), "ge tv presente");
  // renderToString separa nós de texto adjacentes com <!-- --> (necessário
  // para a hidratação); ignora os separadores ao conferir os rótulos.
  const tv = pages.tv.replaceAll("<!-- -->", "");
  assert.match(tv, /Esportes · 3/);
  assert.match(tv, /Notícias · 6/);
  assert.match(tv, /FAST TV · 4/);
});

// O bravatv.js usa #bravatv-empty no filtro; a migração React a removeu e
// o filtro quebrava com TypeError. O brava-press.js não pode decorar nada
// dentro de #react-root, senão a hidratação falha (erro React #418).
test("TV: linha de filtro vazia presente e press sem tocar na raiz React", async () => {
  const { readFile } = await import("node:fs/promises");
  const tvHtml = await readFile("bravatv.html", "utf8");
  assert.match(tvHtml, /<p class="bravatv-empty" id="bravatv-empty" hidden>/);
  const press = await readFile("brava-press.js", "utf8");
  assert.ok(press.includes("closest('#react-root')"), "press ignora #react-root");
});

test("Esporte: seção de notícias com os ids que os outros módulos esperam", () => {
  assert.match(pages.esporte, /id="noticias-esporte"/);
  assert.match(pages.esporte, /id="sports-news-list"/);
  assert.match(pages.esporte, /Notícias do esporte/);
});

test("Vagas: aviso de remoto e filtro presentes (lista carrega via /api/vagas-tech)", () => {
  assert.match(pages.vagas, /Vagas de tecnologia/);
  assert.match(pages.vagas, /Remoto não significa de qualquer país/);
  assert.match(pages.vagas, /Nunca CIEE/);
});

test("AtendeAI: chat de demonstração com aviso de dados fictícios", () => {
  assert.match(pages.atendeai, /AtendeAI — Demonstração/);
  assert.match(pages.atendeai, /dados fictícios/);
  assert.match(pages.atendeai, /docker compose up -d/);
});
