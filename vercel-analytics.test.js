import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const root = new URL(".", import.meta.url);
const contents = (path) => readFileSync(new URL(path, root), "utf8");

test("Vercel Web Analytics: usa o pacote @vercel/analytics com React", () => {
  // O projeto agora usa o pacote @vercel/analytics oficialmente através do
  // componente React <Analytics /> que é injetado em todas as páginas React
  // via SSR e hidratação no cliente.
  assert.ok(contents("./package.json").includes("@vercel/analytics"));
  assert.ok(contents("./src/react/client.jsx").includes("@vercel/analytics/react"));
  assert.ok(contents("./src/react/client.jsx").includes("<Analytics />"));
  assert.ok(contents("./src/react/ssr-entry.jsx").includes("@vercel/analytics/react"));
  assert.ok(contents("./src/react/ssr-entry.jsx").includes("<Analytics />"));
  assert.ok(contents("./build.mjs").includes("Vercel Web Analytics"));
  // O service worker não intercepta os scripts do analytics.
  assert.doesNotMatch(contents("./service-worker.js"), /_vercel.*analytics/i);
});

test("Vercel Web Analytics: o build real renderiza as páginas React com Analytics", () => {
  execFileSync("node", ["build.mjs"], { cwd: root, stdio: "pipe" });
  const htmlFiles = readdirSync(new URL("./dist", root)).filter((name) => name.endsWith(".html"));
  assert.ok(htmlFiles.length >= 8, `esperava ao menos 8 páginas em dist/, achei ${htmlFiles.length}`);
  // As páginas React (index.html, noticias.html, radar-esporte.html, bravatv.html)
  // devem ter o react-root div que contém o componente Analytics via hidratação.
  const reactPages = ["index.html", "noticias.html", "radar-esporte.html", "bravatv.html"];
  for (const name of reactPages) {
    const html = contents(`./dist/${name}`);
    assert.ok(html.includes('id="react-root"'), `${name}: deve ter react-root`);
    assert.ok(html.includes("data-ssr="), `${name}: deve ter SSR ativado`);
  }
});
