// Testes do robô SIMULADO da vitrine do AtendeAI.
// Roda com: node --test atendeai-simulado.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  FAQ_SIMULADO,
  TICKETS_DEMONSTRACAO,
  responderSimulado,
  criarEstadoSimulacao,
  resumoFila,
  ordenarFila,
  sessaoRemotaDeExemplo,
  resetarContadorProtocolo,
  gerarProtocolo,
} from "./atendeai-simulado.js";

// CPF e senha só podem aparecer numa frase de negação/proibição —
// "nunca peço", "não troco", "só você digita". Um pedido ("me diga seu
// CPF") não teria a negação e reprova.
function mencionaSoComoProibicao(resposta, palavra) {
  const frases = String(resposta).split(/(?<=[.!?])\s+/);
  const re = new RegExp(palavra, "i");
  return frases.every((frase) => !re.test(frase) || /nunca|não|nao|só você/i.test(frase));
}

test("as 7 perguntas da FAQ real recebem a resposta da categoria certa", () => {
  const casos = [
    ["minha fatura venceu, como pago a segunda via?", "fatura", "faq"],
    ["quero negociar minha fatura, tem desconto?", "negociacao", "transbordo"],
    ["a luz los está vermelha, sem internet", "sinal", "faq"],
    ["como reinicio o roteador?", "reboot", "faq"],
    ["esqueci a senha do wifi, como troco?", "wifi", "faq"],
    ["meu chip não conecta na internet do celular, é APN?", "apn", "faq"],
    ["quero contestar um valor cobrado a mais na fatura", "contestacao", "transbordo"],
  ];
  for (const [pergunta, categoria, tipo] of casos) {
    const r = responderSimulado(pergunta);
    assert.equal(r.tipo, tipo, pergunta);
    assert.equal(r.categoria, categoria, pergunta);
    assert.ok(r.resposta.length > 20, pergunta);
    if (tipo === "faq") assert.equal(r.protocolo, null, pergunta);
    else assert.match(r.protocolo, /^DEMO-\d{8}-\d{4}$/, pergunta);
  }
});

test("a FAQ real tem 7 itens, sem pedir CPF e sem prometer valor ou prazo", () => {
  assert.equal(FAQ_SIMULADO.length, 7);
  assert.deepEqual(
    FAQ_SIMULADO.map((item) => item.categoria),
    ["negociacao", "contestacao", "fatura", "sinal", "reboot", "wifi", "apn"],
  );
  for (const item of FAQ_SIMULADO) {
    // CPF e senha só aparecem como proibição ("nunca peço") — nunca como pedido.
    assert.ok(mencionaSoComoProibicao(item.resposta, "cpf"), item.categoria);
    assert.ok(mencionaSoComoProibicao(item.resposta, "senha"), item.categoria);
    assert.ok(!/72h/i.test(item.resposta), item.categoria);
    assert.ok(!/me diz a nova senha/i.test(item.resposta), item.categoria);
  }
  const negociacao = FAQ_SIMULADO.find((item) => item.categoria === "negociacao");
  assert.ok(!/R\$/.test(negociacao.resposta), "negociação sem valores");
  const contestacao = FAQ_SIMULADO.find((item) => item.categoria === "contestacao");
  assert.ok(!/72h|prazo de/i.test(contestacao.resposta), "contestação sem promessa de prazo");
  assert.match(contestacao.resposta, /qual fatura, qual valor e o que está errado/, "contestação pergunta os 3 dados");
});

test("o reboot nunca manda apertar o botão reset; o LOS fala de falha massiva", () => {
  const reboot = responderSimulado("como reinicio o modem?");
  assert.match(reboot.resposta, /botão reset NUNCA/);
  assert.match(reboot.resposta, /ONT é separada/);
  const los = responderSimulado("a luz los está vermelha");
  assert.match(los.resposta, /falha massiva/);
  assert.match(los.resposta, /confere na central/);
  const apn = responderSimulado("meu celular não tem internet, configurar apn");
  assert.match(apn.resposta, /SMS automático/);
});

test("o robô nunca pede dado pessoal (CPF, senha, documento)", () => {
  for (const item of FAQ_SIMULADO) {
    assert.ok(mencionaSoComoProibicao(item.resposta, "cpf"), item.categoria);
    assert.ok(mencionaSoComoProibicao(item.resposta, "senha"), item.categoria);
    assert.ok(!/me diz a nova senha/i.test(item.resposta), item.categoria);
  }
  for (const pergunta of ["minha fatura venceu", "esqueci a senha do wifi", "meu chip não conecta"]) {
    const r = responderSimulado(pergunta);
    assert.ok(mencionaSoComoProibicao(r.resposta, "cpf"), pergunta);
    assert.ok(mencionaSoComoProibicao(r.resposta, "senha"), pergunta);
  }
});

test("pergunta fora da FAQ gera transbordo com protocolo DEMO-", () => {
  resetarContadorProtocolo();
  const r = responderSimulado("o céu está azul hoje?");
  assert.equal(r.tipo, "transbordo");
  assert.match(r.protocolo, /^DEMO-\d{8}-\d{4}$/);
  assert.match(r.resposta, /DEMO-\d{8}-\d{4}/);
  assert.ok(r.ticket, "transbordo cria ticket para a fila");
  assert.equal(r.ticket.protocolo, r.protocolo);
});

test("negociação e contestação vão para humano com protocolo e pedem o nome completo", () => {
  resetarContadorProtocolo();
  const r1 = responderSimulado("quero negociar minha fatura");
  assert.equal(r1.tipo, "transbordo");
  assert.equal(r1.categoria, "negociacao");
  assert.match(r1.protocolo, /^DEMO-\d{8}-\d{4}$/);
  assert.match(r1.resposta, /nome completo/);
  const r2 = responderSimulado("quero contestar um valor cobrado a mais");
  assert.equal(r2.tipo, "transbordo");
  assert.equal(r2.categoria, "contestacao");
  assert.notEqual(r2.protocolo, r1.protocolo, "protocolos não se repetem");
});

test("cancelamento vai para humano com protocolo", () => {
  resetarContadorProtocolo();
  const r = responderSimulado("quero cancelar meu plano");
  assert.equal(r.tipo, "transbordo");
  assert.match(r.protocolo, /^DEMO-\d{8}-\d{4}$/);
});

test("nome completo é registrado no protocolo; só o primeiro nome não identifica", () => {
  resetarContadorProtocolo();
  const estado = criarEstadoSimulacao();
  const r1 = responderSimulado("quero contestar um valor cobrado a mais", estado);
  assert.equal(r1.tipo, "transbordo");
  const soPrimeiro = responderSimulado("João", estado);
  assert.match(soPrimeiro.resposta, /nome completo/);
  assert.equal(soPrimeiro.nomeRegistrado, null);
  const completo = responderSimulado("João Silva Teste", estado);
  assert.match(completo.resposta, /Obrigado, João!/);
  assert.match(completo.resposta, new RegExp(r1.protocolo));
  assert.equal(completo.nomeRegistrado.nome, "João Silva Teste");
  assert.equal(completo.nomeRegistrado.protocolo, r1.protocolo);
});

test("outra pergunta depois do pedido de nome segue o fluxo normal, sem registrar nome", () => {
  const estado = criarEstadoSimulacao();
  responderSimulado("quero negociar minha fatura", estado);
  const r = responderSimulado("minha internet caiu, não tem sinal", estado);
  assert.equal(r.categoria, "sinal");
  assert.equal(r.nomeRegistrado, null);
});

test("diagnóstico da impressora offline: no máximo 3 perguntas, guia, oferta remota e sessão só-visualização", () => {
  resetarContadorProtocolo();
  const estado = criarEstadoSimulacao();
  const p0 = responderSimulado("minha impressora está offline, não imprime", estado);
  assert.equal(p0.tipo, "diagnostico");
  assert.match(p0.resposta, /no máximo 3 perguntas/);
  const p1 = responderSimulado("não aparece na lista", estado);
  assert.equal(p1.tipo, "diagnostico");
  const p2 = responderSimulado("sim, ligada e cabo conectado", estado);
  assert.equal(p2.tipo, "diagnostico");
  assert.match(p2.resposta, /Desliga a impressora/);
  const v1 = responderSimulado("reiniciei e não apareceu", estado);
  assert.equal(v1.tipo, "diagnostico");
  assert.match(v1.resposta, /Reinicia o computador/);
  const v2 = responderSimulado("reiniciei e continua sem aparecer", estado);
  assert.equal(v2.tipo, "diagnostico");
  assert.match(v2.resposta, /Quer que um técnico veja sua tela/);
  assert.match(v2.resposta, /só em visualização/);
  const sim = responderSimulado("sim", estado);
  assert.equal(sim.tipo, "remoto");
  assert.match(sim.resposta, /só-visualização/);
  assert.match(sim.protocolo, /^DEMO-\d{8}-\d{4}$/);
  assert.ok(sim.ticket, "sessão remota cria ticket");
  assert.equal(sim.ticket.status, "Em atendimento");
  assert.equal(sim.sessaoRemota.status, "visualizacao");
  const fim = responderSimulado("ENCERRAR", estado);
  assert.match(fim.resposta, /encerrada/);
  assert.match(fim.resposta, /Nada ficou instalado/);
});

test("diagnóstico resolvido pelo guia fecha sem ticket nem sessão remota", () => {
  const estado = criarEstadoSimulacao();
  responderSimulado("minha impressora está offline", estado);
  responderSimulado("não aparece", estado);
  responderSimulado("sim, ligada", estado);
  const r = responderSimulado("reiniciei e agora apareceu, resolveu!", estado);
  assert.equal(r.tipo, "diagnostico");
  assert.match(r.resposta, /resolvido pelo guia/);
  assert.equal(r.ticket, null);
  assert.equal(r.sessaoRemota, null);
});

test("fatura nunca oferece sessão remota: vai para a FAQ ou para o humano", () => {
  const estado = criarEstadoSimulacao();
  const r = responderSimulado("quero a segunda via da minha fatura", estado);
  assert.equal(r.tipo, "faq");
  assert.equal(r.sessaoRemota, null);
  assert.doesNotMatch(r.resposta, /sessão remota|veja sua tela/);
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
  // As 4 categorias de exemplo: 2ª via, negociação, LOS vermelha e Wi-Fi.
  assert.deepEqual(
    TICKETS_DEMONSTRACAO.map((t) => t.categoria),
    ["LOS vermelha", "Negociação", "Wi-Fi sem internet", "2ª via da fatura", "Impressora"],
  );
  assert.equal(TICKETS_DEMONSTRACAO.filter((t) => t.urgente).length, 1, "1 urgente");
  assert.equal(TICKETS_DEMONSTRACAO.filter((t) => t.status === "Resolvido pelo guia").length, 1, "1 resolvido pelo guia");
  assert.equal(TICKETS_DEMONSTRACAO.filter((t) => t.sessaoRemota).length, 1, "1 sessão remota ativa");
});

test("resumo do painel é calculado da fila fictícia: total do dia, aguardando, resolvidos, sessões e urgentes", () => {
  const resumo = resumoFila(TICKETS_DEMONSTRACAO);
  assert.equal(resumo.total, 5);
  assert.equal(resumo.totalDoDia, 5, "total do dia é o total da fila de hoje");
  assert.equal(resumo.aguardando, 3);
  assert.equal(resumo.emAtendimento, 1);
  assert.equal(resumo.resolvidosPeloGuia, 1);
  assert.equal(resumo.sessoesRemotasAtivas, 1);
  assert.equal(resumo.urgentes, 1);
  const ordenada = ordenarFila(TICKETS_DEMONSTRACAO);
  assert.equal(ordenada[0].cliente, "Ana", "urgente sobe para o topo");
  assert.equal(ordenada.length, 5);
});

test("sessão remota de exemplo deriva do ticket com sessão ativa, sem inventar id", () => {
  const sessao = sessaoRemotaDeExemplo(TICKETS_DEMONSTRACAO);
  assert.ok(sessao, "há sessão de exemplo na fila");
  assert.equal(sessao.id, "RS-DEMO-20261213-0005");
  assert.equal(sessao.protocolo, "DEMO-20261213-0005");
  assert.equal(sessao.cliente, "Elisa");
  assert.equal(sessao.categoria, "Impressora");
  assert.equal(sessaoRemotaDeExemplo([]), null, "sem ticket com sessão, sem sessão de exemplo");
  assert.equal(sessaoRemotaDeExemplo(TICKETS_DEMONSTRACAO.filter((t) => !t.sessaoRemota)), null);
});

test("o módulo não faz nenhuma chamada de rede (sem fetch, sem URL externa)", () => {
  const src = readFileSync(new URL("./atendeai-simulado.js", import.meta.url), "utf8");
  assert.ok(!src.includes("fetch("), "sem fetch");
  assert.ok(!src.includes("XMLHttpRequest"), "sem XHR");
  assert.ok(!src.includes("WebSocket"), "sem WebSocket");
  assert.ok(!src.includes("http://") && !src.includes("https://"), "sem URL externa");
  assert.ok(!src.includes("localStorage") && !src.includes("sessionStorage"), "nada salvo no navegador");
});
