const launcher = document.querySelector("#brava-tv-open");
const panel = document.querySelector("#brava-tv");
if (launcher && panel && typeof panel.show === "function") setup();

function setup() {
  const dock = launcher.closest("#radio-brava");
  const radio = dock?.querySelector("audio");
  const close = panel.querySelector("[data-tv-close]");
  const mini = panel.querySelector("[data-tv-mini]");
  const outlet = panel.querySelector("[data-tv-outlet]");
  const status = panel.querySelector("[data-tv-status]");
  const sources = Array.from(panel.querySelectorAll("[data-tv-id], [data-tv-audio]"));
  const loadingLimit = 14000;
  let ready;
  let player;
  let nativeAudio;
  radio?.addEventListener("playing", () => {
    player?.pauseVideo?.();
    nativeAudio?.pause();
  });
  let timer;
  let generation = 0;

  function getAPI() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (ready) return ready;
    ready = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      const prior = window.onYouTubeIframeAPIReady;
      const timeout = setTimeout(fail, loadingLimit);
      function fail() {
        clearTimeout(timeout);
        script.remove();
        window.onYouTubeIframeAPIReady = prior;
        ready = undefined;
        reject(new Error("Player indisponível"));
      }
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        window.onYouTubeIframeAPIReady = prior;
        if (typeof prior === "function") prior();
        resolve(window.YT);
      };
      script.addEventListener("error", fail, { once: true });
      document.head.append(script);
    });
    return ready;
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
    outlet.replaceChildren();
  }

  async function play(order, switched = false) {
    stop();
    const turn = generation;
    const [source, ...remaining] = order;
    for (const button of sources) button.setAttribute("aria-pressed", String(button === source));
    if (!source) {
      status.textContent = "Nenhum sinal abriu desta vez. Escolha um canal para tentar novamente.";
      return;
    }
    const name = source.dataset.tvName;
    const kind = source.dataset.tvKind;
    status.textContent = switched ? `Sinal anterior indisponível. Tentando ${name}: ${kind}.` : `Carregando ${name}: ${kind}…`;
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
        status.textContent = `${switched ? "Sinal alternativo: " : ""}${name} · ${kind}.`;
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
          status.textContent = `${name}: toque em Play para iniciar o áudio.`;
        } else advance();
      }
      return;
    }
    if (!/^[A-Za-z0-9_-]{11}$/.test(source.dataset.tvId || "")) { advance(); return; }
    let api;
    try { api = await getAPI(); } catch {
      if (generation === turn && panel.open) {
        status.textContent = "O player não carregou. Confira a conexão e toque em um canal para tentar de novo.";
        source.setAttribute("aria-pressed", "false");
      }
      return;
    }
    if (generation !== turn || !panel.open) return;

    const frame = document.createElement("iframe");
    frame.title = `${name}: ${kind}`;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    const url = new URL(`https://www.youtube-nocookie.com/embed/${source.dataset.tvId}`);
    url.search = new URLSearchParams({ enablejsapi: "1", origin: location.origin, playsinline: "1", autoplay: "1" });
    frame.src = url.href;
    outlet.append(frame);

    timer = setTimeout(advance, loadingLimit);
    try {
      player = new api.Player(frame, {
        events: {
          onReady() {
            if (generation !== turn) return;
            clearTimeout(timer);
            timer = setTimeout(advance, loadingLimit);
            status.textContent = switched ? `Sinal alternativo: ${name} · ${kind}. Se não iniciar, toque em Play.` : `${name} · ${kind}. Se não iniciar, toque em Play.`;
          },
          onError: advance,
          onAutoplayBlocked() {
            if (generation !== turn) return;
            clearTimeout(timer);
            status.textContent = `${name} · ${kind}. Toque em Play para ouvir ou assistir.`;
          },
          onStateChange(event) {
            if (generation !== turn) return;
            clearTimeout(timer);
            if (event.data === api.PlayerState.BUFFERING) timer = setTimeout(advance, loadingLimit);
            if (event.data === api.PlayerState.PLAYING) radio?.pause();
            if (event.data === api.PlayerState.PLAYING) status.textContent = `${switched ? "Sinal alternativo: " : ""}${name} · ${kind}.`;
            if (event.data === api.PlayerState.ENDED) status.textContent = `${name}: reprodução encerrada. Escolha outro canal se quiser continuar.`;
          },
        },
      });
    } catch { advance(); }
  }

  function setMini(compact) {
    panel.toggleAttribute("data-mini", compact);
    mini.setAttribute("aria-label", compact ? "Restaurar Brava TV" : "Minimizar Brava TV");
    mini.textContent = compact ? "↗" : "−";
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
    status.textContent = "Escolha vídeo ou narração. O player só carrega depois do seu toque.";
  });
  mini.addEventListener("click", () => setMini(!panel.hasAttribute("data-mini")));
  close.addEventListener("click", () => panel.close());
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.fullscreenElement) panel.close();
  });
  panel.addEventListener("close", () => {
    stop();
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
