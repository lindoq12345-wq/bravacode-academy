import test from "node:test";
import assert from "node:assert/strict";
import { distributeLoad, modules, normalizeProgress, checkAnswer } from "./system-design-core.js";
import { readFileSync } from "node:fs";

test("3.000 usuários em três servidores: carga uniforme", () => {
  const result = distributeLoad(3000, 3);
  assert.deepEqual(result.nodes.map(n => n.assigned), [1000, 1000, 1000]);
  assert.equal(result.served, 3000);
  assert.equal(result.queued, 0);
});
test("servidor único, sobrecarga e falhas sem perda no modelo", () => {
  const result = distributeLoad(3000, 3, 1000, "single");
  assert.deepEqual(result.nodes.map(n => n.assigned), [3000, 0, 0]);
  assert.equal(result.served, 1000);
  assert.equal(result.queued, 2000);
  const fail = distributeLoad(3000, 3, 1000, "balanced", true);
  assert.deepEqual(fail.nodes.map(n => n.assigned), [1500, 1500, 0]);
  assert.equal(fail.nodes[2].online, false);
  assert.equal(fail.served, 2000);
  assert.equal(fail.queued, 1000);
});
test("casos extremos e invariantes de distribuição", () => {
  for (let users of [0, 1, 7, 1000, 1001, 3000, 10000]) {
    for (let servers = 1; servers <= 6; servers++) {
      for (const strategy of ["balanced", "single"]) {
        for (const failure of [false, true]) {
          const result = distributeLoad(users, servers, 1000, strategy, failure);
          assert.equal(result.served + result.queued, users);
          assert.equal(result.capacity, (servers - Number(failure)) * 1000);
          assert.ok(result.nodes.every(n => n.served <= 1000 && n.assigned === n.served + n.queued));
          assert.ok(result.nodes.filter(n => !n.online).every(n => n.assigned === 0));
        }
      }
    }
  }
  for (const input of [[-1, 3], [12.1, 2], [0, 0], [0, 7], [1, 1, 0], [1, 1, 1, "invalid"]]) {
    assert.throws(() => distributeLoad(...input), RangeError);
  }
});
test("dez módulos únicos com exercícios, quiz corrigível e progresso seguro", () => {
  assert.equal(modules.length, 10);
  assert.equal(new Set(modules.map(m => m.id)).size, 10);
  for (const m of modules) {
    assert.ok(m.title && m.lesson && m.example && m.practice && m.explanation && m.duration);
    assert.equal(m.options.length, 3);
    assert.ok(checkAnswer(m.id, m.correct));
    assert.equal(checkAnswer(m.id, (m.correct + 1) % 3), false);
  }
  assert.equal(checkAnswer("inexistente", 0), false);
  assert.deepEqual(normalizeProgress(["cache", "cache", "inexistente", "arquitetura"]), ["arquitetura", "cache"]);
  assert.deepEqual(normalizeProgress(null), []);
});
test("integração no catálogo, build, sitemap e cache offline", () => {
  const contents = path => readFileSync(new URL(path, import.meta.url), "utf8");
  for (const file of ["index.html","app.js","estudar.html","sitemap.xml"]) assert.match(contents("./"+file), /system-design\.html/);
  for (const file of ["system-design.html","system-design.js","system-design.css","system-design-core.js"]) {
    assert.ok(contents("./build.mjs").includes(`"${file}"`));
    assert.ok(contents("./service-worker.js").includes(`"./${file}"`));
  }
});
