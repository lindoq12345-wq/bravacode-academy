import { championships, standings } from "./radar-campeonatos-dados.js?v=enxuto1";
import { clubQuery, confirmsClub, safeClub, standingsGroups } from "./radar-tabelas-data.js?v=times1";
import { addAgendaClub, request } from "./radar-placar.js?v=times1";

import { matchTeams, teamLabel } from "./radar-escudos.js?v=1";

import { setChampionLogos } from "./radar-champions.js?v=1";

const byId = id => document.getElementById(id);
const tourney = byId("sports-competition");
const tableSelect = byId("sports-standings-competition");
const tableResult = byId("sports-standings-results");
const tableStatus = byId("sports-standings-status");
const fmBase = "https://football-mania.com/";
const catalog = new Map(Object.values(championships).flat());
let active = 0, clubRevision = 0, updated = 0;
const known = new Map(standings.map(row=>[row[0],row]));
const pureCup = new Set(["BrazilCopadoBrasil", "BrazilSupercopadoBrasil", "BrazilCopadoBrasilU20", "BrazilCopadoBrasilU17"]);

function el(tag, text="", cls="") {
  const node=document.createElement(tag);
  node.textContent=text;
  if(cls) node.className=cls;
  return node;
}

function appendOption(select,key,label) {
  const option=el("option",label);
  option.value=key;
  select.append(option);
}

function widgetUrl(key, table = false) {
  const url=new URL("widget",fmBase);
  url.search=new URLSearchParams({league:key,lang:"pt-BR",theme:"dark",limit:"24",tz:"America/Sao_Paulo",...(table?{type:"table"}:{})});
  return url.href;
}

function fixtureLink(key) {
  return new URL("pt-BR/fixtures/"+encodeURIComponent(key),fmBase).href;
}

function setCompetition() {
  const key=tourney.value;
  if (!catalog.has(key)) return;
  const iframe=byId("sports-competition-frame");
  const name=catalog.get(key);
  iframe.title="Agenda e resultados: "+name;
  iframe.src=widgetUrl(key);
  const link=byId("sports-competition-source");
  link.href=fixtureLink(key);
  link.textContent="Ver a agenda completa de "+name+" na fonte";
}

function renderGroup(group, index, total) {
  const block=el("div","","sports-table-scroll");
  const table=el("table","","sports-points-table");
  table.append(el("caption",group.name || (total>1 ? "Fase ou grupo "+(index+1) : "Classificação por pontos")));
  const head=el("thead"), hr=el("tr");
  const cols=[["#","Posição"],["Clube","Clube"],["Pts","Pontos"],["J","Jogos"],["V","Vitórias"],["E","Empates"],["D","Derrotas"],["GP","Gols feitos"],["GC","Gols sofridos"],["SG","Saldo de gols"],["Forma","Últimos jogos conforme a fonte"]];
  for (const [short,long] of cols) {
    const th=el("th",short); th.scope="col"; th.title=long; hr.append(th);
  }
  head.append(hr); table.append(head);
  const body=el("tbody");
  for (const row of group.rows) {
    const tr=el("tr");
    if (row.tone) tr.dataset.zone=row.tone;
    if (row.pos===1) tr.dataset.leader="true";
    tr.append(el("td",String(row.pos),"sports-position"));
    const team=el("th"); team.scope="row";
    if (row.slug) {
      addAgendaClub(row.slug,row.team);
      const b=el("button","","sports-club-link");
      b.append(teamLabel(row.team,row.logo));
      b.type="button";
      b.setAttribute("aria-label","Ver agenda: "+row.team);
      b.addEventListener("click",()=>{
        addAgendaClub(row.slug,row.team,true);
        byId("sports-agenda-title").focus();
      });
      team.append(b);
    } else team.append(teamLabel(row.team,row.logo));
    if (row.label) team.append(el("span",row.label,"sports-zone-label"));
    tr.append(team);
    for (const [i,n] of [row.pts,row.played,row.wins,row.draws,row.losses,row.goalsFor,row.goalsAgainst,row.difference].entries()) {
      tr.append(el("td",n===null?"–":String(n),i===0?"sports-points":""));
    }
    const form=el("td",row.form ? "" : "–");
    if(row.form) {
      const formRow=el("span","","sports-form");
      const states={W:["V","Vitória"],D:["E","Empate"],L:["D","Derrota"]};
      for(const state of row.form) {
        const pill=el("span",states[state][0]); pill.title=states[state][1]; pill.dataset.result=state;
        formRow.append(pill);
      }
      form.append(formRow);
    }
    tr.append(form);
    body.append(tr);
  }
  table.append(body); block.append(table);
  block.tabIndex=0;
  block.role="region";
  block.setAttribute("aria-label","Tabela "+(group.name || "de classificação")+"; deslize na horizontal para ver mais");
  return block;
}

function fallbackTable(key) {
  const holder=el("div");
  if (!key || !catalog.has(key)) {
    const link=el("a","Consultar competições no SportScore");
    link.href="https://sportscore.com/football/country/brazil/";
    link.target="_blank"; link.rel="noopener noreferrer";
    holder.append(link);
    return holder;
  }
  if (!pureCup.has(key)) {
    const frame=el("iframe","","sports-score-frame");
    frame.title="Tabela da fonte: "+catalog.get(key);
    frame.loading="lazy"; frame.referrerPolicy="no-referrer";
    frame.setAttribute("sandbox","allow-scripts allow-popups allow-popups-to-escape-sandbox");
    frame.src=widgetUrl(key,true);
    holder.append(frame);
  }
  const link=el("a","Consultar competição no Football Mania");
  link.href=fixtureLink(key); link.target="_blank"; link.rel="noopener noreferrer";
  const p=el("p", "", "sports-source");p.append(link);holder.append(p);
  return holder;
}

async function setTable(refresh = false) {
  const value=tableSelect.value, row=known.get(value);
  const key=row?.[2] || (value.startsWith("fm:") ? value.slice(3) : "");
  const revision=++active;
  if(!refresh) { tableResult.replaceChildren(); tableStatus.textContent="Buscando a classificação…"; }
  if (!row) {
    if (!catalog.has(key)) return;
    tableStatus.textContent=pureCup.has(key)?"Mata-mata: consulte os jogos e resultados, sem tabela geral de pontos.":"Tabela da fonte, quando o campeonato tem uma fase por pontos.";
    tableResult.replaceChildren(fallbackTable(key));
    return;
  }
  updated=Date.now();
  try {
    const data=await request("standings",{slug:value});
    if(revision!==active) return;
    const groups=standingsGroups(data,value);
    if (!groups.length) throw new Error("Tabela não disponível");
    tableResult.replaceChildren(...groups.map((g,i)=>renderGroup(g,i,groups.length)));
    const stamp=new Intl.DateTimeFormat("pt-BR",{timeStyle:"short",timeZone:"America/Sao_Paulo"}).format(new Date());
    tableStatus.textContent=`Tabela de ${row[1]} · consultada às ${stamp} (Brasília). A temporada é a disponível na fonte.`;
  } catch {
    if (revision!==active) return;
    if (refresh && tableResult.querySelector("table")) {
      tableStatus.textContent="Não foi possível atualizar. Abaixo está a última tabela recebida.";
      return;
    }
    tableStatus.textContent="A classificação detalhada não está disponível nesta fonte agora. Consulte a alternativa abaixo.";
    tableResult.replaceChildren(fallbackTable(key));
  }
}

const ucl="uefa-champions-league";
const uclPanel=byId("champions");
uclPanel?.querySelector(".sports-ucl-widget")?.addEventListener("toggle",event=>{
  const details=event.currentTarget;
  if(details.open && !details.querySelector("iframe").hasAttribute("src")) {
    details.querySelector("iframe").src=widgetUrl("EurocupsUEFAChampionsLeague");
  }
});
byId("sports-ucl-standings")?.addEventListener("click",()=>{
  tableSelect.value=ucl;
  void setTable();
});
if(uclPanel && "IntersectionObserver" in window) {
  const observer=new IntersectionObserver(entries=>{
    if (!entries.some(entry=>entry.isIntersecting)) return;
    observer.disconnect();
    void request("standings",{slug:ucl}).then(data=>{
      if(data.competition_slug===ucl) setChampionLogos(data);
    }).catch(()=>{/* As siglas não dependem da fonte de imagens. */});
  },{rootMargin:"150px"});
  observer.observe(uclPanel);
}

// "Em andamento agora": lista-padrão curta do seletor de campeonatos.
// Datas de início da temporada 2027 conferidas em 01/01/2027 (ordem cronológica).
// A Supercopa do Brasil fica fora da lista até a data e os adversários de 2027 serem confirmados.
const featuredCompetitions = [
  ["EurocupsUEFAChampionsLeague", "UEFA Champions League"],
  ["BrazilPernambucano1", "Campeonato Pernambucano · começa 2 jan"],
  ["BrazilSaoPauloYouthCup", "Copinha (Copa São Paulo) · começa 2 jan"],
  ["BrazilCearense1", "Campeonato Cearense · começa 3 jan"],
  ["BrazilGoiano1", "Campeonato Goiano · começa 3 jan"],
  ["BrazilMineiro1", "Campeonato Mineiro · começa 3 jan"],
  ["BrazilParanaense1", "Campeonato Paranaense · começa 3 jan"],
  ["BrazilCopadoBrasil", "Copa do Brasil · começa 5 jan"],
  ["BrazilPaulistaA1", "Paulistão Série A1 · começa 9 jan"],
  ["BrazilGaucho1", "Campeonato Gaúcho · começa 9 jan"],
  ["BrazilCatarinense1", "Campeonato Catarinense · começa 9 jan"],
  ["BrazilBaiano1", "Campeonato Baiano · começa 9 jan"],
  ["BrazilCariocaSerieA", "Campeonato Carioca · começa 13 jan"],
  ["BrazilSerieA", "Brasileirão Série A · começa 27 jan"],
  ["BrazilCopadoNordeste", "Copa do Nordeste · começa 24 mar"],
];
const featuredStandingsSlugs = ["uefa-champions-league","brazilian-campeonato-goiano","brazilian-campeonato-paulista-a1","brazilian-campeonato-carioca-a","brazilian-campeonato-gaucho","brazilian-campeonato-mineiro-division-1","brazilian-campeonato-baiano-division","brazilian-campeonato-cearense-division-1","brazilian-pernambucano-league","brazilian-paranaense-league","brazilian-campeonato-catarinense-division-1","brazilian-serie-a","brazilian-serie-b","brazil-w-l"];
const competitionToggle = byId("sports-competition-all");
let showAllCompetitions = false;

function buildCompetitionSelect() {
  const previous = tourney.value;
  tourney.replaceChildren();
  const featured = el("optgroup");
  featured.label = "Em andamento agora";
  for (const [key, label] of featuredCompetitions) {
    if (catalog.has(key)) appendOption(featured, key, label);
  }
  tourney.append(featured);
  if (showAllCompetitions) {
    for (const [group, rows] of Object.entries(championships)) {
      const a = el("optgroup"); a.label = group;
      for (const [id, label] of rows) appendOption(a, id, label);
      tourney.append(a);
    }
  }
  tourney.value = catalog.has(previous) ? previous : "BrazilSerieA";
  if (competitionToggle) {
    competitionToggle.setAttribute("aria-expanded", String(showAllCompetitions));
    competitionToggle.textContent = showAllCompetitions ? "Mostrar só os campeonatos atuais" : "Ver todos os campeonatos";
  }
}

for (const [group, rows] of Object.entries(championships)) {
  const b=el("optgroup"); b.label=group;
  for (const [id,label] of rows) {
    if (!standings.some(row=>row[2]===id)) appendOption(b,"fm:"+id,label);
  }
  if(b.childElementCount) tableSelect.append(b);
}
const featuredTables = el("optgroup"); featuredTables.label = "Em andamento agora";
for (const slug of featuredStandingsSlugs) {
  const row = standings.find(entry => entry[0] === slug);
  if (row) appendOption(featuredTables, row[0], row[1]);
}
const native=el("optgroup"); native.label="Tabelas de pontos com destaque";
for (const [s,n] of standings) appendOption(native,s,n);
tableSelect.prepend(native);
tableSelect.prepend(featuredTables);
tableSelect.value=standings[0][0];
buildCompetitionSelect();
tourney.addEventListener("change",setCompetition);
competitionToggle?.addEventListener("click", () => {
  showAllCompetitions = !showAllCompetitions;
  buildCompetitionSelect();
  setCompetition();
});
tableSelect.addEventListener("change",()=>setTable());
setCompetition();
void setTable();
setInterval(()=>{
  if(!document.hidden && known.has(tableSelect.value) && Date.now()-updated>=5*60000 && byId("classificacao").getBoundingClientRect().top<innerHeight) {
    void setTable(true);
  }
},60000);

byId("sports-club-search").addEventListener("submit",async event=>{
  event.preventDefault();
  const help=byId("sports-club-search-status"), query=clubQuery(byId("sports-club-name").value);
  if(!safeClub(query)) {help.textContent="Escreva o nome completo do clube.";return;}
  const revision=++clubRevision;
  help.textContent="Procurando o clube…";
  try {
    const data=await request("team",{slug:query,limit:"15"});
    if(revision!==clubRevision) return;
    if(!confirmsClub(data.team,query)) {
      help.textContent="Não confirmei esse clube. Tente incluir o estado no nome ou clique no clube pela tabela.";
      return;
    }
    addAgendaClub(data.team.slug,data.team.name.slice(0,100),true);
    help.textContent=`Selecionado: ${data.team.name.slice(0,100)}.`;
  } catch {
    if(revision===clubRevision) help.textContent="Não achei o clube na fonte. Use o nome completo com estado ou consulte a agenda do campeonato.";
  }
});


// Calendário oficial de pré-temporada: sem criar placares ou datas ainda não informados.
const goianaoClub = byId("sports-goianao-club");
const goianaoList = byId("sports-goianao-games");
const goianaoFilter = byId("sports-goianao-filter");
for(const match of document.querySelectorAll("#goianao .sports-game-list strong")) {
  const teams = match.textContent.split(" × ");
  if(teams.length === 2) match.replaceChildren(matchTeams(...teams));
}
const goianaoStandings = byId("sports-goianao-standings");
if (goianaoClub && goianaoList && goianaoFilter && goianaoStandings) {
  const games = [...goianaoList.children];
  function filterGoianao() {
    const slug = goianaoClub.value;
    let visible = 0;
    for (const game of games) {
      game.hidden = Boolean(slug) && !game.dataset.goianaoClubes.split(" ").includes(slug);
      if (!game.hidden) visible++;
    }
    byId("sports-goianao-count").textContent = `${visible} jogos na primeira fase.`;
  }
  goianaoFilter.hidden = false;
  goianaoClub.addEventListener("change", filterGoianao);
  filterGoianao();
  goianaoStandings.hidden = false;
  goianaoStandings.addEventListener("click", () => {
    tableSelect.value = "brazilian-campeonato-goiano";
    void setTable();
  });
}

for (const button of document.querySelectorAll("[data-sports-club-shortcut]")) {
  button.replaceChildren(teamLabel(button.textContent));
  button.addEventListener("click",()=>{
    if (!goianaoClub) return;
    goianaoClub.value=button.dataset.sportsClubShortcut;
    goianaoClub.dispatchEvent(new Event("change"));
  });
}
