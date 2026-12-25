import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const contents = path => readFileSync(new URL(path, import.meta.url), "utf8");
const HOTMART = "hotmart\\.com\\/pt-br\\/marketplace\\/produtos\\/radar-code-academy\\/S109152599U";
const KIWIFY = "pay\\.kiwify\\.com\\.br\\/h8vgBbt";
const COURSE_FILES = [
  "courses.js", "cursos-abertos.js", "data.js", "python-lab.js", "python-criteria.js",
  "python-editor.js", "python-grader.js", "python-projects.js", "python-quizzes.js",
  "python-stdin.js", "python-worker.js", "practice-answer-key.js", "practice-labs.js",
  "practice-logic.js", "certificates.js", "ai-architecture.js", "ai-workshops.js",
  "account-manager.js", "logic.js", "sync-utils.js", "python-lab.css",
];

test("home: um único botão principal leva à página de vendas e exibe duração de vídeo", () => {
  const page = contents("../index.html");
  assert.doesNotMatch(page, /Começar com Python/);
  assert.match(page, /<div class="action-row"><a class="button" href="\.\/vendas\.html">Ver o curso — R\$ 97<\/a><\/div>/);
  assert.match(page, /<strong>≈ 2h<\/strong> de conteúdo em vídeo/);
  assert.doesNotMatch(page, /480h/);
  assert.match(page, /href="\.\/vendas\.html">Abrir a trilha Python/);
  assert.match(page, /<a href="\.\/vendas\.html"><strong>R\$ 97<\/strong><\/a> lançamento/);
  assert.doesNotMatch(page, /aprendamais\.mec\.gov\.br/);
  assert.doesNotMatch(page, /escolavirtual\.gov\.br/);
  assert.doesNotMatch(page, /href="#modulo-1"/);
  assert.doesNotMatch(page, /href="#python-01"/);
  assert.doesNotMatch(page, /python-lab\.css/);
  assert.doesNotMatch(page, /id="profile-menu"/);
});

test("home (app.js): nenhuma rota de aula/lab; rotas de curso viram tela de bloqueio", () => {
  const app = contents("../app.js");
  assert.doesNotMatch(app, /#modulo-1/);
  assert.doesNotMatch(app, /#python-01/);
  assert.doesNotMatch(app, /#cursos/);
  assert.doesNotMatch(app, /#progresso/);
  assert.doesNotMatch(app, /#buscar/);
  assert.doesNotMatch(app, /attachPythonLab/);
  assert.doesNotMatch(app, /moduleLessons|renderLesson|renderCourseLesson|courseOverview|progressMarkup/);
  assert.doesNotMatch(app, /courses\.js|data\.js|python-lab\.js/);
  assert.match(app, /CONTEÚDO EXCLUSIVO PARA ASSINANTES/);
  assert.match(app, /Conteúdo exclusivo para assinantes/);
  assert.match(app, new RegExp(HOTMART));
  assert.match(app, new RegExp(KIWIFY));
  assert.doesNotMatch(app, /startPython|480h/);
  assert.match(app, /<div class="action-row"><a class="button" href="\.\/vendas\.html">\$\{esc\(tr\('exploreCourses'\)\)\}<\/a><\/div>/);
  assert.match(app, /<strong>≈ 2h<\/strong> \$\{esc\(tr\('videoDuration'\)\)\}/);
  assert.match(app, /<a href="\.\/vendas\.html"><strong>R\$ 97<\/strong><\/a> \$\{esc\(tr\('free'\)\)\}/);
});

test("home (React): o R$ 97 do quadro de números leva para a página de vendas", () => {
  const components = contents("../src/react/components.jsx");
  assert.match(components, /<StatCard value="R\$ 97" label="lançamento do curso" href="\.\/vendas\.html" \/>/);
});

test("JS do curso fora do que a home publica e do cache offline", () => {
  const build = contents("../build.mjs");
  const worker = contents("../service-worker.js");
  for (const file of COURSE_FILES) {
    assert.ok(!build.includes(`"${file}"`), `${file} fora do build`);
    assert.ok(!worker.includes(`"./${file}?`), `${file} fora do cache`);
  }
  assert.ok(build.includes(`"vendas.html"`));
  assert.ok(build.includes(`"app.js"`));
  assert.ok(worker.includes(`"./vendas.html"`));
});

test("home: notícias e vitrine continuam na home", () => {
  const page = contents("../index.html");
  assert.match(page, /id="portal-front"/);
  assert.match(page, /id="react-root"/);
  assert.match(page, /href="\.\/noticias\.html"/);
  assert.match(page, /href="\.\/vendas\.html">Ver o curso — R\$ 97/);
  const app = contents("../app.js");
  assert.match(app, /frontMarkup\(\)/);
  assert.match(app, /renderUtilityHighlights/);
});
