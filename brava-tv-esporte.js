import { embedUrl, isValidVideoId, loadTransmissions } from "./bravatv-esportes.js?v=1";

const launcher = document.querySelector("#brava-tv-open");
const panel = document.querySelector("#brava-tv");
if (launcher && panel && typeof panel.show === "function") void setup();

async function setup() {
  const dock = launcher.closest("#radio-brava");
  const radio = dock?.querySelector("audio");
  const close = panel.querySelector("[data-tv-close]");
  const mini = panel.querySelector("[data-tv-mini]");
  const floating = panel.querySelector("[data-tv-float]");
  const floatingAPI = window.documentPictureInPicture;
  const outlet = panel.querySelector("[data-tv-outlet]");
  const status = panel.querySelector("[data-tv-status]");
  // A janela flutuante do vídeo vive DENTRO da barra: é filha do dock e
  // abre acima dele. O vídeo toca nela; o rádio continua na barra.
  // Declaradas aqui, antes de renderTransmissions(), porque renderTransmissions
  // pode chamar report(), que lê as duas.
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

  await renderTransmissions();
  const sources = Array.from(panel.querySelectorAll("[data-tv-id], [data-tv-audio]"));
  const loadingLimit = 14000;
  const pendingAPI = new WeakMap();
  const embeddableCache = new Map();
  let lastOrder = [];
  let opening = false;
  let player;
  let nativeAudio;
  let dockVolume;


  function applyVolume(target = player) {
    if (dockVolume === undefined) return;
    if (nativeAudio) nativeAudio.volume = dockVolume / 100;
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
    nativeAudio?.pause();
  });
  let timer;
  let generation = 0;

  function report(message) {
    status.textContent = floatingWindow ? `${message} Janela externa aberta: mantenha esta aba aberta.` : message;
    // A janela externa mostra o mesmo aviso no próprio cabeçalho: com o
    // painel fechado e a flutuante oculta, é o único status visível.
    if (floatingWindow) floatingWindow.status.textContent = `${message} Janela externa aberta: mantenha esta aba aberta.`;
    // Com o painel fechado, a janela flutuante é o único status visível.
    if (flutuanteOpen && !panel.open) flutuante.statusLine.textContent = message;
  }

  // Os botões do painel vêm de bravatv-esportes.json, a mesma fonte da hero
  // da BravaTV. A marcação gerada é igual à que existia no HTML: mesmos
  // atributos data-tv-*, mesma ordem e mesmos textos.
  function renderButton(item, groupId) {
    const button = document.createElement("button");
    button.type = "button";
    if (item.type === "video") button.dataset.tvId = item.videoId;
    else button.dataset.tvAudio = item.streamUrl;
    if (groupId === "radios-go" || groupId === "radios-br") button.dataset.tvGroup = groupId;
    if (item.liveOnly === true) button.dataset.tvLiveEvent = "true";
    button.dataset.tvName = item.name;
    button.dataset.tvKind = item.kind || item.detail || "";
    button.setAttribute("aria-pressed", "false");
    button.append(document.createTextNode(`${item.name} `));
    const detail = document.createElement("small");
    detail.textContent = item.detail || "";
    button.append(detail);
    return button;
  }

  async function renderTransmissions() {
    let data;
    try {
      data = await loadTransmissions((url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(6500) }));
    } catch {
      report("Não foi possível carregar o catálogo agora. Recarregue a página para tentar de novo.");
      return;
    }
    const lists = new Map(
      Array.from(panel.querySelectorAll("[data-tv-group-list]"))
        .map((list) => [list.dataset.tvGroupList, list]),
    );
    for (const group of data.groups) {
      const list = lists.get(group.id);
      if (!list) continue;
      for (const item of group.items) list.append(renderButton(item, group.id));
    }
  }

  // Uma fonte pode ser um botão do painel ou um pedido direto (hero e
  // cartões da BravaTV passam { type, videoId, name, detail, embeddable }).
  // A normalização mantém a cadeia de fallback igual para os dois casos.
  function normalizeSource(source) {
    if (!source || typeof source !== "object") return null;
    if (source instanceof Element) {
      if (source.dataset.tvAudio) {
        return { type: "audio", streamUrl: source.dataset.tvAudio, name: source.dataset.tvName, detail: source.dataset.tvKind, button: source };
      }
      if (source.dataset.tvId) {
        return { type: "video", videoId: source.dataset.tvId, name: source.dataset.tvName, detail: source.dataset.tvKind, button: source };
      }
      return null;
    }
    if (source.type === "audio" && typeof source.streamUrl === "string") {
      return { type: "audio", streamUrl: source.streamUrl, name: source.name || "Rádio", detail: source.detail || "", button: null };
    }
    if (source.type === "video" && isValidVideoId(source.videoId)) {
      return { type: "video", videoId: source.videoId, name: source.name || "Transmissão", detail: source.detail || "", embeddable: source.embeddable, liveOnly: source.liveOnly === true, button: null };
    }
    return null;
  }

  // Incorporação (status.embeddable): 1 unidade de cota por vídeo, com
  // cache na sessão. Sem resposta, assume incorporável e deixa o player
  // tentar — nunca travar a reprodução por causa desta checagem.
  async function checkEmbeddable(videoId) {
    if (embeddableCache.has(videoId)) return embeddableCache.get(videoId);
    let embeddable = true;
    try {
      const response = await fetch(`/api/youtube-live?ids=${encodeURIComponent(videoId)}`, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });
      const payload = await response.json();
      if (response.ok && Array.isArray(payload?.videos)) {
        const found = payload.videos.find((video) => video.videoId === videoId);
        if (found) embeddable = found.embeddable !== false;
      }
    } catch {
      embeddable = true;
    }
    embeddableCache.set(videoId, embeddable);
    return embeddable;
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
    try { player?.destroy(); } catch { /* Remover o iframe também encerra a reprodução. */ }
    player = undefined;
    flutuante.body.replaceChildren();
    floatingWindow?.outlet.replaceChildren();
  }

  function stopAudio() {
    if (nativeAudio) {
      nativeAudio.pause();
      nativeAudio.removeAttribute("src");
      nativeAudio.load();
      nativeAudio = undefined;
    }
    outlet.replaceChildren();
  }

  function stop() {
    stopVideo();
    stopAudio();
  }

  async function play(order, switched = false, startAt = 0) {
    const queue = (Array.isArray(order) ? order : []).map(normalizeSource).filter(Boolean);
    lastOrder = queue;
    const keepMini = switched && flutuante.element.hasAttribute("data-mini");
    stop();
    const [source, ...remaining] = queue;
    const isVideo = source?.type === "video";
    if (isVideo && floatingWindow) {
      // O vídeo vai para a janela externa (PiP); a flutuante da página fica oculta.
      flutuante.element.hidden = true;
      flutuanteOpen = true;
    } else if (isVideo) {
      // O vídeo mora na janela flutuante da barra: abre a janela e fecha o
      // painel para o visitante navegar com o vídeo visível.
      openFlutuanteVideo(source.name, source.detail, keepMini);
      if (panel.open) panel.close();
    } else {
      flutuante.element.hidden = true;
      flutuanteOpen = false;
    }
    // O fechamento do painel acima pode mexer na geração; o turno é lido depois.
    const turn = generation;
    if (floating) floating.disabled = !isVideo || opening;
    for (const button of sources) button.setAttribute("aria-pressed", String(button === source?.button));
    if (!source) {
      report("Nenhum sinal abriu desta vez. Escolha um canal para tentar novamente.");
      if (flutuanteOpen) showFlutuanteMessage("Nenhum sinal abriu desta vez. Escolha outro canal.");
      return;
    }
    const name = source.name;
    const kind = source.detail;
    report(switched ? `Sinal anterior indisponível. Tentando ${name}: ${kind}.` : `Carregando ${name}: ${kind}…`);
    const advance = () => {
      if (generation !== turn || (!panel.open && !flutuanteOpen && !floatingWindow)) return;
      if (!remaining.length && isVideo) {
        stopVideo();
        lastOrder = [];
        flutuante.external.disabled = true;
        const message = source.liveOnly
          ? "Sem outro sinal oficial ao vivo agora. Confira a agenda ou escolha uma rádio."
          : "Nenhum sinal abriu desta vez. Escolha outro canal para tentar novamente.";
        showFlutuanteMessage(message);
        report(message);
        return;
      }
      void play(remaining, true);
    };
    if (source.type === "audio") {
      let stream;
      try { stream = new URL(source.streamUrl); } catch { advance(); return; }
      if (stream.protocol !== "https:" || stream.username || stream.password) { advance(); return; }
      if (floatingWindow) dismissFloating();
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.preload = "none";
      audio.setAttribute("aria-label", `Áudio: ${name}`);
      audio.addEventListener("playing", () => {
        if (generation !== turn) return;
        clearTimeout(timer);
        radio?.pause();
        report(`${switched ? "Sinal alternativo: " : ""}${name} · ${kind}.`);
      });
      audio.addEventListener("error", advance);
      const stalled = () => {
        if (generation !== turn || audio.paused) return;
        clearTimeout(timer);
        timer = setTimeout(advance, loadingLimit);
      };
      audio.addEventListener("waiting", stalled);
      audio.addEventListener("stalled", stalled);
      audio.addEventListener("pause", () => { if (generation === turn) clearTimeout(timer); });
      nativeAudio = audio;
      applyVolume();
      audio.src = stream.href;
      outlet.append(audio);
      timer = setTimeout(advance, loadingLimit);
      try { await audio.play(); } catch (error) {
        if (generation !== turn) return;
        if (error?.name === "NotAllowedError") {
          clearTimeout(timer);
          report(`${name}: toque em Play para iniciar o áudio.`);
        } else advance();
      }
      return;
    }
    if (!isValidVideoId(source.videoId)) { advance(); return; }
    if (source.embeddable === undefined) {
      source.embeddable = await checkEmbeddable(source.videoId);
      if (generation !== turn) return;
    }
    if (source.embeddable === false) {
      if (source.liveOnly && remaining.length) { advance(); return; }
      showFlutuanteMessage("Este vídeo não permite incorporação.");
      report(`${name}: este vídeo não permite incorporação.`);
      return;
    }
    const activeHost = floatingWindow?.host || window;
    const activeOutlet = floatingWindow?.outlet || flutuante.body;
    const frame = activeHost.document.createElement("iframe");
    frame.title = `${name}: ${kind}`;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = embedUrl(source.videoId, { startAt });
    const popout = floatingWindow;
    if (popout) {
      popout.resume = startAt;
      activeOutlet.append(frame);
      report(`${name} · ${kind}. Use o controle oficial se não iniciar sozinho.`);
    }
    let api;
    try { api = await getAPI(activeHost); } catch {
      if (generation === turn && (panel.open || flutuanteOpen) && !popout) {
        report("O player não carregou. Confira a conexão e toque em um canal para tentar de novo.");
        source.button?.setAttribute("aria-pressed", "false");
        if (source.liveOnly && remaining.length) advance();
      }
      return;
    }
    if (generation !== turn || (!panel.open && !flutuanteOpen && !floatingWindow)) return;
    if (!popout) activeOutlet.append(frame);
    timer = setTimeout(advance, loadingLimit);
    try {
      player = new api.Player(frame, {
        events: {
          onReady(event) {
            if (generation !== turn) return;
            applyVolume(event?.target);
            clearTimeout(timer);
            timer = setTimeout(advance, loadingLimit);
            report(switched ? `Sinal alternativo: ${name} · ${kind}. Se não iniciar, toque em Play.` : `${name} · ${kind}. Se não iniciar, toque em Play.`);
          },
          onError(event) {
            if (event.data === 153 && floatingWindow?.host === activeHost) {
              returnFromFloating(floatingWindow);
              return;
            }
            advance();
          },
          onAutoplayBlocked() {
            if (generation !== turn) return;
            clearTimeout(timer);
            report(`${name} · ${kind}. Toque em Play para ouvir ou assistir.`);
          },
          onStateChange(event) {
            if (generation !== turn) return;
            clearTimeout(timer);
            if (event.data === api.PlayerState.BUFFERING) timer = setTimeout(advance, loadingLimit);
            if (event.data === api.PlayerState.PLAYING) radio?.pause();
            if (event.data === api.PlayerState.PLAYING) report(`${switched ? "Sinal alternativo: " : ""}${name} · ${kind}.`);
            if (event.data === api.PlayerState.ENDED) {
              if (source.liveOnly) advance();
              else report(`${name}: reprodução encerrada. Escolha outro canal se quiser continuar.`);
            }
          },
        },
      });
    } catch { advance(); }
  }

  function resumePosition() {
    if (!lastOrder[0]?.detail?.toLowerCase().includes("reprise")) return 0;
    try { return Math.max(0, Math.floor(Number(player?.getCurrentTime?.()) || 0)); }
    catch { return 0; }
  }

  function dismissFloating() {
    const view = floatingWindow;
    floatingWindow = undefined;
    if (view && !view.host.closed) view.host.close();
  }

  function returnFromFloating(view) {
    if (floatingWindow !== view) return;
    const resume = player ? resumePosition() : view.resume || 0;
    dismissFloating();
    // O vídeo volta para a janela flutuante da barra (o painel pode estar fechado).
    if (lastOrder[0]) void play(lastOrder, false, resume);
  }

  async function openFloating() {
    if (!floatingAPI || opening || !lastOrder[0]?.videoId) return;
    if (floatingWindow && !floatingWindow.host.closed) {
      floatingWindow.host.focus();
      return;
    }
    const previous = generation;
    const resume = resumePosition();
    opening = true;
    floating.disabled = true;
    let host;
    try {
      host = await floatingAPI.requestWindow({ width: 400, height: 300 });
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
      style.textContent = 'html,body{height:100%;margin:0}body{background:#101829;color:#fff;font:13px/1.3 system-ui;display:grid;grid-template-rows:auto minmax(0,1fr)}header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px}p{margin:0}button{flex:none;color:#fff;background:#273957;border:1px solid #7f90b6;border-radius:6px;min-height:34px;padding:4px 8px;cursor:pointer}iframe{border:0;width:100%;height:100%;display:block}';
      doc.head.append(style);
      const header = doc.createElement("header");
      const caption = doc.createElement("p");
      caption.setAttribute("role", "status");
      const back = doc.createElement("button");
      back.type = "button";
      back.textContent = "Voltar ao Radar";
      const screen = doc.createElement("main");
      screen.setAttribute("aria-label", "Brava TV na janela flutuante");
      header.append(caption, back);
      doc.body.append(header, screen);
      const view = { host, status: caption, outlet: screen };
      floatingWindow = view;
      host.addEventListener("pagehide", () => returnFromFloating(view), { once: true });
      back.addEventListener("click", () => returnFromFloating(view));
      void play(lastOrder, false, resume);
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

  let liveRequest = 0;
  async function playLiveEvent(videoId) {
    const eligible = sources.filter((button) => button.dataset.tvLiveEvent === "true");
    const selected = eligible.find((button) => button.dataset.tvId === videoId);
    if (!panel.open) {
      panel.show();
      launcher.setAttribute("aria-expanded", "true");
      close.focus();
    }
    if (!selected) {
      report("Não foi possível localizar este sinal no catálogo. Recarregue a página ou confira a agenda oficial.");
      return;
    }
    const request = ++liveRequest;
    const turn = generation;
    const active = () => request === liveRequest && turn === generation && panel.open;
    report("Conferindo se o sinal oficial está ao vivo…");
    try {
      const ids = eligible.map((button) => button.dataset.tvId);
      const response = await fetch(`/api/youtube-live?ids=${ids.join(",")}`, {
        headers: { accept: "application/json" }, signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) throw new Error("Verificação indisponível");
      const data = await response.json();
      if (!Array.isArray(data?.videos)) throw new Error("Verificação inválida");
      if (!active()) return;
      const current = data.videos.find((entry) => entry.videoId === videoId);
      if (!current) { report("Sinal oficial ainda não confirmado. Confira a agenda."); return; }
      if (current.ended === true) { report("Esta transmissão terminou. Escolha outro evento na agenda."); return; }
      if (current.upcoming === true) { report("Esta transmissão ainda não começou."); return; }
      if (current.live !== true) { report("Sinal oficial fora do ar no momento."); return; }
      const order = [selected, ...eligible.filter((button) => button !== selected)]
        .filter((button) => data.videos.some((entry) => entry.videoId === button.dataset.tvId
          && entry.live === true && entry.embeddable === true))
        .map((button) => ({ type: "video", videoId: button.dataset.tvId, name: button.dataset.tvName,
          detail: button.dataset.tvKind, embeddable: true, liveOnly: true }));
      if (!order.length) { report("Nenhum sinal oficial ao vivo permite reprodução aqui."); return; }
      void play(order);
    } catch {
      if (active()) report("Não foi possível confirmar o sinal oficial. Tente novamente em instantes.");
    }
  }

  // Pedidos da hero e dos cartões da BravaTV: o vídeo toca na janela
  // flutuante da barra, nunca no YouTube. Quando o vídeo existe no painel,
  // usa o botão dele (com a cadeia de fallback); senão, toca direto.
  window.addEventListener("brava-tv:play", (event) => {
    const detail = event?.detail || {};
    if (!isValidVideoId(detail.videoId)) return;
    if (detail.liveEvent === true) { void playLiveEvent(detail.videoId); return; }
    if (detail.liveOnly === true) {
      const live = [{ ...detail, type: "video" }, ...(Array.isArray(detail.fallbacks) ? detail.fallbacks : [])];
      void play(live.filter((item, index) => item.liveOnly === true && isValidVideoId(item.videoId)
        && live.findIndex((other) => other.videoId === item.videoId) === index));
      return;
    }
    const matched = sources.find((button) => button.dataset.tvId === detail.videoId);
    if (matched) {
      const group = matched.dataset.tvGroup;
      void play([matched, ...sources.filter((source) => source !== matched && source.dataset.tvGroup === group)]);
      return;
    }
    void play([{
      type: "video",
      videoId: detail.videoId,
      name: detail.name || detail.title || "Transmissão",
      detail: detail.detail || "",
      embeddable: detail.embeddable,
    }]);
  });

  // Pedidos de rádio da hero: tocam dentro da barra, com o painel aberto
  // para mostrar o áudio e o status.
  window.addEventListener("brava-tv:radio", (event) => {
    const detail = event?.detail || {};
    if (typeof detail.streamUrl !== "string") return;
    const matched = sources.find((button) => button.dataset.tvAudio === detail.streamUrl);
    if (!matched) return;
    if (!panel.open) {
      panel.show();
      launcher.setAttribute("aria-expanded", "true");
    }
    const group = matched.dataset.tvGroup;
    void play([matched, ...sources.filter((source) => source !== matched && source.dataset.tvGroup === group)]);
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
    report(sources.length
      ? "Escolha vídeo ou narração. O player só carrega depois do seu toque."
      : "Não foi possível carregar o catálogo agora. Recarregue a página para tentar de novo.");
  });
  mini.addEventListener("click", () => setMini(!panel.hasAttribute("data-mini")));
  close.addEventListener("click", () => panel.close());
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.fullscreenElement) panel.close();
  });
  panel.addEventListener("close", () => {
    liveRequest += 1;
    // Fechar o painel NÃO para o vídeo da janela flutuante: o visitante
    // continua navegando com o vídeo visível. Só o áudio do painel para.
    stopAudio();
    if (floatingWindow) {
      dismissFloating();
      flutuanteOpen = false;
      flutuante.element.hidden = true;
    }
    if (!flutuanteOpen) {
      lastOrder = [];
      if (floating) floating.disabled = true;
      for (const button of sources) button.setAttribute("aria-pressed", "false");
    }
    launcher.setAttribute("aria-expanded", "false");
    setMini(false);
    launcher.focus({ preventScroll: true });
  });
  for (const button of sources) button.addEventListener("click", () => {
    if (button.dataset.tvLiveEvent === "true") { void playLiveEvent(button.dataset.tvId); return; }
    liveRequest += 1;
    const group = button.dataset.tvGroup;
    void play([button, ...sources.filter((source) => source !== button && source.dataset.tvGroup === group)]);
  });
}
