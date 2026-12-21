import { lastSignal, radarStations, rememberSignal, watchSignal } from "./radar-midia.js";
import { loadTransmissions } from "./bravatv-esportes.js?v=aovivo1";
import { interpretRadioVoice, safeStream } from "./radio-radar-core.js";

function bindDockDrag(root) {
  const mini = root.querySelector(".radio-mini");
  if (!mini) return;
  const grip = document.createElement("button");
  grip.type = "button";
  grip.className = "brava-dock-grip";
  grip.setAttribute("aria-label", "Mover barra de rádio e TV");
  grip.title = "Segure para mover a barra";
  mini.before(grip);
  grip.addEventListener("touchstart", event => event.preventDefault(), { passive: false });
  const key = "bravacode-media-dock-position";
  const gap = 8;
  mini.title = "Segure e arraste com o mouse para mover. Alt + setas move; Alt + Home restaura.";
  let start, placed, skipClick = false, clickTimer;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  function place(left, top) {
    const box = root.getBoundingClientRect();
    const w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    const x = Math.round(clamp(left, gap, w - box.width - gap));
    const touchGap = grip.offsetWidth ? grip.offsetHeight + gap + 2 : gap;
    const y = Math.round(clamp(top, touchGap, h - box.height - gap));
    const above = y - gap, below = h - y - box.height - gap;
    placed = { x, y };
    root.dataset.dockMoved = "true";
    root.dataset.dockOpens = above >= below ? "above" : "below";
    root.style.setProperty("--dock-left", x + "px");
    root.style.setProperty("--dock-top", y + "px");
    root.style.setProperty("--dock-height", box.height + "px");
    root.style.setProperty("--dock-room", Math.max(0, Math.max(above, below) - 8) + "px");
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(placed)); } catch { /* offline/private storage is optional */ }
  }
  function reset() {
    placed = null;
    delete root.dataset.dockMoved;
    delete root.dataset.dockOpens;
    save();
  }
  try {
    const p = JSON.parse(localStorage.getItem(key) || "null");
    if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) place(p.x, p.y);
  } catch { /* use the default corner */ }
  root.addEventListener("pointerdown", event => {
    if (!mini.contains(event.target) && !grip.contains(event.target)) return;
    if (event.button !== 0 || start) return;
    clearTimeout(clickTimer); skipClick = false;
    const touch = event.pointerType === "touch" && grip.contains(event.target);
    if (event.pointerType !== "mouse" && !touch) return;
    const box = root.getBoundingClientRect();
    start = { id: event.pointerId, touch, x: event.clientX, y: event.clientY, left: box.left, top: box.top, moved: false };
  });
  window.addEventListener("pointermove", event => {
    if (!start || event.pointerId !== start.id || (!start.touch && !(event.buttons & 1))) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 7) return;
    if (!start.moved) {
      start.moved = true;
      root.dataset.dockDragging = "true";
      if (!start.touch) mini.setPointerCapture(event.pointerId);
    }
    if (!start.touch) event.preventDefault();
    place(start.left + dx, start.top + dy);
  }, { passive: false });
  function end(event) {
    if (!start || event.pointerId !== start.id) return;
    if (start.moved) {
      delete root.dataset.dockDragging;
      save();
      skipClick = !start.touch && event.type === "pointerup";
      if (skipClick) clickTimer = setTimeout(() => { skipClick = false; }, 350);
    }
    start = null;
  }
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  mini.addEventListener("lostpointercapture", event => {
    if (event.target === mini) end(event);
  });
  window.addEventListener("blur", () => {
    if (start?.moved) save();
    start = null;
    delete root.dataset.dockDragging;
  });
  mini.addEventListener("click", event => {
    if (!skipClick || event.detail === 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    skipClick = false;
  }, { capture: true });
  root.addEventListener("keydown", event => {
    if (!mini.contains(event.target) && !grip.contains(event.target)) return;
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Home") { event.preventDefault(); reset(); return; }
    const dx = event.key === "ArrowLeft" ? -24 : event.key === "ArrowRight" ? 24 : 0;
    const dy = event.key === "ArrowUp" ? -24 : event.key === "ArrowDown" ? 24 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    const box = root.getBoundingClientRect();
    place(box.left + dx, box.top + dy);
    save();
  });
  const refit = () => { if (placed) place(placed.x, placed.y); };
  window.addEventListener("resize", refit);
  new ResizeObserver(refit).observe(mini);
}

const root = document.querySelector("#radio-brava");
if (root) {
  bindDockDrag(root);
  const form = root.querySelector("form");
  const audio = root.querySelector("audio");
  const status = root.querySelector("[role=status]");
  const now = root.querySelector("[data-now]");
  const results = root.querySelector("ul");
  const voice = root.querySelector("[data-voice]");
  const auto = root.querySelector("[data-auto]");
  const next = root.querySelector("[data-next]");
  const previous = root.querySelector("[data-prev]");
  const miniPlay = root.querySelector("[data-mini-play]");
  const expand = root.querySelector("[data-expand]");
  const panel = root.querySelector("#radio-brava-options");
  let loadingStream = false;
  const more = root.querySelector("[data-more]");
  const country = form.elements.countrycode;
  const regions = [];
  const countryNames = new Map();
  const directory = document.createElement("div");
  directory.className = "radio-world";
  const heading = document.createElement("strong");
  heading.textContent = "🌎 Rádios do mundo";
  const coverage = document.createElement("small");
  const clear = document.createElement("button");
  clear.type = "button";
  clear.textContent = "Ver todas";
  clear.hidden = true;
  clear.addEventListener("click", () => {
    form.reset();
    void search({}, {manual:true});
  });
  directory.append(heading, coverage, clear);
  form.before(directory);
  const storageKey = "bravacode-radar-radio-auto";
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let stations = [], active = -1, filters = {}, offset = 0, canLoadMore = false;
  let recognizer, voiceHost, voiceView, pending, playback = 0, attempted = new Set();
  const views = new Set();
  let stopWatch, currentStation, stationRequest;
  let tuned = false;

  // A lista do Radar independe da pesquisa mundial. Só é carregada quando
  // alguém abre o seletor ou pede áudio pela primeira vez.
  function regionalStations() {
    if (!stationRequest) {
      stationRequest = loadTransmissions((url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(6000) }))
        .then(data => radarStations(data.groups))
        .then(items => {
          if (!items.length) return [];
          const shortcuts = document.createElement("div");
          shortcuts.className = "radio-picks";
          const label = document.createElement("label");
          label.textContent = "Rádios de Goiás e do Brasil";
          const select = document.createElement("select");
          for (const item of items) select.add(new Option(item.name, item.id));
          const saved = lastSignal("radio");
          if (items.some(item => item.id === saved)) select.value = saved;
          label.append(select);
          const listen = document.createElement("button");
          listen.type = "button";
          listen.textContent = "Ouvir";
          listen.addEventListener("click", () => {
            pending?.abort();
            useRegional(items, select.value, true);
          });
          shortcuts.append(label, listen);
          panel.querySelector(".radio-search-heading").after(shortcuts);
          return items;
        })
        .catch(() => { stationRequest = undefined; return []; });
    }
    return stationRequest;
  }

  function useRegional(items, id, start) {
    stations = items;
    canLoadMore = false;
    clear.hidden = false;
    active = items.findIndex(item => item.id === id);
    attempted.clear();
    show();
    if (start) void play(Math.max(0, active));
    else if (active < 0) say("Catálogo indisponível. Escolha uma das rádios do Radar.");
  }

  const say = message => {
    status.textContent = message;
    for (const view of views) view.status.textContent = message;
  };
  function updateTransport() {
    const playing = !audio.paused || loadingStream;
    miniPlay.setAttribute("aria-label", playing ? "Pausar Rádio ao vivo" : "Tocar Rádio ao vivo");
    miniPlay.querySelector("[data-brava-own-icon]").textContent = playing ? "⏸" : "▶";
    for (const view of views) {
      view.play.firstElementChild.textContent = playing ? "⏸" : "▶";
      view.play.ariaLabel = view.play.title = playing ? "Pausar Rádio ao vivo" : "Tocar Rádio ao vivo";
    }
  }
  function setAuto(enabled) {
    auto.setAttribute("aria-pressed", String(enabled));
    auto.textContent = enabled ? "Auto: ligado" : "Tocar automático";
    try { localStorage.setItem(storageKey, enabled ? "on" : "off"); } catch { /* optional */ }
  }
  function autoEnabled() { return auto.getAttribute("aria-pressed") === "true"; }
  function show() {
    results.replaceChildren(...stations.map((station,index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      const region = countryNames.get(station.country) || station.country;
      button.textContent = station.name + (region ? " · " + region : "");
      button.setAttribute("aria-pressed", String(active === index));
      button.addEventListener("click", () => { attempted.clear(); void play(index); });
      item.append(button);
      return item;
    }));
    next.disabled = !stations.length;
    if (previous) previous.disabled = stations.length < 2;
    for (const view of views) updateChoices(view);
    more.hidden = !canLoadMore;
  }
  function stopMonitoring() {
    stopWatch?.();
    stopWatch = undefined;
    loadingStream = false;
    tuned = false;
    playback++;
  }

  function failedSignal() {
    if (!tuned) return;
    stopMonitoring();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    updateTransport();
    if (autoEnabled() && active >= 0 && stations[active]?.id === currentStation?.id) step(true);
    else say("Estação sem sinal. Toque em Play para tentar de novo ou escolha outra rádio.");
  }

  function monitor() {
    if (stopWatch || !currentStation) return;
    tuned = true;
    const token = playback;
    stopWatch = watchSignal({
      readTime: () => audio.currentTime,
      onProgress: () => {
        if (token !== playback) return;
        rememberSignal("radio", currentStation.id);
        rememberSignal("pais", currentStation.countrycode || "world");
        const select = panel.querySelector(".radio-picks select");
        if (select && currentStation.id.startsWith("local-")) select.value = currentStation.id;
      },
      onTimeout: () => { if (token === playback) failedSignal(); },
    });
  }

  async function startAudio() {
    stopMonitoring();
    const token = playback;
    loadingStream = true;
    monitor();
    updateTransport();
    say("Conectando à estação…");
    try { await audio.play(); }
    catch (error) {
      if (token !== playback) return;
      if (error.name === "NotAllowedError" || error.name === "AbortError") {
        stopMonitoring();
        updateTransport();
        say("Toque em Play de novo para iniciar o áudio.");
      } else failedSignal();
    } finally {
      if (token === playback) { loadingStream = false; updateTransport(); }
    }
  }

  function play(index) {
    const station = stations[index];
    if (!station) return;
    attempted.add(station.id);
    active = index;
    currentStation = station;
    now.textContent = station.name;
    audio.src = station.url;
    show();
    return startAudio();
  }

  function step(failed = false, direction = 1) {
    if (!stations.length) return;
    if (!failed) attempted.clear();
    for (let shift=1;shift<=stations.length;shift++) {
      const position = active < 0 ? (direction === 1 ? -1 : 0) : active;
      const candidate = (position + shift * direction + stations.length) % stations.length;
      if (!attempted.has(stations[candidate].id)) { void play(candidate); return; }
    }
    say("O sinal das estações não abriu. Busque outras rádios ou tente novamente.");
  }
  async function search(input,{start=false,append=false,manual=false}={}) {
    pending?.abort();
    const own = new AbortController();
    const opening = !manual && !append && !Object.values(input).some(Boolean);
    const recentCountry = opening ? lastSignal("pais") : null;
    if (/^[A-Z]{2}$/.test(recentCountry)) input = {countrycode:recentCountry};
    const defaultList = !append && !Object.values(input).some(Boolean);
    const local = regionalStations();
    pending = own;
    if (!append) {
      filters = input;
      offset = 0;
      if (!manual) {
        country.value = input.countrycode || "";
        form.elements.name.value = input.name || "";
        form.elements.tag.value = input.tag || "";
      }
    }
    say("Procurando estações…");
    more.disabled = true;
    try {
      const saved = opening ? lastSignal("radio") : null;
      if (saved?.startsWith("local-")) {
        const items = await local;
        if (own.signal.aborted) return;
        if (items.some(item => item.id === saved)) {
          useRegional(items, saved, start || autoEnabled());
          if (!start && !autoEnabled()) say("Última estação: " + stations[active].name);
          return;
        }
      }
      const query = new URLSearchParams({...filters,offset:String(offset)});
      const response = await fetch("./api/radio-radar?" + query, {signal:AbortSignal.any([own.signal, AbortSignal.timeout(10000)])});
      if (!response.ok) throw new Error("catalog");
      const result = await response.json();
      if (own.signal.aborted) return;
      const verified = (Array.isArray(result.stations) ? result.stations : []).flatMap(item => {
        const url = safeStream(item?.url);
        return url && typeof item.name === "string" && typeof item.id === "string"
          ? [{...item,url,countrycode:filters.countrycode}] : [];
      });
      if (!verified.length && defaultList && !result.hasMore) throw new Error("catalog");
      const previous = currentStation?.id ?? saved;
      stations = [...new Map([...(append ? stations : []),...verified].map(item=>[item.id,item])).values()];
      active = stations.findIndex(item => item.id === previous);
      offset = result.nextOffset;
      canLoadMore = Boolean(result.hasMore && Number.isSafeInteger(offset) && offset > 0);
      clear.hidden = !Object.values(filters).some(Boolean);
      show();
      if (!append) results.scrollTop = 0;
      if (manual && !panel.hidden && results.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom)
        panel.scrollTop += results.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom + 10;
      say(stations.length ? (stations.length === 1 ? "1 estação encontrada." : stations.length + " estações encontradas.")
        : canLoadMore ? "Toque em Mais estações para ver outras opções." : "Nenhuma estação encontrada. Tente outro nome, país ou gênero.");
      if (!append && stations.length && (start || autoEnabled())) {
        attempted.clear();
        void play(opening ? Math.max(0, active) : 0);
      }
    } catch {
      if (own.signal.aborted) return;
      const items = opening || defaultList ? await local : [];
      if (own.signal.aborted) return;
      if (items.length) useRegional(items, lastSignal("radio"), start || autoEnabled());
      else say("O catálogo está indisponível agora. Tente novamente.");
    }
    finally { if (pending === own) { pending = undefined; more.disabled = false; } }
  }

  form.addEventListener("submit",event=>{
    event.preventDefault();
    void search(Object.fromEntries([...new FormData(form)].filter(([,value])=>value.trim())),{manual:true});
  });
  next.addEventListener("click",()=>step());
  previous?.addEventListener("click",()=>step(false,-1));
  more.addEventListener("click",()=>void search(filters,{append:true}));
  audio.addEventListener("playing",()=>{
    if (!audio.getAttribute("src") || audio.paused) return;
    monitor();
    loadingStream = false;
    updateTransport();
    say("No ar: " + now.textContent);
  });
  audio.addEventListener("play",()=>{ if (!audio.paused) monitor(); updateTransport(); });
  audio.addEventListener("pause",()=>{
    if (!audio.paused || audio.ended || audio.error || !tuned) return;
    stopMonitoring();
    updateTransport();
    if (audio.getAttribute("src")) say("Reprodução pausada.");
  });
  audio.addEventListener("error",()=>{ if (audio.error) failedSignal(); });
  audio.addEventListener("ended",()=>{ if (audio.ended) failedSignal(); });
  function pauseRadio() {
    stopMonitoring();
    audio.pause();
    updateTransport();
    if (audio.getAttribute("src")) say("Reprodução pausada.");
  }
  root.addEventListener("brava-radio:pause", () => {
    pending?.abort();
    if (tuned || !audio.paused) pauseRadio();
  });
  auto.addEventListener("click",()=>{
    const enabled = !autoEnabled();
    setAuto(enabled);
    if (!enabled) { say("Modo automático desligado. Você ainda pode escolher uma estação."); return; }
    attempted.clear();
    if (stations.length) void play(Math.max(active,0));
    else void search({}, {start:true});
  });

  const recognitionFor = host => host?.SpeechRecognition || host?.webkitSpeechRecognition;
  function reflectVoice() {
    voice.setAttribute("aria-pressed", String(!voiceView && voiceHost === window && Boolean(recognizer)));
    for (const view of views) view.mic.setAttribute("aria-pressed", String(voiceView === view && Boolean(recognizer)));
  }
  function toggleVoice(host, view) {
    if (recognizer) { recognizer.stop(); return; }
    const Speech = recognitionFor(host);
    if (!Speech) { say("O navegador não oferece busca por voz nesta janela."); return; }
    const instance = new Speech();
    recognizer = instance;
    voiceHost = host;
    voiceView = view;
    instance.lang = "pt-BR";
    const finish = () => {
      if (recognizer !== instance) return;
      recognizer = undefined;
      voiceHost = voiceView = undefined;
      reflectVoice();
    };
    instance.onstart = () => { reflectVoice(); say("Ouvindo…"); };
    instance.onend = () => {
      finish();
      if (status.textContent === "Ouvindo…") say("Microfone desligado.");
    };
    instance.onerror = () => { finish(); say("Não consegui usar o microfone. Você pode pesquisar pelo teclado."); };
    instance.onresult = event => {
      const command = interpretRadioVoice(event.results[0][0].transcript, regions);
      if (command.action === "search") void search(command.filters,{start:true});
      else if (command.action === "stop") pauseRadio();
      else if (command.action === "next") step();
      else if (command.action === "resume" && audio.getAttribute("src")) void startAudio();
      else say("Tente dizer: tocar jazz do Brasil, próxima rádio ou parar.");
    };
    try { instance.start(); void loadCountries(); } catch { finish(); say("O microfone não abriu. Use a busca pelo teclado."); }
  }
  if (Recognition) {
    voice.disabled = false;
    voice.addEventListener("click",()=>toggleVoice(window));
  } else {
    root.querySelector("[data-voice-help]").textContent = "Este navegador não oferece busca por voz. Você pode usar o teclado e o player.";
  }

  function updateChoices(view) {
    view.select.replaceChildren(...stations.map((station,index) => {
      const option = view.select.ownerDocument.createElement("option");
      option.value = String(index);
      option.textContent = station.name;
      return option;
    }));
    view.select.selectedIndex = active;
    view.select.disabled = !stations.length;
    view.prev.disabled = view.next.disabled = stations.length < 2;
  }
  root.addEventListener("brava-radio:mount", ({detail}) => {
    const {view, menu} = detail;
    if (!menu?.isConnected || !view.host) return;
    views.add(view);
    view.mic.disabled = !recognitionFor(view.host);
    view.mic.title = view.mic.disabled ? "Busca por voz indisponível neste navegador" : "Pedir rádio por voz";
    view.mic.addEventListener("click",()=>toggleVoice(view.host,view));
    view.play.addEventListener("click",toggleRadio);
    view.prev.addEventListener("click",()=>step(false,-1));
    view.next.addEventListener("click",()=>step());
    view.form.addEventListener("submit",event=>{
      event.preventDefault();
      const name = view.input.value.trim();
      if (name) void search({name},{start:true});
    });
    view.select.addEventListener("change",()=>{
      attempted.clear();
      void play(Number(view.select.value));
    });
    menu.addEventListener("toggle",()=>{
      if (menu.open && !stations.length && !pending) void search({});
      if (!menu.open && voiceView === view) recognizer?.abort();
    });
    view.status.textContent = status.textContent;
    updateChoices(view);
    updateTransport();
    reflectVoice();
    detail.dispose = () => {
      views.delete(view);
      if (voiceView === view) recognizer?.abort();
    };
  });

  let fetchingCountries = false;
  async function loadCountries() {
    if (fetchingCountries || regions.length) return;
    fetchingCountries = true;
    try {
      const res=await fetch("./api/radio-radar?lista=paises", {signal:AbortSignal.timeout(10000)});
      if (!res.ok) return;
      const items=await res.json();
      if (!Array.isArray(items)) return;
      const display = Intl.DisplayNames && new Intl.DisplayNames(["pt-BR"],{type:"region",fallback:"none"});
      const unique = new Map();
      for (const item of items) {
        if (!/^[A-Z]{2}$/.test(item?.code) || !item.name) continue;
        const name = display?.of(item.code) || item.name;
        unique.set(item.code, name);
        countryNames.set(item.name, name);
      }
      for (const [code, name] of unique) regions.push({code, name});
      regions.sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"));
      for (const item of regions) country.add(new Option(item.name,item.code));
      if (filters.countrycode && unique.has(filters.countrycode)) country.value = filters.countrycode;
      if (regions.length > 1) coverage.textContent = regions.length + " países e territórios";
      if (stations.length) show();
    } catch { /* station search remains available */ }
    finally { fetchingCountries = false; }
  }

  let saved=false;
  try { saved = localStorage.getItem(storageKey) === "on"; } catch { /* optional */ }
  setAuto(saved);

  function showOptions(open) {
    panel.hidden = !open;
    expand.setAttribute("aria-expanded",String(open));
    if (open) void loadCountries();
    if (open && !root.dataset.radioReady) {
      root.dataset.radioReady = "true";
      if (!stations.length && !pending) void search({});
    }
  }
  expand.disabled = false;
  expand.addEventListener("click",()=>showOptions(panel.hidden));
  document.addEventListener("keydown",event=>{
    if (event.key === "Escape" && !panel.hidden) {
      // Só devolve o foco ao botão de expandir quando o foco estava dentro
      // do player. Se o foco estava fora (ex.: no botão do menu), fechar o
      // painel não pode roubar o foco de lá — o teste do menu exige que o
      // botão do menu continue focado após o Escape.
      const focusInside = root.contains(document.activeElement);
      showOptions(false);
      if (focusInside) expand.focus();
    }
  });
  panel.querySelector("[data-radio-close]")?.addEventListener("click", ()=>{
    showOptions(false);
    expand.focus();
  });
  document.addEventListener("click",event=>{
    if (event.target.closest?.('a[href="#radio-brava"]')) showOptions(true);
  });
  miniPlay.disabled = false;
  function toggleRadio() {
    if (!audio.paused || loadingStream) { pauseRadio(); return; }
    if (audio.getAttribute("src") && !audio.error) {
      void startAudio();
    } else if (stations.length) {
      attempted.clear();
      void play(Math.max(active,0));
    } else if (!pending) {
      void search({}, {start:true});
    }
  }
  miniPlay.addEventListener("click",toggleRadio);
  function onHash() { if (window.location.hash === "#radio-brava") { showOptions(true); } }
  window.addEventListener("hashchange",onHash);
  window.addEventListener("pagehide",()=>{ recognizer?.abort(); pending?.abort(); pauseRadio(); });
  onHash();
}
