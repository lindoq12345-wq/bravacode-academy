import { bindNavigation } from "./navigation.js?v=radar-nav1";
import { bindTheme } from "./theme.js?v=2";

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
const playerLink = featured.querySelector("[data-player-link]");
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

function channelUrl(handle) {
  return `https://www.youtube.com/@${handle}`;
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

function loadFeatured(card, info) {
  if (!info || !info.live || !info.embeddable || !VIDEO_ID.test(info.videoId || "")) return false;
  if (featuredVideoId === info.videoId) return true;
  featuredVideoId = info.videoId;
  featured.hidden = false;
  player.replaceChildren();
  const frame = document.createElement("iframe");
  frame.title = `${info.title || card.name} — ${card.name} ao vivo`;
  frame.src = `https://www.youtube-nocookie.com/embed/${info.videoId}?rel=0&playsinline=1`;
  frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  player.append(frame);
  playerTitle.textContent = info.title || card.name;
  playerMeta.textContent = ` · ${card.name}${info.viewers > 0 ? ` · ${viewersFormat.format(info.viewers)} assistindo` : ""}`;
  playerLink.href = `https://www.youtube.com/watch?v=${info.videoId}`;
  return true;
}

function hideFeatured() {
  featuredVideoId = null;
  featured.hidden = true;
  player.replaceChildren();
  const empty = document.createElement("p");
  empty.className = "bravatv-player-empty";
  empty.textContent = "Nenhum canal ao vivo no momento.";
  player.append(empty);
}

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
      setStatus("Verificação ao vivo pendente: falta configurar a chave da API do YouTube. Os canais abaixo abrem direto no YouTube.", "warn");
    } else {
      setStatus("Não foi possível verificar quem está ao vivo agora. Toque em “Atualizar agora” para tentar de novo.", "warn");
    }
    return;
  }
  lastData = payload;
  lastCheck = Date.now();
  const byApiId = new Map((payload.channels || []).map((channel) => [channel.id, channel]));
  let liveCount = 0;
  let featuredShown = false;
  for (const card of cards) {
    const info = byApiId.get(card.id);
    if (!info) {
      showCard(card, { live: false });
      continue;
    }
    showCard(card, info);
    if (info.live) {
      liveCount += 1;
      if (!featuredShown && loadFeatured(card, info)) featuredShown = true;
    }
  }
  // Ordena os ao vivo primeiro dentro da grade.
  const liveCards = cards.filter((card) => card.element.dataset.state === "live");
  const otherCards = cards.filter((card) => card.element.dataset.state !== "live");
  for (const card of [...liveCards, ...otherCards]) grid.append(card.element);
  if (!featuredShown) hideFeatured();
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
    if (info?.live && info.embeddable && loadFeatured(card, info)) {
      featured.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (info?.live && !info.embeddable) {
      setStatus(`${card.name} está ao vivo, mas a transmissão só abre no YouTube. Use o link “Abrir no YouTube” no cartão do canal.`, "warn");
      return;
    }
    if (info && info.live !== null) {
      setStatus(`${card.name} está fora do ar no momento. Abra o canal no YouTube para ver a programação.`);
      return;
    }
    window.open(channelUrl(card.handle), "_blank", "noopener");
  });
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && Date.now() - lastCheck >= REFRESH_MS) void refresh();
});
setInterval(() => void refresh(), REFRESH_MS);
void refresh();
