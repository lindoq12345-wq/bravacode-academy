import { bindNavigation } from "./navigation.js?v=radar-nav1";
import { bindTheme } from "./theme.js?v=2";
import {
  formatDateShort,
  isConfirmedTvLive,
  isTvCandidate,
  loadTransmissions,
  pickFeatured,
  statusFor,
  thumbnailUrl,
  todayKey,
} from "./bravatv-esportes.js?v=aovivo1";

bindNavigation(document, window);

const themeButton = document.getElementById("bravatv-tema");
const themeLabel = document.getElementById("bravatv-tema-label");
const applyTheme = bindTheme((theme) => {
  themeLabel.textContent = theme === "dark" ? "Escuro" : "Claro";
  themeButton.setAttribute("aria-label", theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro");
}, { defaultTheme: "dark" });
themeButton.addEventListener("click", applyTheme);
themeButton.hidden = false;

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const REFRESH_MS = 5 * 60 * 1000;
const viewersFormat = new Intl.NumberFormat("pt-BR");
const timeFormat = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const clockFormat = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

const statusLine = document.getElementById("bravatv-status");
const featured = document.getElementById("bravatv-destaque");
const liveHighlight = featured.querySelector("[data-live-highlight]");
const todayAgenda = featured.querySelector("[data-today-agenda]");
const todayEmpty = featured.querySelector("[data-today-empty]");
const player = document.getElementById("bravatv-player");
const playerTitle = featured.querySelector("[data-player-title]");
const playerMeta = featured.querySelector("[data-player-meta]");
const playerPlay = featured.querySelector("[data-player-play]");
const grid = document.getElementById("bravatv-grade");
const emptyLine = document.getElementById("bravatv-empty");
const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));

const refreshButton = document.createElement("button");
refreshButton.type = "button";
refreshButton.className = "bravatv-refresh";
refreshButton.textContent = "Atualizar agora";
refreshButton.addEventListener("click", () => void refresh(true));
statusLine.after(refreshButton);

const cards = Array.from(grid.querySelectorAll(".bravatv-card")).map((card) => ({
  element: card,
  id: card.dataset.channelId,
  handle: card.dataset.handle,
  name: card.dataset.name,
  category: card.dataset.category,
  state: card.querySelector("[data-state]"),
  title: card.querySelector("[data-title]"),
  badge: card.querySelector("[data-badge]"),
  thumb: card.querySelector(".bravatv-thumb"),
  play: card.querySelector("[data-play]"),
  fallbackTitle: card.querySelector("[data-title]").textContent,
}));
const byId = new Map(cards.map((card) => [card.id, card]));

let currentFilter = "todos";
let lastCheck = 0;
let featuredVideoId = null;
let lastData = null;
let agendaVideos = [];
let agendaReady = false;
let agendaStates = new Map();
let agendaCheck = 0;

async function refreshAgenda() {
  const ids = [...new Set(agendaVideos.map((item) => item.videoId).filter((id) => VIDEO_ID.test(id || "")))];
  if (!ids.length) return;
  const ticket = ++agendaCheck;
  try {
    const response = await fetch(`/api/youtube-live?ids=${ids.join(",")}`, {
      headers: { accept: "application/json" }, signal: AbortSignal.timeout(7000),
    });
    const result = await response.json();
    if (!response.ok || !Array.isArray(result?.videos)) throw new Error("Verificação indisponível.");
    if (ticket !== agendaCheck) return;
    agendaStates = new Map(result.videos.map((item) => [item.videoId, item]));
  } catch {
    if (ticket !== agendaCheck) return;
    agendaStates.clear();
  }
  updateHeroLive();
  updateTopFeatured();
}

function liveSources(category) {
  const source = (name, info, detail) => ({
    type: "video", liveOnly: true, videoId: info.videoId, name,
    detail: detail || info.title || name, embeddable: true,
  });
  // Um canal pode ter mais de uma live ao mesmo tempo: cada uma vira uma
  // fonte própria, para nenhuma ficar escondida atrás da mais recente.
  const channels = [];
  for (const item of (lastData?.channels || [])) {
    if (item.category !== category) continue;
    const lives = Array.isArray(item.lives) && item.lives.length > 0 ? item.lives : [item];
    for (const live of lives) {
      if (isConfirmedTvLive(live)) channels.push(source(item.name, live));
    }
  }
  if (category === "esportes") {
    for (const item of agendaVideos) {
      const status = agendaStates.get(item.videoId);
      if (isConfirmedTvLive(status)) channels.push(source(item.name, status, item.detail));
    }
  }
  return channels;
}

function playAgendaVideo(item) {
  const direct = agendaStates.get(item.videoId);
  const info = typeof direct?.live === "boolean"
    ? direct : lastData?.channels?.find((entry) => entry.videoId === item.videoId);
  if (!isConfirmedTvLive(info)) return;
  requestTvPlay({
    videoId: item.videoId, name: item.name, detail: item.detail,
    liveOnly: true, embeddable: true,
    category: "esportes",
  });
}

function setStatus(message, tone = "") {
  statusLine.textContent = message;
  if (tone) statusLine.dataset.tone = tone;
  else delete statusLine.dataset.tone;
}

// Tudo toca DENTRO da barra flutuante: a hero e os cartões pedem o
// playback à barra (brava-tv-esporte.js) por evento. Nada abre o YouTube.
function requestTvPlay(detail) {
  if (!document.querySelector("#radio-brava")) {
    setStatus("O player da TV ao vivo não carregou nesta página. Recarregue e tente de novo.", "warn");
    return;
  }
  const fallbacks = detail.liveOnly === true
    ? liveSources(detail.category).filter((item) => item.videoId !== detail.videoId)
    : [];
  window.dispatchEvent(new CustomEvent("brava-tv:play", { detail: { ...detail, fallbacks } }));
}

function applyFilter() {
  let visibleLive = 0;
  let visibleTotal = 0;
  // Inclui os cartões extras de lives simultâneas, que vivem na grade
  // junto com os cartões base dos canais.
  for (const element of grid.querySelectorAll(".bravatv-card")) {
    const visible = currentFilter === "todos" || element.dataset.category === currentFilter;
    element.hidden = !visible;
    if (!visible) continue;
    visibleTotal += 1;
    if (element.dataset.state === "live") visibleLive += 1;
  }
  const checked = lastCheck > 0;
  emptyLine.hidden = !(checked && currentFilter !== "todos" && visibleTotal > 0 && visibleLive === 0);
}

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    for (const other of filterButtons) other.setAttribute("aria-pressed", String(other === button));
    applyFilter();
  });
}

// Hero de esportes: agenda oficial de bravatv-esportes.json, a mesma fonte
// do painel TV ao vivo da barra flutuante.
const esportesDestaque = document.getElementById("esportes-destaque");
const esportesLista = document.getElementById("esportes-lista");
const esportesAviso = document.getElementById("esportes-aviso");

function badgeElement(status, videoId) {
  const badge = document.createElement("span");
  badge.className = "esportes-badge";
  badge.dataset.tone = status.key;
  badge.textContent = status.badge;
  badge.dataset.defaultTone = status.key;
  badge.dataset.defaultBadge = status.badge;
  if (videoId) badge.dataset.videoId = videoId;
  return badge;
}

function buildDestaque(item) {
  const fragment = document.createDocumentFragment();
  const thumb = document.createElement("div");
  thumb.className = "esportes-destaque-thumb";
  const img = document.createElement("img");
  img.src = thumbnailUrl(item.videoId);
  img.alt = "";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  thumb.append(img);
  const info = document.createElement("div");
  info.className = "esportes-destaque-info";
  const label = document.createElement("p");
  label.className = "esportes-destaque-label";
  label.textContent = "PRÓXIMO JOGO";
  const title = document.createElement("h3");
  title.textContent = item.detail;
  const meta = document.createElement("p");
  meta.textContent = `${item.name}${item.date ? ` · ${formatDateShort(item.date)}` : ""}`;
  const linkWrap = document.createElement("p");
  const link = document.createElement("button");
  link.type = "button";
  link.className = "esportes-cta";
  link.textContent = "Aguardando sinal";
  link.disabled = true;
  link.addEventListener("click", () => playAgendaVideo(item));
  linkWrap.append(link);
  info.append(label, badgeElement(statusFor(item), item.videoId), title, meta, linkWrap);
  fragment.append(thumb, info);
  return fragment;
}

function buildVideoCard(item) {
  const card = document.createElement("article");
  card.className = "esportes-card";
  card.setAttribute("role", "listitem");
  const thumb = document.createElement("div");
  thumb.className = "esportes-card-thumb";
  const img = document.createElement("img");
  img.src = thumbnailUrl(item.videoId);
  img.alt = "";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  thumb.append(img);
  const body = document.createElement("div");
  body.className = "esportes-card-body";
  const name = document.createElement("strong");
  name.textContent = item.name;
  const detail = document.createElement("span");
  detail.textContent = item.detail;
  body.append(badgeElement(statusFor(item), item.videoId), name, detail);
  const link = document.createElement("button");
  link.type = "button";
  link.className = "esportes-card-action";
  link.textContent = "Aguardando sinal";
  link.disabled = true;
  link.addEventListener("click", () => playAgendaVideo(item));
  card.append(thumb, body, link);
  return card;
}

// Cruza a agenda com o estado ao vivo da API: um vídeo agendado que entrou
// no ar vira AO VIVO no selo, sem depender só da data do JSON.
function updateHeroLive() {
  for (const badge of document.querySelectorAll(".esportes-badge[data-video-id]")) {
    badge.dataset.tone = badge.dataset.defaultTone;
    badge.textContent = badge.dataset.defaultBadge;
  }
  const byVideo = new Map();
  for (const channel of (lastData?.channels || [])) {
    const lives = Array.isArray(channel.lives) && channel.lives.length > 0 ? channel.lives : [channel];
    for (const live of lives) if (live?.videoId) byVideo.set(live.videoId, live);
  }
  for (const [id, info] of agendaStates) if (typeof info.live === "boolean") byVideo.set(id, info);
  for (const badge of document.querySelectorAll(".esportes-badge[data-video-id]")) {
    const info = byVideo.get(badge.dataset.videoId);
    const card = badge.closest("article");
    const button = card?.querySelector("button");
    const live = isConfirmedTvLive(info);
    if (button) {
      button.disabled = !live;
      button.textContent = live ? "▶ Assistir ao vivo" : "Aguardando sinal";
    }
    if (card && !live) card.hidden = info?.ended === true || badge.dataset.defaultTone === "aired";
    if (card && live) card.hidden = false;
    const label = card?.querySelector(".esportes-destaque-label");
    if (label) label.textContent = live ? "AGORA AO VIVO" : "PRÓXIMO JOGO";
    if (live) {
      badge.dataset.tone = "live";
      badge.textContent = info.viewers > 0 ? `AO VIVO · ${viewersFormat.format(info.viewers)} assistindo` : "AO VIVO";
    } else if (info?.upcoming) {
      badge.dataset.tone = "upcoming";
      const when = info.scheduledStartTime ? timeFormat.format(new Date(info.scheduledStartTime)) : "";
      badge.textContent = when ? `Em breve · ${when}` : "Em breve";
    }
  }
}

function renderTodayAgenda() {
  if (!agendaReady) return;
  const today = todayKey();
  const rows = agendaVideos.filter((item) => item.date === today &&
    item.videoId !== featuredVideoId && agendaStates.get(item.videoId)?.ended !== true);
  todayAgenda.replaceChildren(...rows.map((item) => {
    const row = document.createElement("li");
    const signal = agendaStates.get(item.videoId);
    const live = isConfirmedTvLive(signal);
    const label = live ? "Ao vivo" : signal?.live ? "Sinal indisponível no player" : "Programado";
    row.textContent = `${item.detail} · ${item.name} · ${label}`;
    if (live) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "esportes-card-action";
      button.textContent = "▶ Assistir ao vivo";
      button.setAttribute("aria-label", `Assistir ao vivo: ${item.detail}`);
      button.addEventListener("click", () => playAgendaVideo(item));
      row.append(" ", button);
    }
    return row;
  }));
  todayAgenda.hidden = rows.length === 0;
  todayEmpty.hidden = rows.length > 0;
  todayEmpty.textContent = featuredVideoId && agendaVideos.some((item) => item.date === today && item.videoId === featuredVideoId)
    ? "Nenhum outro evento programado para hoje."
    : "Nenhum evento programado confirmado para hoje.";
}

async function renderHero() {
  let data;
  try {
    data = await loadTransmissions();
  } catch {
    esportesAviso.hidden = false;
    esportesAviso.textContent = "Não foi possível carregar as transmissões de esporte agora.";
    todayEmpty.textContent = "A agenda de hoje não pôde ser carregada.";
    return;
  }
  const groups = new Map(data.groups.map((group) => [group.id, group.items]));
  const videos = (groups.get("transmissoes") || []).filter(isTvCandidate);
  agendaVideos = videos;
  agendaReady = true;
  renderTodayAgenda();
  const featuredItem = pickFeatured(videos);
  if (featuredItem) {
    esportesDestaque.hidden = false;
    esportesDestaque.replaceChildren(buildDestaque(featuredItem));
  }
  esportesLista.replaceChildren(...videos.filter((item) => item !== featuredItem).map(buildVideoCard));
  updateHeroLive();
  void refreshAgenda();
}

function showCard(card, info) {
  card.element.dataset.state = info.live === null ? "pending" : info.live ? "live" : info.upcoming ? "upcoming" : "offline";
  card.badge.hidden = info.live !== true;
  card.play.disabled = !isConfirmedTvLive(info);
  if (info.live === true) {
    const viewers = typeof info.viewers === "number" && info.viewers > 0
      ? ` · ${viewersFormat.format(info.viewers)} assistindo`
      : "";
    card.state.textContent = `AO VIVO${viewers}`;
    card.title.textContent = info.title || card.fallbackTitle;
    if (info.thumbnail) {
      card.thumb.innerHTML = "";
      const img = document.createElement("img");
      img.src = info.thumbnail;
      img.alt = "";
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      card.thumb.append(img);
    }
  } else if (info.upcoming) {
    const when = info.scheduledStartTime ? timeFormat.format(new Date(info.scheduledStartTime)) : "";
    card.state.textContent = when ? `Em breve · ${when}` : "Em breve";
    card.title.textContent = info.title || card.fallbackTitle;
  } else if (info.live === null) {
    card.state.textContent = "Verificação ao vivo pendente";
    card.title.textContent = card.fallbackTitle;
  } else {
    card.state.textContent = "Fora do ar no momento";
    card.title.textContent = card.fallbackTitle;
  }
}

// Um canal pode ter mais de uma live ao mesmo tempo. O cartão base mostra
// a primeira; cada live extra ganha um cartão clonado logo depois dele, com
// o próprio título, miniatura e botão — assim todas aparecem na grade e
// nenhuma fica escondida atrás da mais recente.
function liveEntries(info) {
  if (Array.isArray(info?.lives) && info.lives.length > 0) {
    return info.lives.filter((live) => live?.live === true);
  }
  return info?.live === true ? [info] : [];
}

function fillExtraCard(element, card, live) {
  element.dataset.state = "live";
  element.setAttribute("data-video-id", live.videoId);
  const state = element.querySelector("[data-state]");
  const title = element.querySelector("[data-title]");
  const badge = element.querySelector("[data-badge]");
  const thumb = element.querySelector(".bravatv-thumb");
  const play = element.querySelector("[data-play]");
  const viewers = typeof live.viewers === "number" && live.viewers > 0
    ? ` · ${viewersFormat.format(live.viewers)} assistindo`
    : "";
  if (state) state.textContent = `AO VIVO${viewers}`;
  if (title) title.textContent = live.title || card.fallbackTitle;
  if (badge) badge.hidden = false;
  if (thumb && live.thumbnail) {
    thumb.innerHTML = "";
    const img = document.createElement("img");
    img.src = live.thumbnail;
    img.alt = "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    thumb.append(img);
  }
  if (play) {
    play.addEventListener("click", () => {
      requestTvPlay({
        videoId: live.videoId,
        title: live.title || card.name,
        name: card.name,
        detail: live.title || card.name,
        embeddable: live.embeddable,
        liveOnly: true,
        category: card.category,
      });
    });
  }
}

function syncExtraLiveCards(card, lives) {
  const extras = lives.slice(1);
  const wanted = new Map(extras.map((live) => [live.videoId, live]));
  let previous = card.element;
  for (const element of Array.from(grid.querySelectorAll(`[data-extra-live="${card.id}"]`))) {
    const videoId = element.getAttribute("data-video-id");
    if (!wanted.has(videoId)) {
      element.remove();
      continue;
    }
    wanted.delete(videoId);
    previous.after(element);
    previous = element;
  }
  for (const live of extras) {
    if (!wanted.has(live.videoId)) continue;
    const element = card.element.cloneNode(true);
    element.setAttribute("data-extra-live", card.id);
    fillExtraCard(element, card, live);
    previous.after(element);
    previous = element;
  }
}

// O destaque virou vitrine: mostra o canal ao vivo (miniatura, título,
// audiência) e o botão abre a janela flutuante da barra. O vídeo nunca
// toca embutido aqui nem abre o YouTube.
let featuredInfo = null;

function showFeatured(card, info) {
  if (!isConfirmedTvLive(info)) return false;
  if (featuredVideoId === info.videoId) return true;
  featuredVideoId = info.videoId;
  featuredInfo = {
    videoId: info.videoId,
    title: info.title || card.name,
    name: card.name,
    detail: info.title || card.name,
    embeddable: info.embeddable,
    liveOnly: true,
    category: card.category,
  };
  liveHighlight.hidden = false;
  player.replaceChildren();
  if (info.thumbnail) {
    const img = document.createElement("img");
    img.src = info.thumbnail;
    img.alt = "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    player.append(img);
  } else {
    const empty = document.createElement("p");
    empty.className = "bravatv-player-empty";
    empty.textContent = card.name;
    player.append(empty);
  }
  playerTitle.textContent = info.title || card.name;
  playerMeta.textContent = ` · ${card.name}${info.viewers > 0 ? ` · ${viewersFormat.format(info.viewers)} assistindo` : ""}`;
  return true;
}

function hideFeatured() {
  featuredVideoId = null;
  featuredInfo = null;
  liveHighlight.hidden = true;
  player.replaceChildren();
  const empty = document.createElement("p");
  empty.className = "bravatv-player-empty";
  empty.textContent = "Nenhum canal ao vivo no momento.";
  player.append(empty);
}

function updateTopFeatured() {
  // Eventos da agenda ganham prioridade, mas só com confirmação da API.
  for (const item of agendaVideos) {
    const status = agendaStates.get(item.videoId);
    if (isConfirmedTvLive(status)) {
      showFeatured({ name: item.name, category: "esportes" }, {
        ...status, title: item.detail, thumbnail: thumbnailUrl(item.videoId),
      });
      renderTodayAgenda();
      return;
    }
  }
  const channelPick = (lastData?.channels || []).flatMap((channel) =>
    liveEntries(channel).map((info) => ({ channel, info })),
  ).sort((a, b) => (b.info.viewers || 0) - (a.info.viewers || 0))[0];
  if (channelPick) showFeatured(channelPick.channel, channelPick.info);
  else hideFeatured();
  renderTodayAgenda();
}

playerPlay.addEventListener("click", () => {
  if (featuredInfo) requestTvPlay(featuredInfo);
});

async function refresh(manual = false) {
  if (document.hidden && !manual) return;
  if (lastCheck > 0) void refreshAgenda();
  setStatus("Verificando quem está ao vivo…");
  let payload;
  try {
    const response = await fetch("/api/youtube-live", { headers: { accept: "application/json" } });
    payload = await response.json();
    if (!response.ok) throw Object.assign(new Error(payload?.message || "Falha na verificação"), { payload });
  } catch (error) {
    const pending = error?.payload?.error === "youtube_api_key_missing";
    for (const card of cards) {
      showCard(card, { live: pending ? null : false });
      syncExtraLiveCards(card, []);
    }
    lastData = null;
    updateTopFeatured();
    updateHeroLive();
    lastCheck = Date.now();
    applyFilter();
    if (pending) {
      setStatus("Verificação ao vivo pendente: falta configurar a chave da API do YouTube.", "warn");
    } else {
      setStatus("Não foi possível verificar quem está ao vivo agora. Toque em “Atualizar agora” para tentar de novo.", "warn");
    }
    return;
  }
  lastData = payload;
  lastCheck = Date.now();
  const byApiId = new Map((payload.channels || []).map((channel) => [channel.id, channel]));
  let liveCount = 0;
  for (const card of cards) {
    const info = byApiId.get(card.id);
    if (!info) {
      showCard(card, { live: false });
      syncExtraLiveCards(card, []);
      continue;
    }
    showCard(card, info);
    const lives = liveEntries(info);
    syncExtraLiveCards(card, lives);
    liveCount += lives.length;
  }
  // Ordena os ao vivo primeiro dentro da grade, com as lives extras de um
  // canal logo depois do cartão base dele.
  const ordered = [];
  const liveCards = cards.filter((card) => card.element.dataset.state === "live");
  const otherCards = cards.filter((card) => card.element.dataset.state !== "live");
  for (const card of [...liveCards, ...otherCards]) {
    ordered.push(card.element);
    for (const extra of grid.querySelectorAll(`[data-extra-live="${card.id}"]`)) ordered.push(extra);
  }
  for (const element of ordered) grid.append(element);
  updateTopFeatured();
  updateHeroLive();
  const updated = payload.updatedAt ? clockFormat.format(new Date(payload.updatedAt)) : null;
  setStatus(
    liveCount > 0
      ? `${liveCount} ${liveCount === 1 ? "transmissão está" : "transmissões estão"} ao vivo agora${updated ? ` · atualizado às ${updated}` : ""}.`
      : `Nenhum canal ao vivo no momento${updated ? ` · verificado às ${updated}` : ""}.`,
    liveCount > 0 ? "live" : "",
  );
  applyFilter();
}

for (const card of cards) {
  card.play.addEventListener("click", () => {
    const info = lastData?.channels?.find((channel) => channel.id === card.id);
    if (isConfirmedTvLive(info)) {
      // Ao vivo: abre a janela flutuante da barra. Sem incorporação, a
      // janela mostra a mensagem em vez de qualquer link externo.
      requestTvPlay({
        videoId: info.videoId,
        title: info.title || card.name,
        name: card.name,
        detail: info.title || card.name,
        embeddable: info.embeddable,
        liveOnly: true,
        category: card.category,
      });
      return;
    }
    if (info?.live) {
      setStatus(`${card.name} está ao vivo, mas não foi possível carregar a transmissão agora.`, "warn");
      return;
    }
    if (info && info.live !== null) {
      setStatus(`${card.name} está fora do ar no momento.`);
      return;
    }
    setStatus("Verificação ao vivo pendente. Toque em “Atualizar agora” para tentar de novo.", "warn");
  });
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && Date.now() - lastCheck >= REFRESH_MS) void refresh();
});
setInterval(() => void refresh(), REFRESH_MS);
void renderHero();
void refresh();
