import { loadSupabaseConfig, supabaseConfig } from "./config.js?v=0.4.0-pix2";

const sdkUrl = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm";
const channelUrl = "https://whatsapp.com/channel/0029Vb9PLQ67oQhaq3gmED41";
const byId = (id) => document.getElementById(id);
const connectionLabel = byId("connection-label");
const updatedLabel = byId("updated-label");
const editorStatus = byId("editor-status");
let db = null;
let matches = [];
let updates = [];
let radios = [];
let selectedMatchId = "";
let publicChannel = null;
let refreshTimer = null;
let currentEditor = null;

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

function formatDate(value, options = {}) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Horário a confirmar";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
    ...options,
  }).format(date).replace(" de ", " ");
}

function statusText(status) {
  return ({ live: "Ao vivo", scheduled: "Agendado", finished: "Encerrado" })[status] || "Acompanhe";
}

function matchName(match) {
  return `${match.home_team} × ${match.away_team}`;
}

function renderMatches() {
  const live = matches.filter((match) => match.status === "live");
  const liveRoot = byId("live-matches");
  byId("live-empty").hidden = live.length > 0;
  liveRoot.innerHTML = live.map((match) => `
    <button class="sports-match-card is-live${selectedMatchId === match.id ? " is-selected" : ""}" type="button" data-match-id="${escapeHtml(match.id)}" aria-pressed="${selectedMatchId === match.id}">
      <span class="sports-match-meta"><span class="sports-live-pill"><i aria-hidden="true"></i> AO VIVO</span><span>${escapeHtml(match.sport)} · ${escapeHtml(match.competition)}</span></span>
      <span class="sports-scoreboard"><span class="sports-team">${escapeHtml(match.home_team)}</span><span class="sports-score">${Number(match.home_score)} <b>:</b> ${Number(match.away_score)}</span><span class="sports-team sports-team-away">${escapeHtml(match.away_team)}</span></span>
      <span class="sports-match-foot"><span>${escapeHtml(formatDate(match.starts_at, { day: undefined, month: undefined }))}</span><span>Acompanhar lances <b aria-hidden="true">›</b></span></span>
    </button>`).join("");

  liveRoot.querySelectorAll("[data-match-id]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedMatchId = button.dataset.matchId;
      renderMatches();
      renderTimeline();
    });
  });

  if (!matches.some((match) => match.id === selectedMatchId)) {
    selectedMatchId = live[0]?.id || "";
  }
  liveRoot.querySelectorAll("[data-match-id]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.matchId === selectedMatchId));
  });
}

function renderSchedule() {
  const upcoming = matches
    .filter((match) => match.status === "scheduled")
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
    .slice(0, 8);
  byId("schedule-empty").hidden = upcoming.length > 0;
  byId("schedule-list").innerHTML = upcoming.map((match) => `
    <article class="sports-schedule-item">
      <time datetime="${escapeHtml(match.starts_at)}">${escapeHtml(formatDate(match.starts_at))}</time>
      <p>${escapeHtml(match.sport)} · ${escapeHtml(match.competition)}</p>
      <strong>${escapeHtml(match.home_team)} <span>×</span> ${escapeHtml(match.away_team)}</strong>
    </article>`).join("");
}

function renderTimeline() {
  const match = matches.find((item) => item.id === selectedMatchId);
  const list = updates
    .filter((item) => !match || item.match_id === match.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  byId("timeline-match-label").textContent = match
    ? `${matchName(match)} · ${match.competition}`
    : "Selecione um jogo ao vivo para acompanhar os lances.";
  byId("timeline-empty").hidden = list.length > 0;
  byId("timeline-list").innerHTML = list.slice(0, 40).map((item) => `
    <li class="sports-timeline-item sports-timeline-${escapeHtml(item.kind)}">
      <time datetime="${escapeHtml(item.created_at)}">${escapeHtml(item.minute || formatDate(item.created_at, { year: undefined, day: undefined, month: undefined }))}</time>
      <div><span>${escapeHtml(({ score: "Placar", card: "Cartão", substitution: "Substituição", status: "Jogo", commentary: "Lance" })[item.kind] || "Lance")}</span><p>${escapeHtml(item.body)}</p></div>
    </li>`).join("");
}

function renderRadios() {
  const groups = [...matches]
    .map((match) => ({ match, stations: radios.filter((radio) => radio.match_id === match.id) }))
    .filter((group) => group.stations.length)
    .sort((a, b) => ({ live: 0, scheduled: 1, finished: 2 }[a.match.status] ?? 3) - ({ live: 0, scheduled: 1, finished: 2 }[b.match.status] ?? 3));
  byId("radio-empty").hidden = groups.length > 0;
  byId("radio-list").innerHTML = groups.map(({ match, stations }) => `
    <article class="sports-radio-group">
      <div class="sports-radio-match"><span>${escapeHtml(match.sport)} · ${escapeHtml(match.competition)} · ${escapeHtml(statusText(match.status))}</span><strong>${escapeHtml(matchName(match))}</strong></div>
      <div class="sports-radio-links">${stations.map((station) => `
        <a class="sports-radio-card" href="${escapeHtml(station.broadcast_url)}" target="_blank" rel="noopener noreferrer">
          <span class="sports-radio-icon" aria-hidden="true">◖))</span><span><strong>${escapeHtml(station.station_name)}</strong><small>Ouvir transmissão ↗</small></span>
        </a>`).join("")}</div>
    </article>`).join("");
}

function renderEditorMatchOptions() {
  const options = matches.map((match) => `<option value="${escapeHtml(match.id)}">${escapeHtml(matchName(match))} · ${escapeHtml(statusText(match.status))}</option>`).join("");
  document.querySelectorAll(".editor-match-select, #editor-match-select").forEach((select) => {
    const previous = select.value;
    select.innerHTML = options || '<option value="">Publique um jogo primeiro</option>';
    if (matches.some((match) => match.id === previous)) select.value = previous;
  });
}

function render() {
  renderMatches();
  renderSchedule();
  renderTimeline();
  renderRadios();
  renderEditorMatchOptions();
  updatedLabel.textContent = matches.length ? `Atualizado ${formatDate(new Date(), { year: undefined })}` : "";
}

async function getClient() {
  if (db) return db;
  await loadSupabaseConfig();
  const { url, publishableKey } = supabaseConfig;
  if (!/^https:\/\/[a-z0-9.-]+(?::\d+)?\/?$/i.test(url) || !/^sb_publishable_[\w-]+$/.test(publishableKey)) {
    throw new Error("A conexão do Radar ao vivo ainda não está configurada.");
  }
  const { createClient } = await import(sdkUrl);
  db = createClient(url, publishableKey);
  return db;
}

async function refreshData({ quiet = false } = {}) {
  if (!db) await getClient();
  const [matchesResult, updatesResult, radiosResult] = await Promise.all([
    db.from("sports_matches")
      .select("id,sport,competition,home_team,away_team,home_score,away_score,starts_at,status,is_published,created_at,updated_at")
      .eq("is_published", true)
      .order("starts_at", { ascending: true }),
    db.from("sports_live_updates")
      .select("id,match_id,kind,minute,body,created_at")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(120),
    db.from("sports_match_radios")
      .select("id,match_id,station_name,broadcast_url,is_published,created_at")
      .eq("is_published", true)
      .order("station_name", { ascending: true }),
  ]);
  if (matchesResult.error) throw matchesResult.error;
  if (updatesResult.error) throw updatesResult.error;
  if (radiosResult.error) throw radiosResult.error;
  matches = matchesResult.data || [];
  updates = updatesResult.data || [];
  radios = radiosResult.data || [];
  render();
  if (!quiet) connectionLabel.textContent = publicChannel ? "Conectado · recebendo atualizações ao vivo" : "Dados atualizados · conectando ao vivo";
}

function showEditorMessage(message, error = false) {
  if (!editorStatus) return;
  editorStatus.textContent = message;
  editorStatus.classList.toggle("is-error", error);
}

async function checkEditor(user) {
  currentEditor = null;
  byId("editor-workspace").hidden = true;
  byId("editor-login").hidden = false;
  if (!user) {
    showEditorMessage("Entre com a conta autorizada da equipe Radar.");
    return;
  }
  try {
    const { data, error } = await db.from("sports_live_editors").select("user_id").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
    if (!data) {
      showEditorMessage("Esta conta ainda não tem permissão de publicação no Radar do Esporte.", true);
      return;
    }
    currentEditor = user;
    byId("editor-login").hidden = true;
    byId("editor-workspace").hidden = false;
    byId("editor-welcome").textContent = `Sessão editorial ativa: ${user.email || "conta Lindoq no Radar"}`;
    showEditorMessage("");
    renderEditorMatchOptions();
  } catch (error) {
    showEditorMessage(error.message || "Não foi possível validar o acesso editorial.", true);
  }
}

function listenToChanges() {
  if (!db || publicChannel) return;
  publicChannel = db.channel("radar-esporte-public")
    .on("postgres_changes", { event: "*", schema: "public", table: "sports_matches" }, () => refreshData({ quiet: true }).catch(() => {}))
    .on("postgres_changes", { event: "*", schema: "public", table: "sports_live_updates" }, () => refreshData({ quiet: true }).catch(() => {}))
    .on("postgres_changes", { event: "*", schema: "public", table: "sports_match_radios" }, () => refreshData({ quiet: true }).catch(() => {}))
    .subscribe((status) => {
      if (status === "SUBSCRIBED") connectionLabel.textContent = "Conectado · recebendo atualizações ao vivo";
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") connectionLabel.textContent = "Reconectando ao Radar ao vivo…";
    });
  refreshTimer = window.setInterval(() => refreshData({ quiet: true }).catch(() => {}), 60_000);
}

function formValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}

async function handleMatchSubmit(event) {
  event.preventDefault();
  if (!currentEditor) return;
  const form = event.currentTarget;
  const value = formValues(form);
  const startsAt = new Date(value.starts_at);
  if (!Number.isFinite(startsAt.getTime())) return showEditorMessage("Informe uma data e um horário válidos.", true);
  const { error } = await db.from("sports_matches").insert({
    sport: value.sport.trim(), competition: value.competition.trim(),
    home_team: value.home_team.trim(), away_team: value.away_team.trim(),
    starts_at: startsAt.toISOString(), status: value.status,
    home_score: Number(value.home_score), away_score: Number(value.away_score),
    is_published: true,
  });
  if (error) return showEditorMessage(error.message || "Não foi possível salvar o jogo.", true);
  form.reset();
  form.elements.home_score.value = "0";
  form.elements.away_score.value = "0";
  showEditorMessage("Jogo publicado na agenda.");
  await refreshData({ quiet: true });
}

async function handleScoreSubmit(event) {
  event.preventDefault();
  if (!currentEditor) return;
  const value = formValues(event.currentTarget);
  if (!value.match_id) return showEditorMessage("Escolha um jogo para atualizar.", true);
  const { error } = await db.from("sports_matches").update({
    home_score: Number(value.home_score), away_score: Number(value.away_score), status: value.status,
    updated_at: new Date().toISOString(),
  }).eq("id", value.match_id);
  if (error) return showEditorMessage(error.message || "Não foi possível atualizar o placar.", true);
  showEditorMessage("Placar atualizado para todos os visitantes.");
  await refreshData({ quiet: true });
}

async function handleLiveUpdateSubmit(event) {
  event.preventDefault();
  if (!currentEditor) return;
  const form = event.currentTarget;
  const value = formValues(form);
  if (!value.match_id) return showEditorMessage("Escolha um jogo para publicar o lance.", true);
  const { error } = await db.from("sports_live_updates").insert({
    match_id: value.match_id, minute: value.minute.trim(), kind: value.kind,
    body: value.body.trim(), is_published: true,
  });
  if (error) return showEditorMessage(error.message || "Não foi possível publicar o lance.", true);
  form.elements.body.value = "";
  showEditorMessage("Atualização publicada ao vivo.");
  await refreshData({ quiet: true });
}

async function handleRadioSubmit(event) {
  event.preventDefault();
  if (!currentEditor) return;
  const form = event.currentTarget;
  const value = formValues(form);
  if (!value.match_id) return showEditorMessage("Escolha o jogo da transmissão.", true);
  const { error } = await db.from("sports_match_radios").insert({
    match_id: value.match_id,
    station_name: value.station_name.trim(),
    broadcast_url: value.broadcast_url.trim(),
    is_published: true,
  });
  if (error) return showEditorMessage(error.message || "Não foi possível publicar a rádio.", true);
  form.reset();
  showEditorMessage("Link da transmissão publicado.");
  await refreshData({ quiet: true });
}

async function initializeEditor() {
  const client = await getClient();
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  await checkEditor(data.session?.user || null);
  client.auth.onAuthStateChange((_event, session) => {
    window.setTimeout(() => checkEditor(session?.user || null), 0);
  });

  byId("editor-login").addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = formValues(event.currentTarget);
    showEditorMessage("Verificando a conta…");
    const { data: signIn, error: signInError } = await client.auth.signInWithPassword({ email: value.email.trim(), password: value.password });
    if (signInError) return showEditorMessage("Não foi possível entrar com essa conta.", true);
    await checkEditor(signIn.user);
  });
  byId("editor-signout").addEventListener("click", async () => {
    await client.auth.signOut({ scope: "local" });
    await checkEditor(null);
  });
  byId("match-form").addEventListener("submit", (event) => handleMatchSubmit(event).catch((error) => showEditorMessage(error.message, true)));
  byId("score-form").addEventListener("submit", (event) => handleScoreSubmit(event).catch((error) => showEditorMessage(error.message, true)));
  byId("live-update-form").addEventListener("submit", (event) => handleLiveUpdateSubmit(event).catch((error) => showEditorMessage(error.message, true)));
  byId("radio-form").addEventListener("submit", (event) => handleRadioSubmit(event).catch((error) => showEditorMessage(error.message, true)));
}

byId("refresh-live").addEventListener("click", () => refreshData().catch((error) => { connectionLabel.textContent = error.message || "Não foi possível atualizar o placar."; }));

try {
  await getClient();
  await refreshData();
  listenToChanges();
  await initializeEditor();
} catch (error) {
  connectionLabel.textContent = error.message || "O Radar ao vivo está temporariamente indisponível.";
  byId("live-empty").hidden = false;
  byId("schedule-empty").hidden = false;
  byId("timeline-empty").hidden = false;
}

window.addEventListener("pagehide", () => {
  if (refreshTimer) window.clearInterval(refreshTimer);
  if (publicChannel && db) db.removeChannel(publicChannel);
});

