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
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#x27;",
  })[char]);
}

test("SSR: escape de caracteres especiais em manchetes", () => {
  assert.equal(escapeHtml("A & B < C > D \"teste\" 'notícia'"),
    "A &amp; B &lt; C &gt; D &quot;teste&quot; &#x27;notícia&#x27;");
});

test("Hidratação: props iniciais idênticas aos dados do SSR", () => {
  assert.equal(typeof fragments.radar, "string");
  assert.ok(initial.radar.initialItems.length >= 9, "radar tem itens iniciais");
  assert.ok(initial.home.initialItems.length >= 9, "home tem itens iniciais");
  assert.equal(initial.radar.initialItems[0].id, initial.home.initialItems[0].id);
  assert.ok(fragments.radar.includes(escapeHtml(initial.radar.initialItems[0].title)), "primeira manchete no SSR");
  assert.ok(initial.esporte.initialItems.every((item) => item.category === "esportes"));
  assert.deepEqual(initial.vagas, { initialJobs: [] });
  assert.deepEqual(initial.tv, {});
  assert.deepEqual(initial.atendeai, {});
  assert.deepEqual(initial.atendeaidocs, {});
});

test("SSR gera todas as páginas migradas", () => {
  for (const page of ["home", "radar", "esporte", "tv", "vagas", "atendeai", "atendeaidocs"]) {
    assert.equal(typeof pages[page], "string", page);
    assert.ok(pages[page].length > 100, `${page} tem conteúdo`);
  }
});

// Testes da PR #147 — animações da home (reveal, contadores, stagger).
// Ficam no fim do arquivo para não conflitar com mudanças da main nos
// testes de TV que ficam acima.
test("Home: estatísticas com os valores finais do SSR", () => {
  // O contador animado só roda no cliente; o SSR tem que trazer o valor
  // final, senão o conteúdo some sem JavaScript e a hidratação quebra.
  assert.doesNotMatch(pages.home, /480h/);
  assert.match(pages.home, /<strong>18<\/strong>/);
  assert.match(pages.home, /<strong>R\$ 97<\/strong>/);
  assert.match(pages.home, /<strong>\d+<\/strong><span>notícias no Radar<\/span>/);
});

test("Contador: parseStatValue separa prefixo, número e sufixo", () => {
  assert.deepEqual(parseStatValue("480h"), { prefix: "", number: 480, suffix: "h" });
  assert.deepEqual(parseStatValue("12"), { prefix: "", number: 12, suffix: "" });
  assert.deepEqual(parseStatValue("R$ 97"), { prefix: "R$ ", number: 97, suffix: "" });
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
  assert.doesNotMatch(pages.home, /480h|≈ 2h/);
  assert.match(pages.home, /Últimas do Radar/);
  assert.match(pages.home, /Filosofia · Pensamento do dia/);
  assert.doesNotMatch(pages.home, /id="apoio"/);
});

test("TV: seção de maratonas e filmes completos sob demanda", () => {
  const tv = pages.tv.replaceAll("<!-- -->", "");
  assert.match(tv, /Maratonas e filmes completos/);
  const films = [...tv.matchAll(/data-video-id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(films.length, 11);
  assert.equal(new Set(films).size, 11, "um vídeo por cartão, sem repetir");
  for (const id of ["Z6zwCGPIP-k", "chjyJKuScZ0", "S1hzwXqMeoY", "GXQKjoryQRI", "MtyNtdx6cdY"]) {
    assert.ok(films.includes(id), `${id} presente`);
  }
  for (const group of ["Filmes — Mazzaropi", "Faroeste — domínio público", "Maratonas — Turma da Mônica", "Séries — Sherlock Holmes (1954)"]) {
    assert.ok(tv.includes(group), group);
  }
  // Nada abre o YouTube: os filmes tocam na janela flutuante da barra.
  assert.doesNotMatch(tv, /youtube\.com\/watch/);
  assert.doesNotMatch(tv, /target="_blank"/);
});

test("TV: os 14 canais com os mesmos data-attributes do bravatv.js", () => {
  const cards = [...pages.tv.matchAll(/data-channel-id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(cards.length, 14);
  assert.ok(cards.includes("UCgCKagVhzGnZcuP9bSMgMCg"), "ge tv presente");
  // renderToString separa nós de texto adjacentes com <!-- --> (necessário
  // para a hidratação); ignora os separadores ao conferir os rótulos.
  const tv = pages.tv.replaceAll("<!-- -->", "");
  assert.match(tv, /Esportes · 3/);
  assert.match(tv, /Notícias · 6/);
  assert.match(tv, /FAST TV · 5/);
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

test("AtendeAI: chat simulado com aviso de dados fictícios e fila de demonstração", () => {
  assert.match(pages.atendeai, /AtendeAI — seu assistente pessoal e empresarial/);
  assert.match(pages.atendeai, /assistente pessoal e empresarial/);
  assert.match(pages.atendeai, /dados fictícios/);
  assert.match(pages.atendeai, /Robô simulado/);
  assert.match(pages.atendeai, /nenhum dado real/);
  assert.match(pages.atendeai, /Ana/);
  assert.match(pages.atendeai, /Bruno/);
  assert.match(pages.atendeai, /Carla/);
  assert.doesNotMatch(pages.atendeai, /localhost:8000/);
  // Painel do técnico: resumo calculado da fila fictícia, antes da lista.
  assert.match(pages.atendeai, /Painel do técnico — visão geral/);
  assert.match(pages.atendeai, /total do dia/);
  assert.match(pages.atendeai, /aguardando/);
  assert.match(pages.atendeai, /resolvidos pelo guia/);
  assert.match(pages.atendeai, /sessões remotas ativas/);
  assert.match(pages.atendeai, /Urgente/);
  // Fila de exemplo nas 4 categorias: 2ª via, negociação, LOS e Wi-Fi.
  assert.match(pages.atendeai, /LOS vermelha/);
  assert.match(pages.atendeai, /Negociação/);
  assert.match(pages.atendeai, /Wi-Fi sem internet/);
  assert.match(pages.atendeai, /2ª via da fatura/);
  // Sessão remota de exemplo: id RS-DEMO-..., só-visualização, ENCERRAR.
  assert.match(pages.atendeai, /Sessão remota de exemplo/);
  assert.match(pages.atendeai, /RS-DEMO-20261213-0005/);
  assert.match(pages.atendeai, /só-visualização/);
  assert.match(pages.atendeai, /ENCERRAR/);
  // Manual rápido: o que é, passo a passo e o que vem por aí.
  assert.match(pages.atendeai, /Manual rápido/);
  assert.match(pages.atendeai, /O que é o AtendeAI/);
  assert.match(pages.atendeai, /O cliente manda a mensagem/);
  assert.match(pages.atendeai, /O que ele vai ser/);
  // Status corrigido: PR #8 mergeada (v0.10.0), PR #9 aberta em revisão.
  assert.match(pages.atendeai, /PR #8 mergeada em 14\/12\/2026/);
  assert.match(pages.atendeai, /v0\.10\.0/);
  assert.match(pages.atendeai, /PR #9 aberta/);
  assert.match(pages.atendeai, /v0\.11\.0/);
  assert.doesNotMatch(pages.atendeai, /PR #8 aberta/);
  // Seções curtas: diferencial, como funciona, segurança, provado e falta.
  assert.match(pages.atendeai, /O que é — e o diferencial/);
  assert.match(pages.atendeai, /Como funciona/);
  assert.match(pages.atendeai, /Regras de segurança/);
  assert.match(pages.atendeai, /O que já foi provado/);
  assert.match(pages.atendeai, /128 testes verdes/);
  assert.match(pages.atendeai, /162 testes verdes/);
  assert.match(pages.atendeai, /O que ainda falta/);
  assert.match(pages.atendeai, /atendeai-documentacao\.html/);
  assert.match(pages.atendeai, /github\.com\/lindoq12345-wq\/AtendeAI/);
});

test("AtendeAI: página de documentação com fluxo, FAQ real, provado e falta", () => {
  assert.match(pages.atendeaidocs, /Documentação do AtendeAI/);
  assert.match(pages.atendeaidocs, /dados fictícios/);
  assert.match(pages.atendeaidocs, /nenhum dado real/);
  assert.match(pages.atendeaidocs, /O que é/);
  assert.match(pages.atendeaidocs, /O diferencial/);
  assert.match(pages.atendeaidocs, /Como funciona — o fluxo completo/);
  assert.match(pages.atendeaidocs, /A FAQ real — 7 itens validados/);
  assert.match(pages.atendeaidocs, /Regras de segurança/);
  assert.match(pages.atendeaidocs, /O que já foi provado/);
  assert.match(pages.atendeaidocs, /128 testes verdes/);
  assert.match(pages.atendeaidocs, /162 testes verdes/);
  assert.match(pages.atendeaidocs, /PR #8, mergeada em 14\/12\/2026/);
  assert.match(pages.atendeaidocs, /v0\.10\.0/);
  assert.match(pages.atendeaidocs, /PR #9, v0\.11\.0, sem merge/);
  assert.match(pages.atendeaidocs, /manual rápido/i);
  assert.doesNotMatch(pages.atendeaidocs, /PR #8, aberta/);
  assert.match(pages.atendeaidocs, /20261214-0002/);
  assert.match(pages.atendeaidocs, /O que ainda falta/);
  assert.match(pages.atendeaidocs, /atendeai-demo\.html/);
  assert.match(pages.atendeaidocs, /github\.com\/lindoq12345-wq\/AtendeAI\/pull\/7/);
  assert.match(pages.atendeaidocs, /github\.com\/lindoq12345-wq\/AtendeAI\/pull\/8/);
  assert.match(pages.atendeaidocs, /github\.com\/lindoq12345-wq\/AtendeAI\/pull\/9/);
  assert.doesNotMatch(pages.atendeaidocs, /localhost:8000/);
});
