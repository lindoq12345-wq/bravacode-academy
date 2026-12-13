// Testes do robô SIMULADO da vitrine do AtendeAI.
// Roda com: node --test atendeai-simulado.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  FAQ_SIMULADO,
  TICKETS_DEMONSTRACAO,
  responderSimulado,
  resetarContadorProtocolo,
  gerarProtocolo,
} from "./atendeai-simulado.js";

test("as 5 perguntas da FAQ recebem a resposta da categoria certa", () => {
  const casos = [
    ["minha fatura venceu, como pago a segunda via?", "fatura"],
    ["minha internet caiu, não tem sinal", "sinal"],
    ["como reinicio o roteador?", "reboot"],
    ["esqueci a senha do wifi, como troco?", "wifi"],
    ["meu chip não conecta na internet do celular, é APN?", "apn"],
  ];
  for (const [pergunta, categoria] of casos) {
    const r = responderSimulado(pergunta);
    assert.equal(r.tipo, "faq", pergunta);
    assert.equal(r.categoria, categoria, pergunta);
    assert.ok(r.resposta.length > 20, pergunta);
    assert.equal(r.protocolo, null, pergunta);
  }
});

test("o robô nunca pede dado pessoal (CPF, senha, documento)", () => {
  for (const item of FAQ_SIMULADO) {
    assert.ok(!/cpf/i.test(item.resposta), item.categoria);
    assert.ok(!/me diz a nova senha/i.test(item.resposta), item.categoria);
  }
  for (const pergunta of ["minha fatura venceu", "esqueci a senha do wifi", "meu chip não conecta"]) {
    const r = responderSimulado(pergunta);
    assert.ok(!/cpf/i.test(r.resposta), pergunta);
  }
});

test("pergunta fora da FAQ gera transbordo com protocolo DEMO-", () => {
  resetarContadorProtocolo();
  const r = responderSimulado("o céu está azul hoje?");
  assert.equal(r.tipo, "transbordo");
  assert.match(r.protocolo, /^DEMO-\d{8}-\d{4}$/);
  assert.match(r.resposta, /DEMO-\d{8}-\d{4}/);
});

test("contestação e cancelamento vão para humano com protocolo", () => {
  resetarContadorProtocolo();
  const r1 = responderSimulado("quero contestar um valor cobrado a mais na fatura");
  assert.equal(r1.tipo, "transbordo");
  assert.match(r1.protocolo, /^DEMO-\d{8}-\d{4}$/);
  const r2 = responderSimulado("quero cancelar meu plano");
  assert.equal(r2.tipo, "transbordo");
  assert.notEqual(r2.protocolo, r1.protocolo, "protocolos não se repetem");
});

test("protocolos são sequenciais e não se repetem na sessão", () => {
  resetarContadorProtocolo();
  const a = responderSimulado("xyzzy desconhecido um");
  const b = responderSimulado("xyzzy desconhecido dois");
  assert.ok(a.protocolo < b.protocolo, `${a.protocolo} < ${b.protocolo}`);
  assert.equal(gerarProtocolo(3), a.protocolo.replace(/-\d{4}$/, "-0003"));
});

test("saudação responde sem transbordo", () => {
  const r = responderSimulado("bom dia");
  assert.equal(r.tipo, "faq");
  assert.equal(r.protocolo, null);
});

test("fila de demonstração tem 5 tickets fictícios, sem número real", () => {
  assert.equal(TICKETS_DEMONSTRACAO.length, 5);
  for (const t of TICKETS_DEMONSTRACAO) {
    assert.ok(t.cliente && t.categoria && t.espera && t.status);
    assert.ok(!/\d{10,}/.test(JSON.stringify(t)), "nenhum telefone real no ticket");
  }
  assert.deepEqual(
    TICKETS_DEMONSTRACAO.map((t) => t.cliente),
    ["Ana", "Bruno", "Carla", "Daniel", "Elisa"],
  );
});

test("o módulo não faz nenhuma chamada de rede (sem fetch, sem URL externa)", () => {
  const src = readFileSync(new URL("./atendeai-simulado.js", import.meta.url), "utf8");
  assert.ok(!src.includes("fetch("), "sem fetch");
  assert.ok(!src.includes("XMLHttpRequest"), "sem XHR");
  assert.ok(!src.includes("WebSocket"), "sem WebSocket");
  assert.ok(!src.includes("http://") && !src.includes("https://"), "sem URL externa");
  assert.ok(!src.includes("localStorage") && !src.includes("sessionStorage"), "nada salvo no navegador");
});
