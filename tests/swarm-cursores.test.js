// Regressão: o efeito de cursores foi retirado de todas as entradas do site.
// O módulo legado é propositalmente inerte para páginas antigas em cache.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { initSwarmCursores } from "../swarm-cursores.js";

test("O módulo legado não instala animação, eventos, timer ou DOM", async () => {
  const fonte = await readFile("swarm-cursores.js", "utf8");
  assert.equal(initSwarmCursores(), false);
  assert.doesNotMatch(fonte, /document\.|window\.|setTimeout\(|setInterval\(|requestAnimationFrame\(|addEventListener\(/);
});

test("As entradas vanilla e React não montam nem importam os cursores", async () => {
  for (const arquivo of ["brava-motion.js", "src/react/client.jsx"]) {
    assert.doesNotMatch(await readFile(arquivo, "utf8"), /initSwarmCursores|swarm-cursores/);
  }
});

test("As páginas e cache offline usam a revisão sem cursores", async () => {
  for (const arquivo of (await readdir(".")).filter(nome => nome.endsWith(".html"))) {
    const html = await readFile(arquivo, "utf8");
    assert.doesNotMatch(html, /swarm-cursores|brava-motion\.js\?v=reel1|react-bundle\.js\?v=react1/);
    for (const match of html.matchAll(/(?:brava-motion|react-bundle)\.js\?v=([^"]+)/g)) {
      assert.equal(match[1], "semcursores1");
    }
  }
  const cache = await readFile("service-worker.js", "utf8");
  assert.match(cache, /CACHE_NAME = "[^"]*semcursores1/);
  assert.match(cache, /brava-motion\.js\?v=semcursores1/);
  assert.doesNotMatch(cache, /brava-motion\.js\?v=reel1/);
  assert.match(cache, /"\.\/swarm-cursores\.js"/);
});
