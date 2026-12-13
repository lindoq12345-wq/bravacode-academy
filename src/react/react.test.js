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
const pages = renderAll();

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
  const titles = [...pages.radar.matchAll(/<h3><a[^>]*>([^<]+)<\/a><\/h3>/g)].map((m) => m[1]);
  assert.ok(titles.length >= 9, "há manchetes renderizadas");
  const forbidden = /morte|morreu|assassin|homicídio|crime violento|acidente fatal/i;
  for (const title of titles) assert.doesNotMatch(title, forbidden, title);
});

test("Home: painel com estatísticas, hub e Pix", () => {
  assert.match(pages.home, /Painel Radar em Foco/);
  assert.match(pages.home, /480h/);
  assert.match(pages.home, /Radar do Esporte/);
  assert.match(pages.home, /Apoie via Pix/);
  assert.match(pages.home, /bravacodeacademy@gmail\.com/);
});

test("TV: os 13 canais com os mesmos data-attributes do bravatv.js", () => {
  const cards = [...pages.tv.matchAll(/data-channel-id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(cards.length, 13);
  assert.ok(cards.includes("UCgCKagVhzGnZcuP9bSMgMCg"), "ge tv presente");
  assert.match(pages.tv, /Esportes · 3/);
  assert.match(pages.tv, /Notícias · 6/);
  assert.match(pages.tv, /FAST TV · 4/);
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
