import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {scenarios, actions, evaluateDecision, scoreDecisions, normalizeDecisions, modules, normalizeProgress, checkAnswer} from "./ciberseguranca-core.js";

test("Oito alertas fictícios com três escolhas, feedback e decisão correta", () => {
  assert.equal(scenarios.length,8);
  assert.equal(new Set(scenarios.map(s=>s.id)).size,8);
  for (const scenario of scenarios) {
    assert.ok(scenario.detail && scenario.evidence && scenario.reason);
    assert.equal(actions.filter(action=>evaluateDecision(scenario.id,action).correct).length,1);
  }
  assert.throws(()=>evaluateDecision("inexistente","allow"),RangeError);
  assert.throws(()=>evaluateDecision("login","inválido"),RangeError);
});
test("Pontuação revisável e sem duplicar o mesmo evento", () => {
  assert.deepEqual(scoreDecisions({}),{reviewed:0,correct:0,pending:8});
  const attempted={login:"review",phishing:"contain"};
  assert.deepEqual(scoreDecisions(attempted),{reviewed:2,correct:1,pending:6});
  attempted.login="allow";
  assert.deepEqual(scoreDecisions(attempted),{reviewed:2,correct:2,pending:6});
  assert.deepEqual(normalizeDecisions({login:"allow",unknown:"allow",phishing:"bad"}),{login:"allow"});
  assert.deepEqual(normalizeDecisions(null),{});
  assert.deepEqual(scoreDecisions(Object.fromEntries(scenarios.map(s=>[s.id,s.action]))),{reviewed:8,correct:8,pending:0});
});
test("Dez módulos, perguntas e progresso isolado por trilha", () => {
  assert.equal(modules.length,10);
  assert.equal(new Set(modules.map(m=>m.id)).size,10);
  for (const m of modules) {
    assert.ok(m.lesson && m.example && m.practice && m.question && m.explanation);
    assert.equal(m.options.length,3);
    assert.equal(m.options.filter((_,i)=>checkAnswer(m.id,i)).length,1);
  }
  assert.deepEqual(normalizeProgress(["incidentes","incidentes","cache","fundamentos"]),["fundamentos","incidentes"]);
  assert.deepEqual(normalizeProgress(null),[]);
  assert.equal(checkAnswer("inexistente",0),false);
});
test("bloqueio para assinantes: tela de venda, sem simulador publicado", () => {
  const read = path => readFileSync(new URL(path,import.meta.url),"utf8");
  const page = read("ciberseguranca.html");
  assert.match(page, /CONTEÚDO EXCLUSIVO PARA ASSINANTES/);
  assert.match(page, /hotmart\.com\/pt-br\/marketplace\/produtos\/radar-code-academy\/S109152599U/);
  assert.match(page, /pay\.kiwify\.com\.br\/h8vgBbt/);
  assert.doesNotMatch(page, /<script[^>]*ciberseguranca\.js/);
  assert.doesNotMatch(page, /id="simulador"|id="cs-case"/);
  // O JS e o CSS do Lab não são publicados: fora do build e do cache offline.
  for (const file of ["ciberseguranca.js", "ciberseguranca-core.js", "ciberseguranca.css"]) {
    assert.ok(!read("build.mjs").includes(`"${file}"`), `${file} fora do build`);
    assert.ok(!read("service-worker.js").includes(file), `${file} fora do cache`);
  }
  // A página de bloqueio continua publicada, mas sem link gratuito no catálogo.
  assert.ok(read("build.mjs").includes(`"ciberseguranca.html"`));
  assert.doesNotMatch(read("sitemap.xml"), /ciberseguranca\.html/);
  for (const file of ["index.html", "app.js", "estudar.html"]) assert.doesNotMatch(read(file), /ciberseguranca\.html/);
  assert.match(read("ciberseguranca.js"),/bravacode\.ciberseguranca\.v1/);
  assert.doesNotMatch(read("ciberseguranca.js"),/fetch\(|XMLHttpRequest|WebSocket|swarm-cursores/);
});
