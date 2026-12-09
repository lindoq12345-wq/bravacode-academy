const launcher = document.querySelector("#brava-tv-open");
const panel = document.querySelector("#brava-tv");
if (launcher && panel && typeof panel.show === "function") setup();

function setup() {
  const dock = launcher.closest("#radio-brava");
  const radio = dock?.querySelector("audio");
  const close = panel.querySelector("[data-tv-close]");
  const mini = panel.querySelector("[data-tv-mini]");
  const floating = panel.querySelector("[data-tv-float]");
  const floatingAPI = window.documentPictureInPicture;
  const outlet = panel.querySelector("[data-tv-outlet]");
  const status = panel.querySelector("[data-tv-status]");
  const sources = Array.from(panel.querySelectorAll("[data-tv-id], [data-tv-audio], [data-tv-official-frame]"));
  const camaraFeed = "https://www2.camara.leg.br/camaranoticias/tv/embedAoVivo.html";
  const loadingLimit = 14000;
  const pendingAPI = new WeakMap();
  let floatingWindow;
  let lastOrder = [];
  let opening = false;
  let player;
  let nativeAudio;
  let officialFrame;
  radio?.addEventListener("playing", () => {
    if (officialFrame) {
      stop();
      for (const button of sources) button.setAttribute("aria-pressed", "false");
      report("Rádio Brava em reprodução. Escolha uma transmissão para voltar à TV.");
      return;
    }
    player?.pauseVideo?.();
    nativeAudio?.pause();
  });
  let timer;
  let generation = 0;

  function report(message) {
    status.textContent = floatingWindow ? `${message} Janela externa aberta: mantenha esta aba aberta.` : message;
    if (floatingWindow) floatingWindow.status.textContent = message;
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

  function stop() {
    generation += 1;
    clearTimeout(timer);
    try { player?.destroy(); } catch { /* Remover o iframe também encerra a reprodução. */ }
    player = undefined;
    if (nativeAudio) {
      nativeAudio.pause();
      nativeAudio.removeAttribute("src");
      nativeAudio.load();
      nativeAudio = undefined;
    }
    officialFrame = undefined;
    outlet.replaceChildren();
    floatingWindow?.outlet.replaceChildren();
  }

  async function play(order, switched = false, startAt = 0) {
    lastOrder = order;
    stop();
    const turn = generation;
    const [source, ...remaining] = order;
    if ((source?.dataset.tvAudio || source?.dataset.tvOfficialFrame) && floatingWindow) dismissFloating();
    if (floating) floating.disabled = !source?.dataset.tvId || opening;
    const activeHost = floatingWindow?.host || window;
    const activeOutlet = floatingWindow?.outlet || outlet;
    for (const button of sources) button.setAttribute("aria-pressed", String(button === source));
    if (!source) {
      report("Nenhum sinal abriu desta vez. Escolha um canal para tentar novamente.");
      return;
    }
    const name = source.dataset.tvName;
    const kind = source.dataset.tvKind;
    report(switched ? `Sinal anterior indisponível. Tentando ${name}: ${kind}.` : `Carregando ${name}: ${kind}…`);
    const advance = () => {
      if (generation === turn && panel.open) void play(remaining, true);
    };
    if (source.dataset.tvAudio) {
      let stream;
      try { stream = new URL(source.dataset.tvAudio); } catch { advance(); return; }
      if (stream.protocol !== "https:" || stream.username || stream.password) { advance(); return; }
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
    if (source.dataset.tvOfficialFrame) {
      if (source.dataset.tvOfficialFrame !== camaraFeed) { advance(); return; }
      radio?.pause();
      const frame = document.createElement("iframe");
      frame.title = name;
      frame.src = camaraFeed;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allowFullscreen = true;
      frame.addEventListener("error", advance);
      officialFrame = frame;
      outlet.append(frame);
      report(`${name}: use o Play do player oficial. A programação é da emissora.`);
      return;
    }
    if (!/^[A-Za-z0-9_-]{11}$/.test(source.dataset.tvId || "")) { advance(); return; }
    const frame = activeHost.document.createElement("iframe");
    frame.title = `${name}: ${kind}`;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    const url = new URL(`https://www.youtube-nocookie.com/embed/${source.dataset.tvId}`);
    url.search = new URLSearchParams({ enablejsapi: "1", origin: location.origin, playsinline: "1", autoplay: "1" });
    if (startAt > 0) url.searchParams.set("start", String(startAt));
    frame.src = url.href;
    const popout = floatingWindow;
    if (popout) {
      popout.resume = startAt;
      activeOutlet.append(frame);
      report(`${name} · ${kind}. Use o controle oficial se não iniciar sozinho.`);
    }
    let api;
    try { api = await getAPI(activeHost); } catch {
      if (generation === turn && panel.open && !popout) {
        report("O player não carregou. Confira a conexão e toque em um canal para tentar de novo.");
        source.setAttribute("aria-pressed", "false");
      }
      return;
    }
    if (generation !== turn || !panel.open) return;
    if (!popout) activeOutlet.append(frame);
    timer = setTimeout(advance, loadingLimit);
    try {
      player = new api.Player(frame, {
        events: {
          onReady() {
            if (generation !== turn) return;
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
            if (event.data === api.PlayerState.ENDED) report(`${name}: reprodução encerrada. Escolha outro canal se quiser continuar.`);
          },
        },
      });
    } catch { advance(); }
  }

  function resumePosition() {
    if (!lastOrder[0]?.dataset.tvKind?.toLowerCase().includes("reprise")) return 0;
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
    if (panel.open && lastOrder[0]) void play(lastOrder, false, resume);
  }

  async function openFloating() {
    if (!floatingAPI || opening || !lastOrder[0]?.dataset.tvId) return;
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
      if (generation !== previous || !panel.open) {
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
      floating.disabled = !lastOrder[0]?.dataset.tvId;
    }
  }

  function setMini(compact) {
    panel.toggleAttribute("data-mini", compact);
    mini.setAttribute("aria-label", compact ? "Restaurar Brava TV" : "Minimizar Brava TV");
    mini.textContent = compact ? "↗" : "−";
  }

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
    report("Escolha vídeo ou narração. O player só carrega depois do seu toque.");
  });
  mini.addEventListener("click", () => setMini(!panel.hasAttribute("data-mini")));
  close.addEventListener("click", () => panel.close());
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.fullscreenElement) panel.close();
  });
  panel.addEventListener("close", () => {
    stop();
    dismissFloating();
    lastOrder = [];
    if (floating) floating.disabled = true;
    for (const button of sources) button.setAttribute("aria-pressed", "false");
    launcher.setAttribute("aria-expanded", "false");
    setMini(false);
    launcher.focus({ preventScroll: true });
  });
  for (const button of sources) button.addEventListener("click", () => {
    const group = button.dataset.tvGroup;
    void play([button, ...sources.filter((source) => source !== button && source.dataset.tvGroup === group)]);
  });
}
