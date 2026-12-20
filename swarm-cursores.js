// Enxame de cursores — animação decorativa do Radar em Foco.
// Vários cursores-fantasma deslizam pela tela e "clicam" em elementos,
// como se os agentes do time estivessem trabalhando no site.
// Código autoral, sem dependências, escrito do zero para este projeto.
// Não toca no conteúdo nem nos cliques do visitante: o overlay tem
// pointer-events: none, a animação dura poucos segundos por navegação e
// respeita prefers-reduced-motion. O visitante pode desligar a animação
// no botão fixo no canto da tela (a escolha fica salva no navegador).

export const DURACAO_MAXIMA_BURST_MS = 6000;
export const MAX_CURSORES = 5;
export const CHAVE_ARMAZENAMENTO = "swarm-cursores";
export const PALETA = ["#e5484d", "#f43f5e", "#fb7185", "#f97316", "#facc15"];
export const AGENTES = ["Muse", "Glória", "Dot", "Astra", "Hélio"];

const ID_OVERLAY = "swarm-cursores";
const ID_BOTAO = "swarm-toggle";
const PAUSA_CLIQUE_MS = 350;

// Curva suave de aceleração e frenagem entre dois pontos.
export function easeInOutCubic(t) {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function interpolar(p0, p1, t) {
  return { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t };
}

export function escolherCor(indice) {
  return PALETA[indice % PALETA.length];
}

// Rota de um cursor: entra por um lado da tela, passa por até 2 alvos
// visíveis e sai pelo lado oposto. `aleatorio` é injetável para testes.
export function gerarRota(largura, altura, alvos, aleatorio = Math.random) {
  const margem = 40;
  const entrada = { x: -margem, y: altura * (0.2 + aleatorio() * 0.6) };
  const saida = { x: largura + margem, y: altura * (0.2 + aleatorio() * 0.6) };
  const meio = alvos.slice(0, 2).map((alvo) => ({ x: alvo.x, y: alvo.y }));
  return [entrada, ...meio, saida];
}

// Linha do tempo de um cursor: trechos de movimento com pausa e clique
// em cada alvo intermediário. Devolve os segmentos e a duração total.
export function montarLinhaDoTempo(rota) {
  const segmentos = [];
  let t = 0;
  for (let i = 0; i < rota.length - 1; i++) {
    const de = rota[i];
    const ate = rota[i + 1];
    const distancia = Math.hypot(ate.x - de.x, ate.y - de.y);
    const duracao = Math.min(1100, Math.max(500, distancia / 0.9));
    segmentos.push({ inicio: t, fim: t + duracao, de, ate, clique: false });
    t += duracao;
    // Chegou num alvo (não na saída): pausa e "clica" nele.
    if (i + 1 < rota.length - 1) {
      segmentos.push({ inicio: t, fim: t + PAUSA_CLIQUE_MS, de: ate, ate, clique: true });
      t += PAUSA_CLIQUE_MS;
    }
  }
  return { segmentos, duracao: t };
}

// Posição do cursor num instante da linha do tempo.
export function posicaoNaLinhaDoTempo(linha, tempoMs) {
  if (tempoMs <= 0) return linha.segmentos[0].de;
  for (const segmento of linha.segmentos) {
    if (tempoMs < segmento.fim) {
      if (segmento.clique) return segmento.de;
      const progresso = easeInOutCubic((tempoMs - segmento.inicio) / (segmento.fim - segmento.inicio));
      return interpolar(segmento.de, segmento.ate, progresso);
    }
  }
  const ultimo = linha.segmentos[linha.segmentos.length - 1];
  return ultimo.ate;
}

function movimentoReduzido() {
  return typeof window !== "undefined"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function desligadoPeloVisitante() {
  try {
    return window.localStorage.getItem(CHAVE_ARMAZENAMENTO) === "off";
  } catch {
    // Armazenamento indisponível: a animação segue ligada por padrão.
    return false;
  }
}

function salvarPreferencia(ligado) {
  try {
    window.localStorage.setItem(CHAVE_ARMAZENAMENTO, ligado ? "on" : "off");
  } catch {
    // Sem armazenamento, a preferência vale só para esta visita.
  }
}

function injetarEstilos() {
  if (document.getElementById("swarm-cursores-css")) return;
  const style = document.createElement("style");
  style.id = "swarm-cursores-css";
  style.textContent = `
#${ID_OVERLAY} { position: fixed; inset: 0; z-index: 9999; pointer-events: none; overflow: hidden; }
.swarm-cursor { position: absolute; left: 0; top: 0; will-change: transform; opacity: 0; transition: opacity .35s ease; pointer-events: none; }
.swarm-cursor.swarm-visivel { opacity: .92; }
.swarm-cursor svg { display: block; filter: drop-shadow(0 1px 2px rgba(0,0,0,.45)); transition: transform .12s ease; }
.swarm-cursor.swarm-clicando svg { transform: scale(.82); }
.swarm-nome { display: inline-block; margin: 2px 0 0 10px; padding: 1px 6px; border-radius: 999px; background: rgba(0,0,0,.55); color: #fff; font: 600 10px/1.5 system-ui, sans-serif; white-space: nowrap; }
.swarm-anel { position: absolute; width: 30px; height: 30px; border: 2px solid currentColor; border-radius: 50%; pointer-events: none; animation: swarm-anel .45s ease-out forwards; }
@keyframes swarm-anel { from { transform: translate(-50%,-50%) scale(.4); opacity: .9; } to { transform: translate(-50%,-50%) scale(1.7); opacity: 0; } }
#${ID_BOTAO} { position: fixed; right: 12px; bottom: 12px; z-index: 10000; padding: .35rem .65rem; border: 1px solid var(--line, #303a5e); border-radius: 999px; background: var(--surface, #12172a); color: var(--text, #f5f7ff); font: 600 12px/1.4 system-ui, sans-serif; cursor: pointer; opacity: .85; }
#${ID_BOTAO}:hover, #${ID_BOTAO}:focus-visible { opacity: 1; outline: 2px solid var(--accent, #a78bfa); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { #${ID_OVERLAY}, #${ID_BOTAO} { display: none; } }
`;
  document.head.appendChild(style);
}

function criarBotao(ligado) {
  if (document.getElementById(ID_BOTAO)) return null;
  const botao = document.createElement("button");
  botao.id = ID_BOTAO;
  botao.type = "button";
  botao.setAttribute("aria-pressed", ligado ? "true" : "false");
  botao.textContent = ligado ? "Enxame ligado" : "Enxame desligado";
  botao.addEventListener("click", () => {
    const agoraLigado = botao.getAttribute("aria-pressed") !== "true";
    botao.setAttribute("aria-pressed", agoraLigado ? "true" : "false");
    botao.textContent = agoraLigado ? "Enxame ligado" : "Enxame desligado";
    salvarPreferencia(agoraLigado);
    if (agoraLigado) {
      ultimoBurst = 0;
      dispararBurst();
    } else {
      cancelarBurst?.();
    }
  });
  document.body.appendChild(botao);
  return botao;
}

// Alvos visíveis na tela para os cursores "clicarem": links, botões e títulos.
function alvosVisiveis() {
  const candidatos = document.querySelectorAll("a[href], button, h1, h2, h3, .react-news-card");
  const alvos = [];
  for (const el of candidatos) {
    if (alvos.length >= 8) break;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
    if (rect.right < 0 || rect.left > window.innerWidth) continue;
    alvos.push({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  }
  return alvos;
}

function criarCursor(indice) {
  const el = document.createElement("div");
  el.className = "swarm-cursor";
  el.style.setProperty("--swarm-cor", escolherCor(indice));
  el.innerHTML = `<svg viewBox="0 0 16 20" width="18" height="22" aria-hidden="true"><path d="M1.5 1 L1.5 15.5 L5.2 11.8 L7.6 18.2 L10.1 17.1 L7.7 10.7 L12.8 10.7 Z" fill="${escolherCor(indice)}" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/></svg><span class="swarm-nome">${AGENTES[indice % AGENTES.length]}</span>`;
  return el;
}

let emExecucao = false;
let ultimoBurst = 0;
let cancelarBurst = null;

function enxameLigado() {
  return document.getElementById(ID_BOTAO)?.getAttribute("aria-pressed") === "true"
    && !movimentoReduzido();
}

function dispararBurst() {
  const agora = Date.now();
  if (!enxameLigado() || emExecucao || agora - ultimoBurst < 900 || document.hidden) return;
  emExecucao = true;
  ultimoBurst = agora;
  const overlay = document.getElementById(ID_OVERLAY) ?? (() => {
    const div = document.createElement("div");
    div.id = ID_OVERLAY;
    div.setAttribute("aria-hidden", "true");
    document.body.appendChild(div);
    return div;
  })();
  const alvos = alvosVisiveis();
  const inicio = performance.now();
  const cursores = [];
  for (let i = 0; i < MAX_CURSORES; i++) {
    const el = criarCursor(i);
    overlay.appendChild(el);
    const rota = gerarRota(window.innerWidth, window.innerHeight, alvos.slice(i % 2));
    const linha = montarLinhaDoTempo(rota);
    cursores.push({ el, linha, atraso: i * 350, aneis: new Set() });
  }
  let frame;
  let limite;
  function finalizar() {
    if (cancelarBurst !== finalizar) return;
    cancelarBurst = null;
    cancelAnimationFrame(frame);
    clearTimeout(limite);
    overlay.remove();
    emExecucao = false;
  }
  cancelarBurst = finalizar;
  function quadro(tempo) {
    if (!enxameLigado() || document.hidden) {
      finalizar();
      return;
    }
    const decorrido = tempo - inicio;
    let ativos = 0;
    for (const cursor of cursores) {
      const t = decorrido - cursor.atraso;
      if (t < 0) {
        ativos++;
        continue;
      }
      if (t > cursor.linha.duracao) {
        cursor.el.classList.remove("swarm-visivel");
        continue;
      }
      ativos++;
      const pos = posicaoNaLinhaDoTempo(cursor.linha, t);
      cursor.el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      cursor.el.classList.add("swarm-visivel");
      // Entrou numa pausa de clique: mostra o anel e "aperta" o cursor.
      const indice = cursor.linha.segmentos.findIndex((s) => t >= s.inicio && t < s.fim);
      const segmento = cursor.linha.segmentos[indice];
      if (segmento?.clique && !cursor.aneis.has(indice)) {
        cursor.aneis.add(indice);
        cursor.el.classList.add("swarm-clicando");
        const anel = document.createElement("div");
        anel.className = "swarm-anel";
        anel.style.left = `${pos.x}px`;
        anel.style.top = `${pos.y}px`;
        anel.style.color = escolherCor(cursores.indexOf(cursor));
        overlay.appendChild(anel);
        anel.addEventListener("animationend", () => anel.remove());
        setTimeout(() => cursor.el.classList.remove("swarm-clicando"), PAUSA_CLIQUE_MS);
      }
    }
    if (ativos > 0 && decorrido < DURACAO_MAXIMA_BURST_MS) {
      frame = requestAnimationFrame(quadro);
    } else {
      // Fim do burst: remove o overlay e libera o próximo.
      finalizar();
    }
  }
  frame = requestAnimationFrame(quadro);
  // Trava de segurança: nenhum burst passa do tempo máximo.
  limite = setTimeout(finalizar, DURACAO_MAXIMA_BURST_MS);
}

// Monta a animação uma única vez por página. Pode ser chamado dos dois
// pontos globais do site (bundle React e brava-motion.js): a segunda
// chamada não faz nada, porque a flag vive no window, não no módulo.
export function initSwarmCursores() {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  if (window.__swarmCursores) return false;
  if (movimentoReduzido()) return false;
  window.__swarmCursores = true;
  injetarEstilos();
  const ligado = !desligadoPeloVisitante();
  criarBotao(ligado);
  const agendar = (atraso) => setTimeout(() => { if (!document.hidden) dispararBurst(); }, atraso);
  if (ligado) agendar(700);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelarBurst?.();
  });
  window.addEventListener("hashchange", () => agendar(300));
  window.addEventListener("popstate", () => agendar(300));
  window.addEventListener("pageshow", (evento) => { if (evento.persisted) agendar(300); });
  document.addEventListener("click", (evento) => {
    const link = evento.target?.closest?.("a[href]");
    if (link && link.getAttribute("href")?.startsWith("#")) agendar(400);
  });
  return true;
}
