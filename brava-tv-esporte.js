import { embedUrl, isConfirmedTvLive, isTvCandidate, isValidVideoId, loadTransmissions } from "./bravatv-esportes.js?v=aovivo1";

const launcher = document.querySelector("#brava-tv-open");
const panel = document.querySelector("#brava-tv");
if (launcher && panel && typeof panel.show === "function") void setup();

function setup() {
  const dock = launcher.closest("#radio-brava");
  const radio = dock?.querySelector("audio");
  const close = panel.querySelector("[data-tv-close]");
  const mini = panel.querySelector("[data-tv-mini]");
  const floating = panel.querySelector("[data-tv-float]");
  const floatingAPI = window.documentPictureInPicture;
  const status = panel.querySelector("[data-tv-status]");
  // A janela flutuante do vídeo vive DENTRO da barra: é filha do dock e
  // abre acima dele. O vídeo toca nela; o rádio continua na barra.
  let flutuanteOpen = false;
  let floatingWindow;

  // Janela flutuante do vídeo, filha da barra (#radio-brava): título,
  // minimizar (vira barrinha), tela cheia, janela externa e fechar.
  function buildFlutuante() {
    const element = document.createElement("div");
    element.id = "brava-tv-flutuante";
    element.className = "brava-tv-flutuante";
    element.hidden = true;
    element.setAttribute("role", "dialog");
    element.setAttribute("aria-label", "Player de vídeo Brava TV");
    const head = document.createElement("div");
    head.className = "brava-tv-flutuante-head";
    const title = document.createElement("p");
    title.dataset.flutuanteTitle = "";
    title.setAttribute("role", "status");
    title.textContent = "Brava TV";
    const actions = document.createElement("div");
    actions.className = "brava-tv-flutuante-actions";
    const external = document.createElement("button");
    external.type = "button";
    external.dataset.flutuanteExternal = "";
    external.setAttribute("aria-label", "Janela fora do site");
    external.title = "Janela fora do site";
    external.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="15" rx="2"/><rect x="11" y="11" width="8" height="6" rx="1"/></svg>';
    external.disabled = true;
    const miniButton = document.createElement("button");
    miniButton.type = "button";
    miniButton.dataset.flutuanteMini = "";
    miniButton.setAttribute("aria-label", "Minimizar player");
    miniButton.textContent = "−";
    const fullButton = document.createElement("button");
    fullButton.type = "button";
    fullButton.dataset.flutuanteFull = "";
    fullButton.setAttribute("aria-label", "Tela cheia");
    fullButton.textContent = "⛶";
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.dataset.flutuanteClose = "";
    closeButton.setAttribute("aria-label", "Fechar player");
    closeButton.textContent = "×";
    actions.append(external, miniButton, fullButton, closeButton);
    head.append(title, actions);
    const body = document.createElement("div");
    body.className = "brava-tv-flutuante-body";
    body.dataset.flutuanteBody = "";
    const statusLine = document.createElement("p");
    statusLine.className = "brava-tv-flutuante-status";
    statusLine.dataset.flutuanteStatus = "";
    statusLine.setAttribute("role", "status");
    element.append(head, body, statusLine);
    return { element, title, external, miniButton, fullButton, closeButton, body, statusLine };
  }

  const flutuante = buildFlutuante();
  dock?.append(flutuante.element);

  function setFlutuanteMini(compact) {
    flutuante.element.toggleAttribute("data-mini", compact);
    flutuante.body.inert = compact;
    flutuante.miniButton.textContent = compact ? "↗" : "−";
    flutuante.miniButton.setAttribute("aria-label", compact ? "Restaurar player" : "Minimizar player");
  }

  function setFlutuanteFull(full) {
    flutuante.fullButton.setAttribute("data-full", String(full));
    flutuante.fullButton.setAttribute("aria-label", full ? "Sair da tela cheia" : "Tela cheia");
  }

  async function toggleFlutuanteFull() {
    if (document.fullscreenElement === flutuante.element) {
      try { await document.exitFullscreen(); } catch { /* Já saiu. */ }
      return;
    }
    try {
      if (flutuante.element.hasAttribute("data-mini")) setFlutuanteMini(false);
      await flutuante.element.requestFullscreen();
    } catch {
      report("A tela cheia não está disponível neste navegador.");
    }
  }

  function openFlutuanteVideo(name, detail, keepMini = false) {
    flutuante.element.hidden = false;
    flutuanteOpen = true;
    setFlutuanteMini(keepMini);
    flutuante.title.textContent = detail ? `${name} · ${detail}` : name;
    flutuante.external.disabled = false;
    flutuante.body.replaceChildren();
  }

  function showFlutuanteMessage(message) {
    flutuante.body.replaceChildren();
    const text = document.createElement("p");
    text.className = "brava-tv-flutuante-msg";
    text.textContent = message;
    flutuante.body.append(text);
  }

  // Fechar espera a saída da tela cheia: enquanto a janela está em
  // fullscreen, o CSS de :fullscreen (display: grid, com especificidade
  // de ID) vence o [hidden] e a janela continuaria visível.
  async function closeFlutuante() {
    if (document.fullscreenElement === flutuante.element) {
      try { await document.exitFullscreen(); } catch { /* Já saiu da tela cheia. */ }
    }
    stopVideo();
    dismissFloating();
    lastOrder = [];
    flutuante.element.hidden = true;
    flutuanteOpen = false;
    setFlutuanteMini(false);
    setFlutuanteFull(false);
    flutuante.external.disabled = true;
    flutuante.title.textContent = "Brava TV";
    flutuante.statusLine.textContent = "";
  }

  flutuante.miniButton.addEventListener("click", () => setFlutuanteMini(!flutuante.element.hasAttribute("data-mini")));
  flutuante.fullButton.addEventListener("click", () => void toggleFlutuanteFull());
  flutuante.external.addEventListener("click", () => void openFloating());
  flutuante.closeButton.addEventListener("click", () => void closeFlutuante());
  document.addEventListener("fullscreenchange", () => {
    setFlutuanteFull(document.fullscreenElement === flutuante.element);
  });

  const list = panel.querySelector('[data-tv-group-list="transmissoes"]');
  let sources = [];
  let catalogRequest = 0;
  const loadingLimit = 14000;
  const pendingAPI = new WeakMap();
  let lastOrder = [];
  let opening = false;
  let player;
  let dockVolume;


  function applyVolume(target = player) {
    if (dockVolume === undefined) return;
    // O player oficial pode receber o volume só depois de onReady.
    try { target?.setVolume?.(dockVolume); } catch { /* Player ainda iniciando. */ }
  }

  panel.addEventListener("brava-volume-change", ({ detail }) => {
    if (!Number.isFinite(detail) || detail < 0 || detail > 100) return;
    dockVolume = detail;
    applyVolume();
  });
  radio?.addEventListener("playing", () => {
    player?.pauseVideo?.();
  });
  let timer;
  let activeCheck;
  let clearPopoutPlayback;
  const waitMessage = "Sem transmissão oficial ao vivo agora.";
  let generation = 0;

  function report(message) {
    status.textContent = floatingWindow ? `${message} Janela externa aberta: mantenha esta aba aberta.` : message;
    // A janela externa mostra o mesmo aviso no próprio cabeçalho: com o
    // painel fechado e a flutuante oculta, é o único status visível.
    if (floatingWindow) floatingWindow.status.textContent = message;
    // Com o painel fechado, a janela flutuante é o único status visível.
    if (flutuanteOpen && !panel.open) flutuante.statusLine.textContent = message;
  }

  function videoSource(entry) {
    if (!isValidVideoId(entry?.videoId)) return null;
    return { videoId: entry.videoId, name: entry.name || "Transmissão", detail: entry.title || entry.detail || "" };
  }

  async function liveStatuses(ids) {
    if (!ids.length) return [];
    const response = await fetch(`/api/youtube-live?ids=${ids.join(",")}`, {
      headers: { accept: "application/json" }, cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error("Verificação indisponível");
    const data = await response.json();
    if (!Array.isArray(data?.videos)) throw new Error("Verificação inválida");
    return data.videos;
  }

  async function refreshSources() {
    const request = ++catalogRequest;
    report("Verificando transmissões ao vivo…");
    const [catalog, channels] = await Promise.allSettled([
      loadTransmissions((url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(6500) })),
      fetch("/api/youtube-live", { headers: { accept: "application/json" }, signal: AbortSignal.timeout(9000) })
        .then(async (response) => {
          if (!response.ok) throw new Error("Verificação indisponível");
          const data = await response.json();
          if (!Array.isArray(data?.channels)) throw new Error("Verificação inválida");
          return data.channels;
        }),
    ]);
    const agenda = catalog.status === "fulfilled"
      ? (catalog.value.groups.find((group) => group.id === "transmissoes")?.items || []).filter(isTvCandidate)
      : [];
    const listed = channels.status === "fulfilled" ? channels.value.filter(isConfirmedTvLive) : [];
    const candidates = [...new Map([...listed, ...agenda].map((item) => [item.videoId, videoSource(item)])).values()].slice(0, 50);
    let statuses;
    try { statuses = await liveStatuses(candidates.map((item) => item.videoId)); }
    catch { statuses = null; }
    if (request !== catalogRequest || !panel.open) return;
    sources = candidates.filter((item) => statuses?.some((info) => info.videoId === item.videoId && isConfirmedTvLive(info)));
    list.replaceChildren(...sources.map((source) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.tvId = source.videoId;
      button.dataset.tvName = source.name;
      button.append(document.createTextNode(source.name + " "));
      const detail = document.createElement("small");
      detail.textContent = source.detail ? "AO VIVO · " + source.detail : "AO VIVO";
      button.append(detail);
      button.addEventListener("click", () => void play([source, ...sources.filter((item) => item !== source)]));
      return button;
    }));
    report(sources.length ? "Escolha um sinal oficial ao vivo." : statuses ? waitMessage
      : "Não foi possível confirmar o sinal ao vivo agora.");
  }

  function getAPI(host) {
    if (host.YT?.Player) return Promise.resolve(host.YT);
    if (pendingAPI.has(host)) return pendingAPI.get(host);
    const promise = new Promise((resolve, reject) => {
      const script = host.document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      const prior = host.onYouTubeIframeAPIReady;
      const timeout = setTimeout(fail, loadingLimit);
      function fail() {
        clearTimeout(timeout);
        script.remove();
        if (!host.closed) host.onYouTubeIframeAPIReady = prior;
        pendingAPI.delete(host);
        reject(new Error("Player indisponível"));
      }
      host.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        host.onYouTubeIframeAPIReady = prior;
        if (typeof prior === "function") prior();
        resolve(host.YT);
      };
      script.addEventListener("error", fail, { once: true });
      host.document.head.append(script);
    });
    pendingAPI.set(host, promise);
    return promise;
  }

  function stopVideo() {
    generation += 1;
    clearTimeout(timer);
    clearInterval(activeCheck);
    clearPopoutPlayback?.();
    clearPopoutPlayback = undefined;
    try { player?.destroy(); } catch { /* Remover o iframe também encerra a reprodução. */ }
    player = undefined;
    flutuante.body.replaceChildren();
    floatingWindow?.outlet.replaceChildren();
  }

  async function play(order, switched = false) {
    const queue = [...new Map(order.map(videoSource).filter(Boolean).map((item) => [item.videoId, item])).values()];
    lastOrder = queue;
    const keepMini = switched && flutuante.element.hasAttribute("data-mini");
    stopVideo();
    const [source, ...remaining] = queue;
    if (!source) {
      lastOrder = [];
      if (floating) floating.disabled = true;
      flutuante.external.disabled = true;
      if (floatingWindow) dismissFloating();
      if (flutuanteOpen) {
        flutuante.element.hidden = false;
        showFlutuanteMessage(waitMessage);
      }
      report("Sem outro sinal oficial ao vivo agora.");
      return;
    }
    const {name, detail: kind} = source;
    if (floatingWindow) {
      flutuante.element.hidden = true;
      flutuanteOpen = true;
    } else {
      openFlutuanteVideo(name, kind, keepMini);
      if (panel.open) panel.close();
    }
    const turn = generation;
    if (floating) floating.disabled = true;
    flutuante.external.disabled = true;
    report(switched ? `Sinal anterior indisponível. Tentando ${name}…` : `Conferindo se ${name} está ao vivo…`);
    const active = () => generation === turn && (panel.open || flutuanteOpen || floatingWindow);
    const advance = () => { if (active()) void play(remaining, true); };
    try {
      const info = (await liveStatuses([source.videoId])).find((item) => item.videoId === source.videoId);
      if (!active()) return;
      if (!isConfirmedTvLive(info)) { advance(); return; }
    } catch { advance(); return; }
    if (floating) floating.disabled = opening;
    flutuante.external.disabled = false;
    const activeHost = floatingWindow?.host || window;
    const activeOutlet = floatingWindow?.outlet || flutuante.body;
    const frame = activeHost.document.createElement("iframe");
    frame.title = `${name}: ${kind}`;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    const popout = floatingWindow;
    frame.src = embedUrl(source.videoId, { autoplay: !popout });
    if (popout) {
      activeOutlet.append(frame);
      report(`${name} · Carregando o sinal…`);
    }
    let api;
    try { api = await getAPI(activeHost); } catch {
      advance();
      return;
    }
    if (generation !== turn || (!panel.open && !flutuanteOpen && !floatingWindow)) return;
    if (!popout) activeOutlet.append(frame);
    timer = setTimeout(advance, loadingLimit);
    let checking = false;
    activeCheck = setInterval(async () => {
      if (!active() || checking) return;
      checking = true;
      try {
        const info = (await liveStatuses([source.videoId])).find((item) => item.videoId === source.videoId);
        if (!isConfirmedTvLive(info)) advance();
      } catch { advance(); }
      finally { checking = false; }
    }, 60000);
    let popoutStarted = false;
    let retriedMuted = false;
    function startVisiblePopout(target) {
      if (!popout || !active() || popoutStarted || !target?.playVideo) return;
      const doc = activeHost.document;
      function maybeStart(entries) {
        const entry = entries.at(-1);
        const size = entry?.boundingClientRect;
        if (!active() || popoutStarted || !size || size.width < 200 || size.height < 200
          || entry.intersectionRatio <= 0.5 || doc.visibilityState === "hidden") return;
        popoutStarted = true;
        disconnect();
        timer = setTimeout(advance, loadingLimit);
        target.playVideo();
      }
      // O YouTube só permite autoplay quando mais da metade do player está à vista.
      const observer = new activeHost.IntersectionObserver(maybeStart, { threshold: [0, 0.51, 1] });
      const watch = () => { observer.unobserve(frame); observer.observe(frame); };
      function disconnect() {
        observer.disconnect();
        doc.removeEventListener("visibilitychange", watch);
        activeHost.removeEventListener("resize", watch);
      }
      clearPopoutPlayback = () => {
        disconnect();
        popout.sound.onclick = null;
        popout.sound.hidden = true;
      };
      observer.observe(frame);
      doc.addEventListener("visibilitychange", watch);
      activeHost.addEventListener("resize", watch);
    }
    try {
      player = new api.Player(frame, {
        events: {
          onReady(event) {
            if (generation !== turn) return;
            applyVolume(event?.target);
            clearTimeout(timer);
            if (popout) startVisiblePopout(event?.target);
            else timer = setTimeout(advance, loadingLimit);
            report(popout ? `${name} · Iniciando…` : switched ? `Sinal alternativo: ${name} · ${kind}. Se não iniciar, toque em Play.` : `${name} · ${kind}. Se não iniciar, toque em Play.`);
          },
          onError(event) {
            if (!active()) return;
            if (event.data === 153 && floatingWindow?.host === activeHost) {
              returnFromFloating(floatingWindow);
              return;
            }
            advance();
          },
          onAutoplayBlocked(event) {
            if (generation !== turn) return;
            clearTimeout(timer);
            const target = event?.target;
            if (popout && popoutStarted && !retriedMuted && target?.mute && target?.playVideo) {
              retriedMuted = true;
              target.mute();
              timer = setTimeout(advance, loadingLimit);
              target.playVideo();
              return;
            }
            report(popout ? `${name} · Toque em ▶ para assistir.` : `${name} · ${kind}. Toque em Play para ouvir ou assistir.`);
          },
          onStateChange(event) {
            if (generation !== turn) return;
            clearTimeout(timer);
            if (event.data === api.PlayerState.BUFFERING) timer = setTimeout(advance, loadingLimit);
            if (event.data === api.PlayerState.PLAYING) {
              radio?.pause();
              const prefix = popout ? `${name} · Ao vivo` : `${switched ? "Sinal alternativo: " : ""}${name} · ${kind}.`;
              if (popout && retriedMuted && event.target?.isMuted?.()) {
                popout.sound.hidden = false;
                popout.sound.onclick = () => {
                  if (!active()) return;
                  event.target.unMute();
                  popout.sound.hidden = true;
                  report(prefix);
                };
                report(`${prefix} Tocando sem som.`);
              } else report(prefix);
            }
            if (event.data === api.PlayerState.ENDED) advance();
          },
        },
      });
    } catch { advance(); }
  }

  function dismissFloating() {
    const view = floatingWindow;
    floatingWindow = undefined;
    if (view && !view.host.closed) view.host.close();
  }

  function returnFromFloating(view) {
    if (floatingWindow !== view) return;
    dismissFloating();
    // O vídeo volta para a janela flutuante da barra (o painel pode estar fechado).
    if (lastOrder[0]) void play(lastOrder);
  }

  async function openFloating() {
    if (!floatingAPI || opening || !lastOrder[0]?.videoId) return;
    if (floatingWindow && !floatingWindow.host.closed) {
      floatingWindow.host.focus();
      return;
    }
    const previous = generation;
    opening = true;
    floating.disabled = true;
    let host;
    try {
      host = await floatingAPI.requestWindow({ width: 380, height: 292 });
      // A janela externa pode abrir do painel ou da flutuante da barra;
      // só desiste se nenhuma superfície de vídeo estiver aberta.
      if (generation !== previous || (!panel.open && !flutuanteOpen)) {
        host.close();
        return;
      }
      const doc = host.document;
      // Cria o documento da janela a partir deste mesmo Radar. Assim o
      // navegador envia a origem real ao iframe oficial, sem forjar cabeçalhos.
      doc.open();
      doc.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Brava TV</title></head><body></body></html>');
      doc.close();
      const style = doc.createElement("style");
      style.textContent = 'html,body{height:100%;margin:0}body{background:#101829;color:#fff;font:13px/1.3 system-ui;display:grid;grid-template-rows:auto minmax(0,1fr)}header{display:flex;align-items:center;justify-content:space-between;gap:5px;padding:4px 6px}p{margin:0;min-width:0;overflow-wrap:anywhere}header>div{display:grid;gap:2px;flex:none}button{flex:none;color:#fff;background:#273957;border:1px solid #7f90b6;border-radius:6px;min-height:30px;padding:2px 5px;font:600 12px system-ui;cursor:pointer}iframe{border:0;width:100%;height:100%;display:block}@media(pointer:coarse){button{min-height:44px}}';
      doc.head.append(style);
      const header = doc.createElement("header");
      const caption = doc.createElement("p");
      caption.setAttribute("role", "status");
      const back = doc.createElement("button");
      back.type = "button";
      back.textContent = "↩";
      back.title = back.ariaLabel = "Voltar ao Radar";
      const controls = doc.createElement("div");
      const sound = doc.createElement("button");
      sound.type = "button";
      sound.hidden = true;
      sound.textContent = "🔊";
      sound.title = sound.ariaLabel = "Ativar som";
      controls.append(back, sound);
      const screen = doc.createElement("main");
      screen.setAttribute("aria-label", "Brava TV na janela flutuante");
      header.append(caption, controls);
      doc.body.append(header, screen);
      const view = { host, status: caption, outlet: screen, sound };
      floatingWindow = view;
      host.addEventListener("pagehide", () => returnFromFloating(view), { once: true });
      back.addEventListener("click", () => returnFromFloating(view));
      void play(lastOrder);
    } catch {
      if (host && !host.closed) host.close();
      report("O navegador não abriu a janela externa. Use − para minimizar dentro do Radar.");
    } finally {
      opening = false;
      floating.disabled = !lastOrder[0]?.videoId;
    }
  }

  function setMini(compact) {
    panel.toggleAttribute("data-mini", compact);
    mini.setAttribute("aria-label", compact ? "Restaurar Brava TV" : "Minimizar Brava TV");
    mini.textContent = compact ? "↗" : "−";
  }

  // O listener fica disponível antes de qualquer consulta de catálogo.
  window.addEventListener("brava-tv:play", (event) => {
    const detail = event?.detail || {};
    if (detail.liveOnly !== true || !isValidVideoId(detail.videoId)) return;
    const alternatives = Array.isArray(detail.fallbacks) ? detail.fallbacks.filter((item) => item.liveOnly === true) : [];
    void play([detail, ...alternatives]);
  });

  if (floating && floatingAPI && typeof floatingAPI.requestWindow === "function") {
    floating.hidden = false;
    floating.addEventListener("click", () => void openFloating());
  }
  launcher.hidden = false;
  launcher.addEventListener("click", () => {
    if (dock?.querySelector(".radio-options:not([hidden])")) dock.querySelector("[data-radio-close]")?.click();
    if (panel.open) {
      setMini(false);
      close.focus();
      return;
    }
    panel.show();
    close.focus();
    launcher.setAttribute("aria-expanded", "true");
    list.replaceChildren();
    void refreshSources();
  });
  // Com o painel aberto, aguarda a entrada de novas transmissões sem autoplay.
  setInterval(() => { if (panel.open && !panel.hasAttribute("data-mini")) void refreshSources(); }, 60000);
  mini.addEventListener("click", () => setMini(!panel.hasAttribute("data-mini")));
  close.addEventListener("click", () => panel.close());
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.fullscreenElement) panel.close();
  });
  panel.addEventListener("close", () => {
    catalogRequest += 1;
    // Fechar o painel NÃO para o vídeo da janela flutuante: o visitante
    // continua navegando com o vídeo visível.
    if (floatingWindow) {
      dismissFloating();
      flutuanteOpen = false;
      flutuante.element.hidden = true;
    }
    if (!flutuanteOpen) {
      lastOrder = [];
      if (floating) floating.disabled = true;
    }
    launcher.setAttribute("aria-expanded", "false");
    setMini(false);
    launcher.focus({ preventScroll: true });
  });

}
