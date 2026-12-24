import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const root = new URL(".", import.meta.url);
const contents = (path) => readFileSync(new URL(path, root), "utf8");

test("Vercel Web Analytics: build injeta o snippet de insights em todas as páginas", () => {
  // O site é estático e não usa framework: não há pacote @vercel/analytics.
  // O snippet oficial para HTML é servido pela Vercel em
  // /_vercel/insights/script.js quando o Analytics está ativado no dashboard
  // do projeto (plano Hobby, gratuito, sem cookie).
  assert.ok(contents("./build.mjs").includes("/_vercel/insights/script.js"));
  assert.ok(contents("./build.mjs").includes("Vercel Web Analytics"));
  // O service worker não intercepta o script: ele só responde navegações e
  // arquivos do precache, então /_vercel/insights/script.js vai direto à rede.
  assert.doesNotMatch(contents("./service-worker.js"), /_vercel\/insights/);
});

test("Vercel Web Analytics: o build real publica o snippet uma vez por página", () => {
  execFileSync("node", ["build.mjs"], { cwd: root, stdio: "pipe" });
  const htmlFiles = readdirSync(new URL("./dist", root)).filter((name) => name.endsWith(".html"));
  assert.ok(htmlFiles.length >= 8, `esperava ao menos 8 páginas em dist/, achei ${htmlFiles.length}`);
  for (const name of htmlFiles) {
    const html = contents(`./dist/${name}`);
    const occurrences = html.split("/_vercel/insights/script.js").length - 1;
    assert.equal(occurrences, 1, `${name}: snippet deve aparecer exatamente 1 vez, apareceu ${occurrences}`);
    assert.ok(
      html.indexOf("/_vercel/insights/script.js") < html.indexOf("</head>"),
      `${name}: snippet deve ficar dentro do <head>`,
    );
  }
});
