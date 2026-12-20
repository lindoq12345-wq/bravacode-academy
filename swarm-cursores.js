// Enxame de cursores — animação decorativa do Radar em Foco.
// Vários cursores-fantasma deslizam pela tela e "clicam" em elementos,
// como se os agentes do time estivessem trabalhando no site.
// Código autoral, sem dependências, escrito do zero para este projeto.
// Os voos curtos acompanham a navegação e a chegada de novas seções.
// Os demais efeitos decorativos compartilham a preferência do visitante.

export const DURACAO_MAXIMA_BURST_MS = 6000;
export const AGENTES = ["😎", "🤩", "🤖", "🚀", "☀️"];
export const MAX_CURSORES = AGENTES.length;
export const CHAVE_ARMAZENAMENTO = "swarm-cursores";
export const PALETA = ["#e5484d", "#f43f5e", "#fb7185", "#f97316", "#facc15"];

const ID_OVERLAY = "swarm-cursores";
const ID_BOTAO = "swarm-toggle";
const PAUSA_CLIQUE_MS = 410;
export const ESCALONAMENTO_MS = 145;
const RASTRO = 6;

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

// Um corredor por agente. Procuramos as bordas dos elementos, deixando
// livre o centro dos títulos e botões, inclusive em telas estreitas.
export function distribuirAlvos(largura, altura, candidatos, topo = 38) {
  const faixa = Math.max(0, altura - topo - 122) / MAX_CURSORES;
  const espaco = Math.max(0, largura - 126);
  return AGENTES.map((_, i) => {
    const y = topo + faixa * (i + .5);
    return [0, 1].map((passo) => {
      const direita = (i + passo) % 2;
      const recuo = [.08, .18, .04, .23, .11][(i + passo) % MAX_CURSORES];
      const x = 18 + espaco * (direita ? 1 - recuo : recuo);
      const centro = { x, y: y + (direita ? 1 : -1) * faixa * .09 };
      let melhor = centro;
      let distancia = 1;
      for (const ponto of candidatos) {
        if (ponto.x < 12 || ponto.x > largura - 100) continue;
        const d = Math.hypot((ponto.x - x) / (espaco * .18 + 1), (ponto.y - centro.y) / (faixa * .24 + 1));
        if (d < distancia) {
          melhor = ponto;
          distancia = d;
        }
      }
      return melhor;
    });
  });
}

// Os agentes entram alternadamente pelos dois lados da tela.
export function gerarRota(largura, altura, alvos, aleatorio = Math.random, indice = 0) {
  const esquerda = -120;
  const direita = largura + 120;
  const nivel = (alvos[0]?.y ?? altura / 2) + (aleatorio() - .5) * altura * .12;
  const entrada = { x: indice % 2 ? direita : esquerda, y: nivel };
  const saida = { x: indice % 2 ? esquerda : direita, y: altura - nivel };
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
    const duracao = Math.min(1100, Math.max(810, distancia / 1.1));
    const arco = Math.sign(ate.x - de.x) * Math.min(84, distancia * .17) * (i === 1 ? -1 : 1);
    segmentos.push({ inicio: t, fim: t + duracao, de, ate, arco, clique: false });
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
      const ponto = interpolar(segmento.de, segmento.ate, progresso);
      ponto.y += segmento.arco * 4 * progresso * (1 - progresso);
      return ponto;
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

const DESTAQUES = ".home-intro,.revista-hero,.sports-hero,.bravatv-hero,.demo-hero,.carreira-hero,.portal-hero";
const CARTOES = [
  ".study-card", ".home-facts > span", ".home-course", ".renew-card", ".react-card", ".react-stat",
  ".revista-card", ".portal-story", ".sports-live-card", ".sports-section-heading", ".bravatv-card",
  ".carreira-card", ".study-panel", ".demo-chat-card", ".demo-painel-stat", ".demo-secao",
].join(",");
const ENTRADAS = `main :is(${CARTOES},h1,.home-copy > h2,.home-copy > p,.carreira-eyebrow,.action-row,.carreira-actions)`;

function injetarEstilos() {
  if (document.getElementById("swarm-cursores-css")) return;
  const style = document.createElement("style");
  style.id = "swarm-cursores-css";
  style.textContent = `
/* Preserve o contraste dos botões com brilho nos dois temas, inclusive
   em links visitados e quando o visitante prefere movimento reduzido. */
a.carreira-button:not(.radar-whatsapp) { color: var(--button-text); }
#${ID_OVERLAY}, #swarm-ambiente {
  position: fixed; inset: 0; z-index: 48; pointer-events: none; overflow: hidden;
}
#${ID_OVERLAY} *, #swarm-ambiente * { pointer-events: none; }
.swarm-cursor, .swarm-rastro {
  position: absolute; left: 0; top: 0; will-change: transform; opacity: 0;
}
.swarm-cursor { width: max-content; z-index: 1; }
.swarm-cursor.swarm-visivel { opacity: .93; }
.swarm-cursor.swarm-clicando { opacity: 1; }
.swarm-cursor svg {
  display: block; filter: drop-shadow(0 2px 3px #10081d88);
  transform-origin: 2px 2px; transition: transform .16s ease;
}
.swarm-cursor.swarm-clicando svg { transform: scale(.72) rotate(-12deg); }
.swarm-emoji {
  display: grid; place-items: center; box-sizing: border-box;
  margin: -9px 0 0 18px; width: 34px; height: 34px;
  border: 2px solid var(--swarm-cor); border-radius: 50%;
  background: #171325; color: #fff;
  box-shadow: 0 0 0 1px #fff, 0 3px 9px #09031b66, 0 0 14px var(--swarm-cor);
  font: 20px/1 "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;
  transition: transform .2s ease;
}
.swarm-clicando .swarm-emoji { transform: scale(1.14) rotate(10deg); }
.swarm-rastro {
  width: 9px; height: 9px; border-radius: 50%; background: currentColor;
  box-shadow: 0 0 9px currentColor; transform-origin: 0 0;
}
.swarm-anel {
  position: absolute; width: 52px; height: 52px; border: 2px solid currentColor;
  border-radius: 50%; box-shadow: inset 0 0 14px currentColor, 0 0 12px currentColor;
  animation: swarm-anel .66s ease-out forwards;
}
.swarm-anel::after {
  content: ""; position: absolute; inset: -19px; border: 3px dotted;
  border-radius: 50%; animation: swarm-giro 1.6s linear infinite;
}
@keyframes swarm-anel {
  from { transform: translate(-50%,-50%) scale(.12); opacity: 1; }
  to { transform: translate(-50%,-50%) scale(1.58); opacity: 0; }
}
#${ID_BOTAO} {
  position: fixed; z-index: 52; right: max(.8rem,env(safe-area-inset-right));
  bottom: max(.8rem,env(safe-area-inset-bottom)); min-height: 40px;
  padding: 0 13px; display: inline-flex; align-items: center; justify-content: center; gap: 9px;
  border: 1px solid #645677; border-radius: 999px; background: #161425; color: #fff;
  box-shadow: 0 4px 15px #06081c36; font: 650 12px/1.3 system-ui,sans-serif; cursor: pointer;
}
body:has(#radio-brava) #${ID_BOTAO} { bottom: calc(max(1rem,env(safe-area-inset-bottom)) + 4.25rem); }
#${ID_BOTAO}::before {
  content: ""; width: 9px; height: 9px; border-radius: 50%; background: #aca6be;
}
#${ID_BOTAO}[aria-pressed=true] { border-color: #ff728b; }
#${ID_BOTAO}[aria-pressed=true]::before {
  background: #ff536b; animation: swarm-pulso 1.9s ease-out infinite;
}
#${ID_BOTAO}:is(:hover,:focus-visible) { outline: 2px solid #ff647e; outline-offset: 2px; }
@keyframes swarm-pulso {
  from { box-shadow: 0 0 0 0 #ff4769ee; } to { box-shadow: 0 0 0 8px #ff476900; }
}
@media (min-width: 720px) {
  .swarm-emoji { width: 40px; height: 40px; margin-left: 22px; font-size: 24px; }
  .swarm-cursor svg { width: 32px; height: 36px; }
  body:has(#radio-brava) #${ID_BOTAO} { bottom: max(1.25rem,env(safe-area-inset-bottom)); right: 23rem; }
}
@media (prefers-reduced-motion: reduce), print {
  #${ID_OVERLAY}, #${ID_BOTAO}, #swarm-ambiente { display: none; }
}
@media screen and (prefers-reduced-motion: no-preference) {
  /* O feixe acompanha a navegação. O radar permanece atrás do texto. */
  #swarm-ambiente::before {
    content: ""; position: absolute; top: 0; left: 0; width: 54%; height: 3px;
    background: linear-gradient(90deg,transparent,#ff3864,#ffab65,#fff,#68f5ff,transparent);
    filter: drop-shadow(0 2px 5px #ff507a); animation: swarm-feixe 3.5s ease-in-out infinite;
  }
  @keyframes swarm-feixe { from { transform: translateX(-100%); } to { transform: translateX(192%); } }
  #swarm-ambiente::after {
    content: ""; position: absolute; left: 0; top: 0; width: 3px; height: 28%;
    background: linear-gradient(transparent,#916cff,#ff7590 84%,#ffeacb 89%,transparent);
    filter: drop-shadow(2px 0 4px #ff526d); animation: swarm-orbita 5.5s ease-in-out infinite;
  }
  @keyframes swarm-orbita {
    from { transform: translateY(-100%); }
    47%, 52% { opacity: 1; }
    49%, 50% { opacity: 0; }
    49% { transform: translateY(365%); }
    50% { transform: translate(calc(100vw - 3px),365%) rotate(.5turn); }
    to { transform: translate(calc(100vw - 3px),-100%) rotate(.5turn); }
  }
  :root[data-enxame] :is(${DESTAQUES}) { position: relative; isolation: isolate; }
  /* A folga acomoda a diagonal do quadrado enquanto gira, sem alargar a página. */
  :root[data-enxame] :is(${DESTAQUES})::after {
    content: ""; position: absolute; z-index: -1; top: 7px; right: min(8.5%,4rem);
    width: min(39%, 18rem); aspect-ratio: 1; border-radius: 50%; pointer-events: none;
    background:
      radial-gradient(circle at 50% 7%, #ff758b 0 2%, transparent 2.6%),
      radial-gradient(circle at 76% 68%, #52e7ff 0 1.6%, transparent 2.2%),
      radial-gradient(circle at 35% 55%, #ffaf60 0 1.5%, transparent 2.3%),
      repeating-radial-gradient(circle, transparent 0 10%, #b789ff55 10.2% 10.7%, transparent 11% 12%),
      conic-gradient(from 15deg,transparent 64%,#874dff26 87%,#fb547866 99%,transparent);
    opacity: .58; animation: swarm-giro 7.6s linear infinite;
  }
  @keyframes swarm-giro { to { transform: rotate(1turn); } }
  :root[data-enxame] .brand-mark { animation: swarm-marca 4.6s ease-in-out infinite; }
  @keyframes swarm-marca {
    0%, 70%, 100% { rotate: 0deg; scale: 1; }
    80% { rotate: -13deg; scale: 1.14; }
    90% { rotate: 8deg; scale: 1.06; }
  }
  @supports (background-clip: text) {
    :root[data-enxame] :is(.home-copy h2,#revista-title,#sports-title) > span {
      background-image: linear-gradient(105deg,#9271ff 12%,#ff607f 34%,#ffba73 44%,#ff607f 56%,#9271ff 84%);
      background-size: 230% 100%; background-clip: text; color: transparent;
      animation: swarm-titulo 5s ease-in-out infinite alternate;
    }
    :root[data-enxame][data-theme=light] :is(.home-copy h2,#revista-title,#sports-title) > span {
      background-image: linear-gradient(105deg,#5431b1 12%,#af2145 44%,#5431b1 84%);
    }
    @keyframes swarm-titulo { to { background-position: 100% 50%; } }
  }
  :root[data-enxame] :is(.action-row .button,.carreira-button,.sports-button-primary,.portal-archive--accent,.study-link) {
    position: relative; overflow: hidden;
  }
  :root[data-enxame] :is(.action-row .button,.carreira-button,.sports-button-primary,.portal-archive--accent,.study-link)::after {
    content: ""; position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(110deg, transparent 25%, #ffffff55 49%, transparent 70%);
    animation: swarm-brilho 4.8s ease-out infinite;
  }
  @keyframes swarm-brilho {
    0%, 20% { transform: translateX(-100%); } 52%,100% { transform: translateX(100%); }
  }
  @media (hover: hover) {
    :root[data-enxame] :is(${CARTOES},header nav a) { transition: translate .24s ease, box-shadow .24s ease; }
    :root[data-enxame] :is(${CARTOES},header nav a):hover {
      translate: 0 -4px; box-shadow: 0 9px 28px #a72b6b26, 0 0 0 1px #ff6b8866;
    }
  }
}
`;
  document.head.appendChild(style);
}

function criarBotao(ligado) {
  if (document.getElementById(ID_BOTAO)) return null;
  const botao = document.createElement("button");
  botao.id = ID_BOTAO;
  botao.type = "button";
  botao.setAttribute("data-no-auto-emoji", "");
  botao.setAttribute("aria-pressed", ligado ? "true" : "false");
  botao.textContent = ligado ? "Enxame ligado" : "Enxame desligado";
  botao.addEventListener("click", () => {
    const agoraLigado = botao.getAttribute("aria-pressed") !== "true";
    botao.setAttribute("aria-pressed", agoraLigado ? "true" : "false");
    botao.textContent = agoraLigado ? "Enxame ligado" : "Enxame desligado";
    salvarPreferencia(agoraLigado);
    atualizarMovimento();
  });
  document.body.appendChild(botao);
  return botao;
}

function alvosVisiveis() {
  const pontos = [];
  for (const el of document.querySelectorAll("main :is(a[href],button,h1,h2,h3,article)")) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > window.innerHeight) continue;
    for (const x of [r.left, r.right - 8]) {
      pontos.push({ x, y: r.top }, { x, y: r.bottom - 4 });
    }
    if (pontos.length >= 120) break;
  }
  const cabecalho = document.querySelector("body > header")?.getBoundingClientRect();
  const topo = Math.max(38, Math.min(window.innerHeight * .24, cabecalho?.bottom || 0));
  return distribuirAlvos(window.innerWidth, window.innerHeight, pontos, topo);
}

function criarCursor(indice) {
  const el = document.createElement("div");
  el.className = "swarm-cursor";
  el.style.setProperty("--swarm-cor", escolherCor(indice));
  el.innerHTML = `<svg viewBox="0 0 28 32" width="26" height="30" aria-hidden="true"><path d="M2 2 25 16.5 15 18.5 21 27 16 30 10 21 4 28Z" fill="${escolherCor(indice)}" stroke="white" stroke-width="2" stroke-linejoin="round"/></svg><span class="swarm-emoji">${AGENTES[indice]}</span>`;
  return el;
}

function criarCamada(id) {
  const camada = document.createElement("div");
  camada.id = id;
  camada.setAttribute("aria-hidden", "true");
  document.body.appendChild(camada);
  return camada;
}

function pulsar(camada, ponto, cor) {
  const anel = document.createElement("div");
  anel.className = "swarm-anel";
  anel.style.left = `${ponto.x}px`;
  anel.style.top = `${ponto.y}px`;
  anel.style.color = cor;
  camada.appendChild(anel);
  anel.addEventListener("animationend", () => anel.remove(), { once: true });
}

function criarRastro(camada, cor) {
  return Array.from({ length: RASTRO }, (_, i) => {
    const ponto = document.createElement("div");
    ponto.className = "swarm-rastro";
    ponto.style.color = cor;
    ponto.style.transform = "scale(0)";
    ponto.style.opacity = .86 - i * .13;
    camada.appendChild(ponto);
    return ponto;
  });
}

function moverCursor(cursor, t) {
  const { el, linha, rastro } = cursor;
  const pos = posicaoNaLinhaDoTempo(linha, t);
  el.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
  if (!el.classList.contains("swarm-visivel")) el.classList.add("swarm-visivel");
  // O rastro acompanha a mesma curva a intervalos de tempo, sem depender do FPS.
  rastro.forEach((ponto, i) => {
    const anterior = posicaoNaLinhaDoTempo(linha, t - (i + 1) * 32);
    const escala = Math.min(1, Math.hypot(pos.x - anterior.x, pos.y - anterior.y) / 12);
    ponto.style.transform = `translate3d(${anterior.x}px,${anterior.y}px,0) scale(${escala * (1 - i / RASTRO)})`;
  });
  const pausa = linha.segmentos.some(s => s.clique && t >= s.inicio && t < s.fim);
  if (pausa && !cursor.pausado) pulsar(el.parentNode, pos, cursor.cor);
  el.classList.toggle("swarm-clicando", pausa);
  cursor.pausado = pausa;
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
  if (document.querySelector("dialog[open],#brava-tv-flutuante:not([hidden]),:is(input,textarea,[contenteditable=true]):focus")) return;
  emExecucao = true;
  ultimoBurst = agora;
  const alvos = alvosVisiveis();
  const overlay = criarCamada(ID_OVERLAY);
  const cursores = alvos.map((pontos, i) => {
    const el = criarCursor(i);
    overlay.appendChild(el);
    const rota = gerarRota(window.innerWidth, window.innerHeight, pontos, Math.random, i);
    return { el, linha: montarLinhaDoTempo(rota), atraso: i * ESCALONAMENTO_MS, cor: escolherCor(i) };
  });
  for (const cursor of cursores) cursor.rastro = criarRastro(overlay, cursor.cor);
  const inicio = performance.now();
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
    const decorrido = tempo - inicio;
    if (document.hidden || decorrido >= DURACAO_MAXIMA_BURST_MS) return finalizar();
    let ativos = 0;
    for (const cursor of cursores) {
      const t = decorrido - cursor.atraso;
      if (t > cursor.linha.duracao) continue;
      ativos++;
      if (t >= 0) moverCursor(cursor, t);
    }
    if (ativos) frame = requestAnimationFrame(quadro);
    else finalizar();
  }
  frame = requestAnimationFrame(quadro);
  limite = setTimeout(finalizar, DURACAO_MAXIMA_BURST_MS);
}

// A chegada de cartões também funciona nos feeds inseridos após a hidratação.
// Nada fica oculto à espera do JavaScript e não há listener de rolagem.
function observarEntradas() {
  const principal = document.querySelector("body main");
  if (!principal || !window.IntersectionObserver || !principal.animate) return () => {};
  const vistos = new WeakSet();
  const animacoes = new Set();
  const entradas = new IntersectionObserver(itens => {
    let ordem = 0;
    for (const { target, isIntersecting } of itens) {
      if (!isIntersecting) continue;
      entradas.unobserve(target);
      if (target.matches(":focus-within") || !target.isConnected || !enxameLigado() || document.hidden) continue;
      // Títulos e parágrafos crescem dentro da própria caixa. Só os cartões
      // sobem, para que nenhuma linha atravesse o texto da linha seguinte.
      const partida = target.matches(CARTOES)
        ? { translate: "0 22px", scale: ".96", opacity: .45 }
        : { translate: "0 0", scale: ".9", opacity: .55 };
      const efeito = target.animate([partida, { translate: "0 0", scale: "1", opacity: 1 }], {
        duration: 660, delay: Math.min(5, ordem++) * 85,
        easing: "cubic-bezier(.18,.85,.23,1)", fill: "backwards",
      });
      animacoes.add(efeito);
      efeito.oncancel = efeito.onfinish = () => animacoes.delete(efeito);
    }
    // Em uma seção nova, repete o voo só depois de um intervalo de leitura.
    if (ordem && ultimoBurst && Date.now() - ultimoBurst >= 8500) dispararBurst();
  }, { rootMargin: "0px 0px -4% 0px" });
  function acompanhar(el) {
    if (vistos.has(el)) return;
    vistos.add(el);
    entradas.observe(el);
  }
  function observar(no) {
    if (no.nodeType !== 1) return;
    if (no.matches(ENTRADAS)) acompanhar(no);
    no.querySelectorAll(ENTRADAS).forEach(acompanhar);
  }
  observar(principal);
  const mudancas = new MutationObserver(registros => {
    for (const registro of registros) registro.addedNodes.forEach(observar);
  });
  mudancas.observe(principal, { childList: true, subtree: true });
  return () => {
    mudancas.disconnect();
    entradas.disconnect();
    for (const animacao of animacoes) animacao.cancel();
    animacoes.clear();
  };
}

let ambiente;
let pararEntradas;
let agendamento;
function agendar(atraso) {
  clearTimeout(agendamento);
  if (enxameLigado() && !document.hidden) agendamento = setTimeout(dispararBurst, atraso);
}

function atualizarMovimento() {
  if (!enxameLigado() || document.hidden) {
    clearTimeout(agendamento);
    cancelarBurst?.();
    pararEntradas?.();
    ambiente?.remove();
    ambiente = null;
    document.documentElement.removeAttribute("data-enxame");
    return;
  }
  if (ambiente) return;
  ambiente = criarCamada("swarm-ambiente");
  document.documentElement.setAttribute("data-enxame", "");
  pararEntradas = observarEntradas();
  ultimoBurst = 0;
  agendar(160);
}

// Monta a animação uma única vez por página. A trava no window é compartilhada
// pelos dois pontos de entrada (bundle React e brava-motion.js).
export function initSwarmCursores() {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  if (window.__swarmCursores) return false;
  injetarEstilos();
  if (movimentoReduzido()) return false;
  window.__swarmCursores = true;
  criarBotao(!desligadoPeloVisitante());
  atualizarMovimento();
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", atualizarMovimento);
  document.addEventListener("visibilitychange", atualizarMovimento);
  window.addEventListener("hashchange", () => agendar(300));
  window.addEventListener("popstate", () => agendar(300));
  window.addEventListener("pageshow", (evento) => { if (evento.persisted) agendar(300); });
  document.addEventListener("pointerdown", (evento) => {
    if (!ambiente || !evento.isPrimary || evento.button !== 0) return;
    const alvo = evento.target.closest?.("a[href],button,summary,[role=tab]");
    if (!alvo || alvo.id === ID_BOTAO || alvo.closest("#radio-brava,dialog,:disabled")) return;
    pulsar(ambiente, { x: evento.clientX, y: evento.clientY }, PALETA[1]);
  }, { passive: true, capture: true });
  document.addEventListener("click", (evento) => {
    const link = evento.target?.closest?.("a[href]");
    if (link && link.getAttribute("href")?.startsWith("#")) agendar(400);
  });
  return true;
}
