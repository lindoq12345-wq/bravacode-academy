import { bindNavigation } from "./navigation.js?v=radar-nav1";
import { bindTheme } from "./theme.js?v=2";
import {
  formatDateShort,
  loadTransmissions,
  pickFeatured,
  statusFor,
  thumbnailUrl,
} from "./bravatv-esportes.js?v=1";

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

function setStatus(message, tone = "") {
  statusLine.textContent = message;
  if (tone) statusLine.dataset.tone = tone;
  else delete statusLine.dataset.tone;
}

// Tudo toca DENTRO da barra flutuante: a hero e os cartões pedem o
// playback à barra (brava-tv-esporte.js) por evento. Nada abre o YouTube.
function requestTvPlay(detail) {
  if (!document.querySelector("#radio-brava")) {
    setStatus("A barra Brava TV não carregou nesta página. Recarregue e tente de novo.", "warn");
    return;
  }
  window.dispatchEvent(new CustomEvent("brava-tv:play", { detail }));
}

function requestTvRadio(detail) {
  if (!document.querySelector("#radio-brava")) {
    setStatus("A barra Brava TV não carregou nesta página. Recarregue e tente de novo.", "warn");
    return;
  }
  window.dispatchEvent(new CustomEvent("brava-tv:radio", { detail }));
}

function applyFilter() {
  let visibleLive = 0;
  let visibleTotal = 0;
  for (const card of cards) {
    const visible = currentFilter === "todos" || card.category === currentFilter;
    card.element.hidden = !visible;
    if (!visible) continue;
    visibleTotal += 1;
    if (card.element.dataset.state === "live") visibleLive += 1;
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
// do painel Brava TV da barra flutuante.
const esportesDestaque = document.getElementById("esportes-destaque");
const esportesLista = document.getElementById("esportes-lista");
const esportesRadios = document.getElementById("esportes-radios-go");
const esportesAviso = document.getElementById("esportes-aviso");
let heroFeaturedId = null;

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
  link.textContent = "▶ Assistir";
  link.addEventListener("click", () => requestTvPlay({
    videoId: item.videoId, title: item.detail, name: item.name, detail: item.detail,
  }));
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
  link.textContent = "▶ Assistir";
  link.addEventListener("click", () => requestTvPlay({
    videoId: item.videoId, title: item.detail, name: item.name, detail: item.detail,
  }));
  card.append(thumb, body, link);
  return card;
}

function buildRadioCard(item) {
  const card = document.createElement("div");
  card.className = "esportes-radio";
  const name = document.createElement("strong");
  name.textContent = item.name;
  const detail = document.createElement("span");
  detail.textContent = item.detail;
  const badge = badgeElement({ key: "radio", badge: "Áudio ao vivo" });
  // As rádios também tocam dentro da barra: o botão pede à barra para
  // tocar a estação (o painel abre mostrando o áudio).
  const listen = document.createElement("button");
  listen.type = "button";
  listen.className = "esportes-cta";
  listen.textContent = "▶ Ouvir na barra";
  listen.addEventListener("click", () => requestTvRadio({
    streamUrl: item.streamUrl, name: item.name, detail: item.detail,
  }));
  card.append(badge, name, detail, listen);
  return card;
}

// Cruza a agenda com o estado ao vivo da API: um vídeo agendado que entrou
// no ar vira AO VIVO no selo, sem depender só da data do JSON.
function updateHeroLive() {
  for (const badge of document.querySelectorAll(".esportes-badge[data-video-id]")) {
    badge.dataset.tone = badge.dataset.defaultTone;
    badge.textContent = badge.dataset.defaultBadge;
  }
  const cta = esportesDestaque.querySelector(".esportes-cta");
  if (cta) cta.textContent = "▶ Assistir";
  if (!lastData?.channels) return;
  const byVideo = new Map(lastData.channels.filter((c) => c.videoId).map((c) => [c.videoId, c]));
  for (const badge of document.querySelectorAll(".esportes-badge[data-video-id]")) {
    const info = byVideo.get(badge.dataset.videoId);
    if (!info) continue;
    if (info.live) {
      badge.dataset.tone = "live";
      badge.textContent = info.viewers > 0
        ? `AO VIVO · ${viewersFormat.format(info.viewers)} assistindo`
        : "AO VIVO";
      if (badge.dataset.videoId === heroFeaturedId && cta) cta.textContent = "▶ Assistir ao vivo";
    } else if (info.upcoming) {
      badge.dataset.tone = "upcoming";
      const when = info.scheduledStartTime ? timeFormat.format(new Date(info.scheduledStartTime)) : "";
      badge.textContent = when ? `Em breve · ${when}` : "Em breve";
    }
  }
}

async function renderHero() {
  let data;
  try {
    data = await loadTransmissions();
  } catch {
    esportesAviso.hidden = false;
    esportesAviso.textContent = "Não foi possível carregar as transmissões de esporte agora.";
    return;
  }
  const groups = new Map(data.groups.map((group) => [group.id, group.items]));
  const videos = groups.get("transmissoes") || [];
  const featuredItem = pickFeatured(videos);
  heroFeaturedId = featuredItem?.videoId || null;
  if (featuredItem) {
    esportesDestaque.hidden = false;
    esportesDestaque.replaceChildren(buildDestaque(featuredItem));
  }
  esportesLista.replaceChildren(...videos.filter((item) => item !== featuredItem).map(buildVideoCard));
  const radios = (groups.get("radios-go") || []).filter((item) => item.type === "audio");
  esportesRadios.replaceChildren(...radios.map(buildRadioCard));
  updateHeroLive();
}

function showCard(card, info) {
  card.element.dataset.state = info.live === null ? "pending" : info.live ? "live" : info.upcoming ? "upcoming" : "offline";
  card.badge.hidden = info.live !== true;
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

// O destaque virou vitrine: mostra o canal ao vivo (miniatura, título,
// audiência) e o botão abre a janela flutuante da barra. O vídeo nunca
// toca embutido aqui nem abre o YouTube.
let featuredInfo = null;

function showFeatured(card, info) {
  if (!info || !info.live || !VIDEO_ID.test(info.videoId || "")) return false;
  if (featuredVideoId === info.videoId) return true;
  featuredVideoId = info.videoId;
  featuredInfo = {
    videoId: info.videoId,
    title: info.title || card.name,
    name: card.name,
    detail: info.title || card.name,
    embeddable: info.embeddable,
  };
  featured.hidden = false;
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
  featured.hidden = true;
  player.replaceChildren();
  const empty = document.createElement("p");
  empty.className = "bravatv-player-empty";
  empty.textContent = "Nenhum canal ao vivo no momento.";
  player.append(empty);
}

playerPlay.addEventListener("click", () => {
  if (featuredInfo) requestTvPlay(featuredInfo);
});

async function refresh(manual = false) {
  if (document.hidden && !manual) return;
  setStatus("Verificando quem está ao vivo…");
  let payload;
  try {
    const response = await fetch("/api/youtube-live", { headers: { accept: "application/json" } });
    payload = await response.json();
    if (!response.ok) throw Object.assign(new Error(payload?.message || "Falha na verificação"), { payload });
  } catch (error) {
    const pending = error?.payload?.error === "youtube_api_key_missing";
    for (const card of cards) showCard(card, { live: pending ? null : false });
    hideFeatured();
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
  const liveChannels = [];
  for (const card of cards) {
    const info = byApiId.get(card.id);
    if (!info) {
      showCard(card, { live: false });
      continue;
    }
    showCard(card, info);
    if (info.live) {
      liveCount += 1;
      liveChannels.push({ card, info });
    }
  }
  // Ordena os ao vivo primeiro dentro da grade.
  const liveCards = cards.filter((card) => card.element.dataset.state === "live");
  const otherCards = cards.filter((card) => card.element.dataset.state !== "live");
  for (const card of [...liveCards, ...otherCards]) grid.append(card.element);
  // Vitrine: prefere um ao vivo incorporável; sem ele, o primeiro ao vivo
  // (o botão dele mostra a mensagem de não incorporável na janela).
  const featuredPick = liveChannels.find(({ info }) => info.embeddable && VIDEO_ID.test(info.videoId || ""))
    || liveChannels[0];
  if (featuredPick) showFeatured(featuredPick.card, featuredPick.info);
  else hideFeatured();
  updateHeroLive();
  const updated = payload.updatedAt ? clockFormat.format(new Date(payload.updatedAt)) : null;
  setStatus(
    liveCount > 0
      ? `${liveCount} ${liveCount === 1 ? "canal está" : "canais estão"} ao vivo agora${updated ? ` · atualizado às ${updated}` : ""}.`
      : `Nenhum canal ao vivo no momento${updated ? ` · verificado às ${updated}` : ""}.`,
    liveCount > 0 ? "live" : "",
  );
  applyFilter();
}

for (const card of cards) {
  card.play.addEventListener("click", () => {
    const info = lastData?.channels?.find((channel) => channel.id === card.id);
    if (info?.live && VIDEO_ID.test(info.videoId || "")) {
      // Ao vivo: abre a janela flutuante da barra. Sem incorporação, a
      // janela mostra a mensagem em vez de qualquer link externo.
      requestTvPlay({
        videoId: info.videoId,
        title: info.title || card.name,
        name: card.name,
        detail: info.title || card.name,
        embeddable: info.embeddable,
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
