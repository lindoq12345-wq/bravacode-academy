// Regras comuns à barra da capa, Notícias, Esporte e TV. Nenhuma URL é salva.
import { safeStream } from "./radio-radar-core.js";
import { isConfirmedTvLive } from "./bravatv-esportes.js?v=aovivo1";

export function lastSignal(kind) {
  try { return localStorage.getItem("radar-em-foco:ultimo-" + kind); }
  catch { return null; }
}

export function rememberSignal(kind, id) {
  if (typeof id !== "string" || !/^[\w-]{1,90}$/.test(id)) return;
  try { localStorage.setItem("radar-em-foco:ultimo-" + kind, id); }
  catch { /* A seleção também funciona sem armazenamento local. */ }
}

// Só estas duas estações editoriais usam portas específicas. O catálogo
// externo continua passando por safeStream, sem exceções.
const regionalUrls = new Map([
  ["sagres-730", "https://cast4.audiostream.com.br:20010/stream"],
  ["radio-rio-mar", "https://stream.radioriomarfm.com.br:8443/stream"],
]);

export function radarStations(groups) {
  const result = new Map();
  for (const group of groups || []) {
    if (!["radios-go", "radios-br"].includes(group.id)) continue;
    for (const item of group.items) {
      if (item?.type !== "audio" || item.status !== "radio" || !item.name || !item.id) continue;
      const url = safeStream(item.streamUrl) || (regionalUrls.get(item.id) === item.streamUrl && item.streamUrl);
      if (url && !result.has(url)) result.set(url, {
        id: "local-" + item.id, name: item.name, url, country: group.id === "radios-go" ? "Goiás" : "Brasil",
      });
    }
  }
  return [...result.values()];
}

// A API pode informar várias transmissões simultâneas do mesmo canal.
// A escolha anterior só volta ao topo quando ainda está confirmada.
export function channelSignals(channels) {
  const unique = new Map();
  for (const channel of channels) {
    const lives = Array.isArray(channel?.lives) && channel.lives.length ? channel.lives : [channel];
    for (const live of lives) {
      if (!isConfirmedTvLive(live) || unique.has(live.videoId)) continue;
      unique.set(live.videoId, { ...live, name: channel.name, channelId: channel.id, category: channel.category });
    }
  }
  return [...unique.values()];
}

export function prioritizeSignals(signals, id) {
  const index = signals.findIndex(item => item.videoId === id);
  if (index <= 0) return signals;
  return [signals[index], ...signals.slice(0, index), ...signals.slice(index + 1)];
}

// Um único relógio por tentativa. "Pronto", "carregando" e "tocando" não
// provam progresso. Só avançar na linha do tempo renova o prazo de espera.
export function watchSignal({ readTime, onTimeout, onProgress, onWaiting, suspended = () => false }) {
  let last = readTime();
  let since = performance.now();
  let started = false;
  let notified = false;
  let stopped = false;
  function stop() {
    stopped = true;
    clearInterval(interval);
  }
  function sample() {
    if (stopped) return;
    const now = performance.now();
    const time = readTime();
    if (suspended()) {
      since = now;
      last = time;
      return;
    }
    if (Number.isFinite(time) && time >= 0 && time !== last) {
      const moved = Number.isFinite(last) && time > last;
      last = time;
      if (moved) {
        since = now;
        if (!started) {
          started = true;
          onProgress?.();
        }
      }
    }
    const idle = now - since;
    if (idle >= (started ? 25000 : 12000)) {
      stop();
      onTimeout(started ? "stalled" : "opening");
    } else if (!started && !notified && idle >= 4000) {
      notified = true;
      onWaiting?.();
    }
  }
  const interval = setInterval(sample, 1000);
  return stop;
}
