// Testes do enxame de cursores (swarm-cursores.js): as funções puras
// (curva, interpolação, rota e linha do tempo) e as travas obrigatórias
// lidas no código-fonte — pointer-events none, movimento reduzido,
// botão de desligar, duração curta e sem bloqueio de clique.
// Segue o padrão dos testes do repo: node --test, sem DOM no import.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  DURACAO_MAXIMA_BURST_MS,
  ESCALONAMENTO_MS,
  MAX_CURSORES,
  AGENTES,
  PALETA,
  easeInOutCubic,
  interpolar,
  escolherCor,
  distribuirAlvos,
  gerarRota,
  montarLinhaDoTempo,
  posicaoNaLinhaDoTempo,
} from "../swarm-cursores.js";

const fonte = await readFile("swarm-cursores.js", "utf8");

test("Curva: easeInOutCubic começa e termina parada, com meio no meio", () => {
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(1), 1);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.ok(easeInOutCubic(0.25) < 0.25, "começa devagar");
  assert.ok(easeInOutCubic(0.75) > 0.75, "termina devagar");
  assert.equal(easeInOutCubic(-2), 0, "fora do intervalo trava em 0");
  assert.equal(easeInOutCubic(3), 1, "fora do intervalo trava em 1");
});

test("Interpolação: ponto médio e extremos", () => {
  assert.deepEqual(interpolar({ x: 0, y: 0 }, { x: 100, y: 50 }, 0), { x: 0, y: 0 });
  assert.deepEqual(interpolar({ x: 0, y: 0 }, { x: 100, y: 50 }, 1), { x: 100, y: 50 });
  assert.deepEqual(interpolar({ x: 0, y: 0 }, { x: 100, y: 50 }, 0.5), { x: 50, y: 25 });
});

test("Cores: paleta vermelha do Radar, um agente por cor", () => {
  assert.equal(MAX_CURSORES, 5);
  assert.equal(AGENTES.length, 5);
  assert.equal(new Set(AGENTES.map(a => a.id)).size, MAX_CURSORES);
  assert.ok(PALETA.every((cor) => /^#[0-9a-f]{6}$/i.test(cor)), "cores hex válidas");
  assert.ok(PALETA.slice(0, 3).every((cor) => cor.startsWith("#f") || cor.startsWith("#e")),
    "as três primeiras cores são da família do vermelho");
  assert.equal(escolherCor(0), PALETA[0]);
  assert.equal(escolherCor(5), PALETA[0], "a paleta gira");
});

test("Rota: entra por um lado, passa pelos alvos e sai pelo outro", () => {
  const aleatorio = () => 0.5;
  const alvos = [{ x: 300, y: 200 }, { x: 600, y: 400 }, { x: 900, y: 100 }];
  const rota = gerarRota(1200, 800, alvos, aleatorio);
  assert.equal(rota.length, 4, "entrada + 2 alvos + saída");
  assert.ok(rota[0].x < 0, "começa fora da tela, à esquerda");
  assert.ok(rota[rota.length - 1].x > 1200, "termina fora da tela, à direita");
  assert.deepEqual(rota[1], { x: 300, y: 200 });
  assert.deepEqual(rota[2], { x: 600, y: 400 });
  for (const ponto of rota.slice(1, -1)) {
    assert.ok(ponto.y >= 0 && ponto.y <= 800, "alvos dentro da altura da tela");
  }
  const semAlvos = gerarRota(1200, 800, [], aleatorio);
  assert.equal(semAlvos.length, 2, "sem alvos, a rota é só entrar e sair");
});

test("Linha do tempo: movimento com pausa de clique em cada alvo", () => {
  const rota = [{ x: -40, y: 100 }, { x: 300, y: 200 }, { x: 600, y: 300 }, { x: 1240, y: 150 }];
  const linha = montarLinhaDoTempo(rota);
  assert.equal(linha.segmentos.length, 5, "3 movimentos + 2 pausas de clique");
  assert.equal(linha.segmentos.filter((s) => s.clique).length, 2);
  assert.ok(linha.duracao > 0 && linha.duracao <= DURACAO_MAXIMA_BURST_MS,
    "a linha do tempo cabe no tempo máximo do burst");
  assert.deepEqual(posicaoNaLinhaDoTempo(linha, 0), { x: -40, y: 100 });
  const fim = posicaoNaLinhaDoTempo(linha, linha.duracao + 1000);
  assert.deepEqual(fim, { x: 1240, y: 150 }, "depois do fim, fica na saída");
  const meio = posicaoNaLinhaDoTempo(linha, linha.segmentos[0].fim / 2);
  assert.ok(meio.x > -40 && meio.x < 300, "no meio do primeiro trecho, está entre os pontos");
});

test("Duração: nenhum burst passa de 6 segundos", () => {
  assert.ok(DURACAO_MAXIMA_BURST_MS <= 6000, "trava de segurança curta");
});

test("Cada mascote tem desenho e slogan próprios com a marca local da plataforma", () => {
  assert.deepEqual(AGENTES.map(a => a.id), ["muse", "gloria", "dot", "astra", "helio"]);
  assert.equal(new Set(AGENTES.map(a => a.desenho)).size, MAX_CURSORES);
  assert.equal(new Set(AGENTES.map(a => a.slogan)).size, MAX_CURSORES);
  for (const { desenho, slogan, marca, plataforma } of AGENTES) {
    assert.match(desenho, /<path/);
    assert.match(marca, /^<svg .*viewBox="0 0 24 24"/);
    assert.doesNotMatch(marca + desenho, /<script|<image|href=|on\w+=/i);
    assert.ok(plataforma && slogan.length > 0 && slogan.length <= 18);
  }
  assert.doesNotMatch(fonte, /swarm-nome|swarm-emoji/);
});

test("As falas aparecem em dois grupos durante as paradas e cabem no tempo da animação", () => {
  for (const parada of [1, 2]) {
    const grupo = AGENTES.filter(a => a.parada === parada);
    assert.ok(grupo.length >= 2 && grupo.length <= 3);
  }
  distribuirAlvos(390, 844, []).forEach((par, i) => {
    const linha = montarLinhaDoTempo(gerarRota(390, 844, par, () => .5, i));
    const fala = linha.segmentos.filter(s => s.clique)[AGENTES[i].parada - 1];
    assert.ok(fala.fim - fala.inicio >= 800);
    assert.ok(fala.fim + i * ESCALONAMENTO_MS < DURACAO_MAXIMA_BURST_MS);
  });
});

test("Os agentes ocupam faixas diferentes e mantêm espaço para mascotes e player", () => {
  for (const [largura, altura] of [[320, 568], [390, 844], [768, 1024], [1920, 1080]]) {
    const pontos = [{ x: -5, y: 10 }, { x: largura, y: 100 }, { x: 27, y: 95 }];
    const alvos = distribuirAlvos(largura, altura, pontos);
    assert.equal(alvos.length, MAX_CURSORES);
    for (const [i, par] of alvos.entries()) {
      assert.equal(par.length, 2);
      assert.ok(Math.abs(par[0].x - par[1].x) > largura / 4);
      for (const ponto of par) {
        assert.ok(ponto.x >= 12 && ponto.x + 100 <= largura);
        assert.ok(ponto.y >= 38 && ponto.y <= altura - (largura < 720 ? 176 : 144));
        if (i) assert.ok(alvos[i - 1].every(anterior => anterior.y < ponto.y));
      }
    }
  }
});

test("Rotas curvas alternam os lados e terminam com a saída do último agente", () => {
  for (const [largura, altura] of [[360, 800], [3840, 2160]]) {
    distribuirAlvos(largura, altura, []).forEach((alvos, i) => {
      const rota = gerarRota(largura, altura, alvos, () => .5, i);
      assert.ok(i % 2 ? rota[0].x > largura : rota[0].x < 0);
      assert.ok(i % 2 ? rota.at(-1).x < 0 : rota.at(-1).x > largura);
      const linha = montarLinhaDoTempo(rota);
      assert.ok(linha.duracao + i * ESCALONAMENTO_MS <= DURACAO_MAXIMA_BURST_MS);
      const trecho = linha.segmentos[2];
      const meio = posicaoNaLinhaDoTempo(linha, (trecho.inicio + trecho.fim) / 2);
      assert.notEqual(meio.y, interpolar(trecho.de, trecho.ate, .5).y);
      assert.deepEqual(posicaoNaLinhaDoTempo(linha, trecho.fim), alvos[1]);
    });
  }
});

test("O movimento acompanha as seções sem ouvir a rolagem nem disparar ações do visitante", () => {
  assert.match(fonte, /new IntersectionObserver/);
  assert.match(fonte, /new MutationObserver/);
  assert.doesNotMatch(fonte, /addEventListener\(["']scroll["']|\.click\(|preventDefault\(/);
  assert.match(fonte, /entradas\.disconnect\(\)/);
  assert.match(fonte, /animacao\.cancel\(\)/);
  assert.match(fonte, /ambiente\?\.remove\(\)/);
});

test("Trava 1: o overlay nunca bloqueia clique, leitura ou rolagem", () => {
  assert.match(fonte, /pointer-events: none/, "overlay com pointer-events none");
  assert.match(fonte, /position: fixed; inset: 0/, "overlay cobre a tela sem interceptar nada");
  assert.ok(!fonte.includes("addEventListener(\"click\"") || fonte.includes("closest"),
    "o único clique ouvido é o de links internos, para reagendar o burst");
});

test("Trava 2: respeita prefers-reduced-motion", () => {
  assert.match(fonte, /prefers-reduced-motion: reduce/, "checa movimento reduzido no JS");
  assert.match(fonte, /if \(movimentoReduzido\(\)\) return false/, "não monta nada com movimento reduzido");
  assert.match(fonte, /@media \(prefers-reduced-motion: reduce\)/, "o CSS também desliga");
});

test("Trava 3: botão visível para desligar, com a escolha salva", () => {
  assert.match(fonte, /id="swarm-toggle"|ID_BOTAO/, "botão com id próprio");
  assert.match(fonte, /aria-pressed/, "botão informa ligado/desligado");
  assert.match(fonte, /localStorage\.getItem\(CHAVE_ARMAZENAMENTO\)/, "lê a preferência salva");
  assert.match(fonte, /localStorage\.setItem\(CHAVE_ARMAZENAMENTO,\s*ligado\s*\?\s*"on"\s*:\s*"off"\)/, "salva a preferência");
  assert.match(fonte, /Enxame ligado/, "rótulo quando ligado");
  assert.match(fonte, /Enxame desligado/, "rótulo quando desligado");
  assert.match(fonte, /if \(!enxameLigado\(\) \|\| emExecucao/, "não inicia novo burst desligado");
  assert.match(fonte, /cancelarBurst\?\.\(\)/, "cancela burst ativo quando desliga");
  assert.match(fonte, /overlay\.remove\(\)/, "remove cursores e anéis ao finalizar");
});

test("Trava 4: uma única montagem, mesmo com os dois pontos globais", () => {
  assert.match(fonte, /window\.__swarmCursores/, "flag no window evita montar duas vezes");
  assert.match(fonte, /if \(window\.__swarmCursores\) return false/, "segunda chamada não faz nada");
});

test("Trava 5: sem dependências externas e sem tocar no conteúdo", () => {
  assert.doesNotMatch(fonte, /document\.write/, "nada de document.write");
  assert.doesNotMatch(fonte, /https?:\/\//, "nenhuma URL externa no módulo");
  assert.doesNotMatch(fonte, /innerHTML.*noticia|querySelector\("main"\)/, "não reescreve o conteúdo");
  assert.match(fonte, /aria-hidden/, "overlay escondido de leitores de tela");
});

test("Integração: montado nos dois pontos globais e no build", async () => {
  const motion = await readFile("brava-motion.js", "utf8");
  assert.ok(motion.includes("swarm-cursores.js"), "brava-motion.js importa o módulo");
  assert.ok(motion.includes("initSwarmCursores"), "brava-motion.js inicializa o enxame");
  const client = await readFile("src/react/client.jsx", "utf8");
  assert.ok(client.includes("swarm-cursores.js"), "client.jsx importa o módulo");
  assert.ok(client.includes("initSwarmCursores"), "client.jsx inicializa o enxame");
  const build = await readFile("build.mjs", "utf8");
  assert.ok(build.includes('"swarm-cursores.js"'), "build.mjs copia o módulo para dist");
});
