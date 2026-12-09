import { isFresh, normalizeEvents, normalizeList, normalizeMatch } from "./radar-placar-data.js?v=times1";

import { matchTeams } from "./radar-escudos.js?v=1";

const base = "https://sportscore.com/api/widget/";
const $ = (id) => document.getElementById(id);
const liveList = $("sports-live-matches"), liveInfo = $("sports-live-info");
const schedule = $("sports-agenda-matches"), scheduleInfo = $("sports-agenda-info");
const timeline = $("sports-event-list"), eventInfo = $("sports-event-info");
const matchTitle = $("sports-event-match"), teamSelect = $("sports-team");
const teams = new Set([...teamSelect.options].map(o => o.value));
const timeFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const minute = 60_000;
const requests = new Map();
let selected = null, timelineIsLive = false, detailRevision = 0, teamRevision = 0;
let agendaMode = "next", agendaItems = [];
let liveBusy = false, lastLiveRequest = 0, lastDetailRequest = 0, lastAgendaRequest = 0;

function el(tag, value, css = "") {
  const element = document.createElement(tag);
  element.textContent = value;
  if (css) element.className = css;
  return element;
}

export async function request(endpoint, query) {
  const url = new URL(endpoint + "/", base);
  url.search = new URLSearchParams({ sport: "football", ...query, src: "bravacode-academy.vercel.app" });
  const key = url.href, now = Date.now();
  const cached = requests.get(key);
  if (cached && now < cached.until) return cached.promise;
  const promise = fetch(url, {
    credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(10000),
  }).then(response => {
    if (!response.ok) throw new Error("Fonte esportiva indisponível");
    return response.json();
  }).catch(error => {
    if (requests.get(key)?.promise === promise) requests.delete(key);
    throw error;
  });
  if (requests.size > 64) requests.delete(requests.keys().next().value);
  requests.set(key, { promise, until: now + minute });
  return promise;
}

function summary(m) {
  return `${m.home} × ${m.away}`;
}

function badge(m) {
  if (m.isLive) return m.minute === null ? "Ao vivo" : `Ao vivo · ${m.minute}′`;
  if (m.isFinished) return "Encerrado";
  if (m.isUpcoming) return timeFormat.format(m.time);
  return "Status não confirmado";
}

function matchCard(match, mode) {
  const item = el("li", "", "sports-live-card");
  const score = (match.isLive || match.isFinished) && match.homeScore !== null && match.awayScore !== null ?
    `${match.homeScore} × ${match.awayScore}` : "×";
  item.append(el("p", `${match.competition || "Futebol"} · ${badge(match)}`, "sports-match-meta"),
    matchTeams(match.home,match.away,score,match.homeLogo,match.awayLogo));
  const b = el("button", mode === "schedule" ? "Ver detalhes" : "Ver lances", "sports-button sports-button-quiet");
  b.type = "button";
  b.setAttribute("aria-label", `${b.textContent}: ${summary(match)}`);
  b.addEventListener("click", () => selectMatch(match, true));
  item.append(b);
  return item;
}

async function refreshLive() {
  if (liveBusy || Date.now() - lastLiveRequest < minute) return;
  lastLiveRequest = Date.now();
  liveBusy = true;
  try {
    const data = await request("matches", { limit: "50" });
    const now = Date.now();
    const matches = normalizeList(data.matches, now);
    const isRecent = isFresh(data.updated, now);
    const liveMatches = isRecent ? matches.filter(m => m.isLive) : [];
    const order = (a,b) => Number(b.isBrazil) - Number(a.isBrazil) || b.time - a.time;
    const active = liveMatches.sort(order).slice(0, 8);
    const recent = matches.filter(m => m.isFinished && m.isBrazil && m.time <= now && m.time > now - 48*3600000).sort(order).slice(0, 6);
    const list = active.length ? active : recent;
    const signature = JSON.stringify(list);
    if (liveList.dataset.rendered !== signature) {
      liveList.replaceChildren(...list.map(m => matchCard(m, "live")));
      liveList.dataset.rendered = signature;
    }
    liveInfo.textContent = active.length ? "Jogos em andamento no feed, com preferência para o Brasil." :
      !isRecent ? "A fonte não confirmou dados em tempo real agora. A lista mostra apenas resultados disponíveis." :
        recent.length ? "Nenhum jogo ao vivo no feed agora. Veja resultados recentes do futebol brasileiro." : "Nenhum jogo ao vivo no feed agora. Confira a agenda abaixo.";
    if (!selected && list.length) selectMatch(list[0], false);
  } catch {
    liveInfo.textContent = liveList.childElementCount ?
      "Não foi possível atualizar. A lista abaixo é da última consulta." : "O painel ao vivo está indisponível agora. Os placares por campeonato continuam abaixo.";
  } finally {
    liveBusy = false;
  }
}

function renderAgenda() {
  const finished = agendaMode === "finished";
  const list = agendaItems.filter(m => finished ? m.isFinished && m.time <= Date.now() : m.isUpcoming)
    .sort((a,b) => finished ? b.time - a.time : a.time - b.time).slice(0,8);
  schedule.replaceChildren(...list.map(m => matchCard(m,"schedule")));
  scheduleInfo.textContent = list.length ? finished ? "Resultados disponíveis na fonte." : "Horários de Brasília. A programação pode mudar." :
    finished ? "Nenhum resultado recente disponível para este clube." : "A fonte ainda não informou próximos jogos para este clube.";
}

for (const control of document.querySelectorAll("[data-agenda-mode]")) {
  control.addEventListener("click",()=>{
    agendaMode = control.dataset.agendaMode;
    for (const item of document.querySelectorAll("[data-agenda-mode]")) {
      item.setAttribute("aria-pressed", String(control === item));
    }
    renderAgenda();
  });
}

async function refreshAgenda() {
  const slug = teamSelect.value;
  if (!teams.has(slug)) return;
  const revision = ++teamRevision;
  lastAgendaRequest = Date.now();
  if (schedule.dataset.slug !== slug) {
    agendaItems = [];
    schedule.replaceChildren();
    schedule.dataset.slug = slug;
    scheduleInfo.textContent = "Buscando os próximos jogos…";
  }
  try {
    const data = await request("team", { slug, limit: "15" });
    if (revision !== teamRevision) return;
    if (data.team?.slug !== slug) throw new Error("Clube não confirmado");
    agendaItems = normalizeList(data.matches);
    renderAgenda();
    if (!selected) {
      const last = normalizeList(data.matches).filter(m => m.isFinished && m.time <= Date.now()).sort((a,b) => b.time - a.time)[0];
      if (last) selectMatch(last, false);
    }
  } catch {
    if (revision === teamRevision) scheduleInfo.textContent = schedule.childElementCount ?
      "Não foi possível atualizar a agenda. Mostrando a última consulta." :
      "Não consegui carregar a agenda deste clube. Use o calendário alternativo abaixo.";
  }
}

function selectMatch(match, focus) {
  selected = match;
  timelineIsLive = match.isLive;
  lastDetailRequest = 0;
  matchTitle.replaceChildren(matchTeams(match.home,match.away,"×",match.homeLogo,match.awayLogo));
  timeline.replaceChildren();
  eventInfo.textContent = "Buscando os eventos da partida…";
  if (focus) $("sports-event-title").focus();
  void refreshDetail();
}

async function refreshDetail() {
  if (!selected || Date.now() - lastDetailRequest < minute) return;
  const revision = ++detailRevision;
  const chosen = selected;
  lastDetailRequest = Date.now();
  try {
    const data = await request("match", { id: chosen.id });
    if (revision !== detailRevision) return;
    const match = normalizeMatch(data.match);
    if (!match || match.id !== chosen.id) throw new Error("Partida não confirmada");
    const fresh = isFresh(data.updated);
    timelineIsLive = match.isLive;
    selected = match;
    const events = normalizeEvents(data.match.incidents);
    timeline.replaceChildren(...events.map(({minute: min, added, kind, details, side}) => {
      const item = el("li", "", "sports-event");
      const stamp = added ? `${min}+${added}′` : `${min}′`;
      const team = side === "home" ? match.home : side === "away" ? match.away : "";
      item.append(el("span", stamp, "sports-event-minute"),
        el("span", [kind, details, team].filter(Boolean).join(" · ")));
      return item;
    }));
    const confirmedStatus = match.isLive && !fresh ? "Status ao vivo não confirmado" : badge(match);
    eventInfo.textContent = events.length ? `${confirmedStatus}. Eventos informados pela fonte.` :
      match.isUpcoming ? "A partida ainda não começou." : `${confirmedStatus}. A fonte não registrou lances para esta partida.`;
  } catch {
    if (revision === detailRevision) eventInfo.textContent = timeline.childElementCount ?
      "Não foi possível atualizar os lances. Mostrando a última consulta." : "Os lances desta partida não estão disponíveis agora.";
  }
}

// Os clubes adicionais vêm das tabelas da fonte ou de um resultado brasileiro validado.
export function addAgendaClub(slug, label, select = false) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 90 || !label) return;
  if (!teams.has(slug)) {
    teams.add(slug);
    const option = el("option", label);
    option.value = slug;
    teamSelect.append(option);
  }
  if (select) {
    teamSelect.value = slug;
    void refreshAgenda();
  }
}

teamSelect.addEventListener("change", refreshAgenda);
void refreshLive();
void refreshAgenda();
function tick() {
  if (document.hidden) return;
  const now = Date.now();
  void refreshLive();
  if (timelineIsLive || (selected?.status === "upcoming" && Math.abs(now - selected.time) < 3*3600000)) {
    void refreshDetail();
  }
  if (now - lastAgendaRequest >= 10*minute) void refreshAgenda();
}

setInterval(tick, minute);
document.addEventListener("visibilitychange", tick);
