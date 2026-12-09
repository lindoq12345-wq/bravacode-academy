import { interpretRadioVoice, safeStream } from "./radio-radar-core.js";

const root = document.querySelector("#radio-brava");
if (root) {
  const form = root.querySelector("form");
  const audio = root.querySelector("audio");
  const status = root.querySelector("[role=status]");
  const now = root.querySelector("[data-now]");
  const results = root.querySelector("ul");
  const voice = root.querySelector("[data-voice]");
  const auto = root.querySelector("[data-auto]");
  const next = root.querySelector("[data-next]");
  const miniPlay = root.querySelector("[data-mini-play]");
  const expand = root.querySelector("[data-expand]");
  const panel = root.querySelector("#radio-brava-options");
  let loadingStream = false;
  const more = root.querySelector("[data-more]");
  const country = form.elements.countrycode;
  const storageKey = "bravacode-radar-radio-auto";
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let stations = [], active = -1, filters = {}, offset = 0, canLoadMore = false;
  let recognizer, pending, playback = 0, attempted = new Set();

  const say = message => { status.textContent = message; };
  function updateTransport() {
    const playing = !audio.paused || loadingStream;
    miniPlay.setAttribute("aria-label", playing ? "Pausar Rádio Brava" : "Tocar Rádio Brava");
    miniPlay.firstElementChild.textContent = playing ? "❚❚" : "▸";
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
      button.textContent = station.name + (station.country ? " · " + station.country : "");
      button.setAttribute("aria-pressed", String(active === index));
      button.addEventListener("click", () => { attempted.clear(); void play(index); });
      item.append(button);
      return item;
    }));
    next.disabled = !stations.length;
    more.hidden = !canLoadMore;
  }
  async function play(index) {
    const station = stations[index];
    if (!station) return;
    attempted.add(index);
    const token = ++playback;
    active = index;
    now.textContent = station.name;
    audio.src = station.url;
    loadingStream = true;
    updateTransport();
    show();
    say("Conectando à estação…");
    try { await audio.play(); }
    catch (error) {
      if (token !== playback || error.name === "AbortError") return;
      if (error.name === "NotAllowedError") say("Toque em Play de novo para iniciar o áudio.");
      else if (!audio.error) say("Não foi possível iniciar esta estação. Experimente a próxima.");
    } finally {
      if (token === playback) { loadingStream = false; updateTransport(); }
    }
  }
  function step(failed = false) {
    if (!stations.length) return;
    if (!failed) attempted.clear();
    for (let shift=1;shift<=stations.length;shift++) {
      const candidate = (active + shift) % stations.length;
      if (!attempted.has(candidate)) { void play(candidate); return; }
    }
    say("O sinal das estações não abriu. Busque outras rádios ou tente novamente.");
  }
  async function search(input,{start=false,append=false}={}) {
    pending?.abort();
    const own = new AbortController();
    pending = own;
    if (!append) { filters = input; offset = 0; }
    say("Procurando estações…");
    more.disabled = true;
    try {
      const query = new URLSearchParams({...filters,offset:String(offset)});
      const response = await fetch("./api/radio-radar?" + query, {signal:own.signal});
      if (!response.ok) throw new Error("catalog");
      const result = await response.json();
      if (own.signal.aborted) return;
      const verified = (Array.isArray(result.stations) ? result.stations : []).flatMap(item => {
        const url = safeStream(item?.url);
        return url && typeof item.name === "string" ? [{...item,url}] : [];
      });
      const previous = stations[active]?.id;
      stations = [...new Map([...(append ? stations : []),...verified].map(item=>[item.id,item])).values()];
      active = stations.findIndex(item => item.id === previous);
      offset = result.nextOffset;
      canLoadMore = Boolean(result.hasMore && Number.isSafeInteger(offset) && offset > 0);
      show();
      say(stations.length ? stations.length + " estação(ões) encontradas." : "Nenhuma estação encontrada. Tente outro nome, país ou gênero.");
      if (!append && stations.length && (start || autoEnabled())) { attempted.clear(); await play(0); }
    } catch (error) { if (error.name !== "AbortError") say("O catálogo está indisponível agora. Tente novamente."); }
    finally { if (pending === own) { pending = undefined; more.disabled = false; } }
  }

  form.addEventListener("submit",event=>{
    event.preventDefault();
    void search(Object.fromEntries([...new FormData(form)].filter(([,value])=>value)));
  });
  next.addEventListener("click",()=>step());
  more.addEventListener("click",()=>void search(filters,{append:true}));
  audio.addEventListener("playing",()=>{ loadingStream = false; updateTransport(); say("No ar: " + now.textContent); });
  audio.addEventListener("play",updateTransport);
  audio.addEventListener("pause",()=>{ loadingStream = false; updateTransport(); if (audio.getAttribute("src") && !audio.error) say("Reprodução pausada."); });
  audio.addEventListener("error",()=>{
    loadingStream = false;
    updateTransport();
    if (autoEnabled()) step(true);
    else say("Esta estação está sem sinal. Tente outra ou use Próxima rádio.");
  });
  audio.addEventListener("ended",()=>{ updateTransport(); if (autoEnabled()) step(true); });
  auto.addEventListener("click",()=>{
    const enabled = !autoEnabled();
    setAuto(enabled);
    if (!enabled) { say("Modo automático desligado. Você ainda pode escolher uma estação."); return; }
    attempted.clear();
    if (stations.length) void play(Math.max(active,0));
    else void search({}, {start:true});
  });

  if (Recognition) {
    voice.disabled = false;
    voice.addEventListener("click",()=>{
      if (recognizer) { recognizer.stop(); return; }
      const instance = new Recognition();
      recognizer = instance;
      instance.lang = "pt-BR";
      instance.onstart = () => { voice.setAttribute("aria-pressed","true"); say("Ouvindo…"); };
      instance.onend = () => { recognizer = undefined; voice.setAttribute("aria-pressed","false"); };
      instance.onerror = () => say("Não consegui usar o microfone. Você pode pesquisar pelo teclado.");
      instance.onresult = event => {
        const command = interpretRadioVoice(event.results[0][0].transcript);
        if (command.action === "search") void search(command.filters,{start:true});
        else if (command.action === "stop") { audio.pause(); say("Reprodução pausada."); }
        else if (command.action === "next") step();
        else if (command.action === "resume" && audio.getAttribute("src")) void audio.play().catch(()=>say("Use o botão de reprodução do player."));
        else say("Tente dizer: tocar jazz do Brasil, próxima rádio ou parar.");
      };
      try { instance.start(); } catch { recognizer=undefined; say("O microfone não abriu. Use a busca pelo teclado."); }
    });
  } else {
    root.querySelector("[data-voice-help]").textContent = "Este navegador não oferece busca por voz. Você pode usar o teclado e o player.";
  }

  async function loadCountries() {
    try {
      const res=await fetch("./api/radio-radar?lista=paises");
      if (!res.ok) return;
      const items=await res.json();
      const display = new Intl.DisplayNames(["pt-BR"],{type:"region"});
      items.map(item=>({code:item.code,name:display.of(item.code) || item.name}))
        .sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"))
        .forEach(item=>country.add(new Option(item.name,item.code)));
    } catch { /* station search remains available */ }
  }

  let saved=false;
  try { saved = localStorage.getItem(storageKey) === "on"; } catch { /* optional */ }
  setAuto(saved);

  function showOptions(open) {
    panel.hidden = !open;
    expand.setAttribute("aria-expanded",String(open));
    if (open && !root.dataset.radioReady) {
      root.dataset.radioReady = "true";
      void loadCountries();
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
  miniPlay.addEventListener("click",()=>{
    if (!audio.paused || loadingStream) { audio.pause(); loadingStream=false; updateTransport(); return; }
    if (audio.getAttribute("src") && !audio.error) {
      void audio.play().catch(()=>say("Use o controle de reprodução nas opções da rádio."));
    } else if (stations.length) {
      attempted.clear();
      void play(Math.max(active,0));
    } else if (!pending) {
      void search({}, {start:true});
    }
  });
  function onHash() { if (window.location.hash === "#radio-brava") { showOptions(true); } }
  window.addEventListener("hashchange",onHash);
  window.addEventListener("pagehide",()=>{ recognizer?.abort(); pending?.abort(); audio.pause(); });
  onHash();
}
