import { safeTeamLogo } from "./radar-escudos.js?v=1";

const matchPath = /^\/football\/match\/[a-z0-9-]+\/([a-z0-9]{8,32})\/$/;
const matchId = /^[a-z0-9]{8,32}$/;
const live = new Set(["live", "in_play", "halftime", "extra_time", "penalties"]);
const text = (v) => typeof v === "string" ? v.trim().slice(0, 100) : "";
const competitions = {
  "brazilian-cup": "Copa do Brasil",
  "brazilian-serie-a": "Brasileirão Série A",
  "brazilian-serie-b": "Brasileirão Série B",
  "brazilian-campeonato-paulista-a1": "Paulistão",
  "fifa-intercontinental-cup": "Copa Intercontinental da FIFA",
};
const labels = {
  goal: "Gol", "penalty goal": "Gol de pênalti", "own goal": "Gol contra",
  "missed penalty": "Pênalti perdido", "yellow card": "Cartão amarelo",
  "red card": "Cartão vermelho", "yellow-red card": "Segundo amarelo", substitution: "Substituição", var: "VAR",
};

function number(v, max) {
  if (typeof v !== "number" && (typeof v !== "string" || !/^\d+$/.test(v))) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
}

export function normalizeMatch(raw, now = Date.now()) {
  if (!raw || typeof raw !== "object") return null;
  const id = matchPath.exec(typeof raw.url === "string" ? raw.url.slice(0, 350) : "")?.[1] || (matchId.test(text(raw.id)) ? raw.id : "");
  const home = text(raw.home), away = text(raw.away), time = Date.parse(text(raw.time));
  const status = text(raw.status).toLowerCase();
  if (!id || !home || !away || !Number.isFinite(time)) return null;
  const homeScore = number(raw.home_score, 99), awayScore = number(raw.away_score, 99);
  return {
    id, home, away, time, status, homeScore, awayScore,
    homeLogo: safeTeamLogo(raw.home_logo), awayLogo: safeTeamLogo(raw.away_logo),
    minute: number(raw.live_minute, 180),
    competition: competitions[text(raw.competition_slug)] || text(raw.competition),
    isBrazil: raw.country_slug === "brazil",
    isLive: (live.has(status) || /^\d+(?:\+\d+)?['′]$/.test(text(raw.status_text))) && time <= now + 5*60000 && time > now - 5*3600000,
    isFinished: status === "finished",
    isUpcoming: status === "upcoming" && time >= now,
  };
}

export function normalizeEvents(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 250).flatMap(item => {
    if (!item || typeof item !== "object") return [];
    const minute = number(item.time, 180);
    const kind = labels[text(item.type).toLowerCase()] || (item.is_goal === true ? "Gol" : item.is_sub === true ? "Substituição" : "");
    if (minute === null || !kind) return [];
    const added = number(item.added_time ?? item.injury_time, 30);
    const entering = text(item.player_in), leaving = text(item.player_out);
    const details = kind === "Substituição" && entering && leaving ? `Entra ${entering}; sai ${leaving}` : text(item.player);
    return [{ minute, added, kind, details, side: ["home","away"].includes(item.side) ? item.side : "" }];
  }).sort((a,b) => b.minute - a.minute || (b.added ?? 0) - (a.added ?? 0));
}

export function normalizeList(raw, now = Date.now()) {
  const byId = new Map();
  for (const row of Array.isArray(raw) ? raw.slice(0, 100) : []) {
    const m = normalizeMatch(row, now);
    if (m && !byId.has(m.id)) byId.set(m.id, m);
  }
  return [...byId.values()];
}

export function isFresh(timestamp, now = Date.now()) {
  const generated = Date.parse(text(timestamp));
  return Number.isFinite(generated) && generated <= now + 60000 && now - generated <= 5*60000;
}
