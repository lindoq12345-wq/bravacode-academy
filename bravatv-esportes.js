// Transmissões de esporte da BravaTV: lógica pura + carregamento do JSON.
// Usado pela hero da BravaTV (bravatv.js) e pelo painel Brava TV da barra
// flutuante (brava-tv-esporte.js). Sem dependência de DOM: pode ser testado
// com node --test. As datas são comparadas no fuso America/Sao_Paulo.

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const MONTHS = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];

export function formatDateShort(isoDate) {
  if (typeof isoDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "";
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return "";
  return `${day} ${MONTHS[month - 1]}`;
}

export function todayKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function isValidVideoId(videoId) {
  return typeof videoId === "string" && VIDEO_ID.test(videoId);
}

// A lista gravada é apenas agenda. O player exige confirmação positiva da API.
export function isTvCandidate(item) {
  return item?.type === "video" && item.status === "programado" && isValidVideoId(item.videoId);
}

export function isConfirmedTvLive(item) {
  return isValidVideoId(item?.videoId) && item.live === true && item.embeddable === true
    && item.ended !== true && item.upcoming !== true;
}

// Pedido de reprodução da janela flutuante: aceita transmissão ao vivo
// (liveOnly) ou vídeo sob demanda já conferido como incorporável
// (onDemand: filme, série ou maratona gravada). Qualquer outra coisa é
// ignorada — nunca abre o YouTube.
export function isPlayableTvRequest(detail) {
  return isValidVideoId(detail?.videoId) && (detail.liveOnly === true || detail.onDemand === true);
}

// Resultado da verificação de um vídeo antes de tocar: "live" (a API
// confirmou ao vivo e incorporável), "not-live" (a API respondeu e o vídeo
// não está ao vivo) ou "unknown" (a verificação não trouxe o vídeo —
// resposta sem ele — e não pode descartar o sinal). Uma falha de rede
// também é "unknown": quem chama decide se tenta de novo.
export function classifyLiveCheck(info) {
  if (info === undefined || info === null) return "unknown";
  if (isConfirmedTvLive(info)) return "live";
  return "not-live";
}

// Erros do player do YouTube que encerram o sinal de vez: vídeo não
// encontrado ou privado (100) e incorporação não permitida (101/150).
// Os demais (ex.: 2 e 5) podem ser transitórios e valem uma nova
// tentativa do mesmo vídeo.
export function isDefinitivePlayerError(code) {
  return code === 100 || code === 101 || code === 150;
}

export function isHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function watchUrl(item) {
  if (item?.type === "video" && isValidVideoId(item.videoId)) {
    return `https://www.youtube.com/watch?v=${item.videoId}`;
  }
  if (item?.type === "audio" && isHttpsUrl(item.streamUrl)) return item.streamUrl;
  return null;
}

export function thumbnailUrl(videoId) {
  return isValidVideoId(videoId) ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
}

// URL do player embutido (youtube-nocookie, sem sair da página). O ID
// inválido vira null: nunca montar um embed com dado não conferido.
// A origem vai no parâmetro para a API do player aceitar os comandos.
export function embedUrl(videoId, { autoplay = true, startAt = 0, origin } = {}) {
  if (!isValidVideoId(videoId)) return null;
  const resolvedOrigin = origin ?? (typeof location !== "undefined" ? location.origin : "");
  const url = new URL(`https://www.youtube-nocookie.com/embed/${videoId}`);
  url.search = new URLSearchParams({ enablejsapi: "1", origin: resolvedOrigin, playsinline: "1" });
  if (autoplay) url.searchParams.set("autoplay", "1");
  if (startAt > 0) url.searchParams.set("start", String(Math.floor(startAt)));
  return url.href;
}

// Selo honesto da transmissão na data de referência (nunca marca um jogo
// passado como ao vivo ou programado).
export function statusFor(item, now = new Date()) {
  if (!item || typeof item !== "object") return { key: "aired", badge: "Transmissão" };
  if (item.type === "audio") return { key: "radio", badge: "Áudio ao vivo" };
  const when = formatDateShort(item.date);
  if (item.status === "programado") {
    if (item.date && item.date >= todayKey(now)) {
      return { key: "upcoming", badge: when ? `Programado · ${when}` : "Programado" };
    }
    return { key: "aired", badge: when ? `Transmitido em ${when}` : "Transmitido" };
  }
  if (item.status === "reprise") return { key: "replay", badge: "Reprise" };
  if (item.status === "narracao") {
    return { key: "aired", badge: when ? `Narração · ${when}` : "Narração" };
  }
  if (item.status === "aired") {
    return { key: "aired", badge: when ? `Transmitido em ${when}` : "Transmitido" };
  }
  return { key: "aired", badge: when ? `Transmitido em ${when}` : "Transmissão" };
}

// Próximo destaque: o programado com a data mais próxima (hoje em diante).
// Sem programado futuro, retorna null e a hero mostra a agenda sem destaque.
export function pickFeatured(items, now = new Date()) {
  const today = todayKey(now);
  const upcoming = (Array.isArray(items) ? items : [])
    .filter((item) => item?.type === "video" && item.status === "programado"
      && typeof item.date === "string" && item.date >= today
      && isValidVideoId(item.videoId));
  upcoming.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return upcoming[0] || null;
}

export function flattenItems(data) {
  if (!data || !Array.isArray(data.groups)) return [];
  return data.groups.flatMap((group) => (Array.isArray(group.items) ? group.items : []));
}

function validItem(item) {
  if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id) return false;
  if (item.type === "video") return isValidVideoId(item.videoId) && typeof item.name === "string";
  if (item.type === "audio") return isHttpsUrl(item.streamUrl) && typeof item.name === "string";
  return false;
}

export function validateTransmissions(data) {
  if (!data || typeof data !== "object" || !Array.isArray(data.groups) || data.groups.length === 0) {
    throw new Error("Transmissões inválidas: sem grupos.");
  }
  for (const group of data.groups) {
    if (!group || typeof group.id !== "string" || !group.id || !Array.isArray(group.items)) {
      throw new Error("Transmissões inválidas: grupo sem id ou sem itens.");
    }
    for (const item of group.items) {
      if (!validItem(item)) throw new Error(`Transmissão inválida: ${item?.id || "?"} sem vídeo ou áudio válido.`);
    }
  }
  return data;
}

export async function loadTransmissions(fetchImpl = fetch) {
  const response = await fetchImpl("./bravatv-esportes.json", { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error("Não foi possível carregar as transmissões de esporte.");
  return validateTransmissions(await response.json());
}
