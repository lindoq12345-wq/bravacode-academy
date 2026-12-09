import { leagueGames } from "./radar-champions-dados.js?v=1";
import { matchTeams, safeTeamLogo } from "./radar-escudos.js?v=1";

const alias = {
  "atletico-de-madrid":"atletico-madrid", "barcelona":"fc-barcelona", "bayern-munchen":"fc-bayern-munich",
  "bodo-glimt":"fk-bodo-glimt", "inter":"inter-milan", "lask":"lask-linz", "leipzig":"rb-leipzig",
  "lens":"rc-lens", "lille":"losc-lille", "porto":"fc-porto", "roma":"as-roma", "sabah":"sabah-baku",
  "shakhtar-donetsk":"fc-shakhtar-donetsk", "slavia-praha":"sk-slavia-praha", "stuttgart":"vfb-stuttgart",
  "villarreal":"villarreal-cf",
};
const key = name => name.normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/ø/g,"o").toLowerCase().replace(/[^a-z0-9]+/g,"-");
const atlas = new Map();
const $ = id => document.getElementById(id);
const date = new Intl.DateTimeFormat("pt-BR",{dateStyle:"medium",timeZone:"UTC"});
const kickoff = new Intl.DateTimeFormat("pt-BR",{timeStyle:"short",timeZone:"America/Sao_Paulo"});
const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo"});
const round = $("sports-ucl-round"), team = $("sports-ucl-team"), list = $("sports-ucl-matches"), info = $("sports-ucl-status");
const created = (tag,text,css) => {
  const node=document.createElement(tag);
  if (text) node.textContent=text;
  if (css) node.className=css;
  return node;
};
let filter="next";

export function renderChampions() {
  if (!list) return;
  const items=leagueGames.filter(([r,d,a,b,score]) => (!round.value || +round.value===r) &&
    (!team.value || a===team.value || b===team.value) &&
    (!filter || (filter==="finished" ? !!score : !score && d>=today.format(new Date()))));
  if(filter==="finished") items.reverse();
  list.replaceChildren(...items.map(([r,d,a,b,score,clock,id])=>{
    const game=created("li","","sports-live-card");
    const stamp=score ? "Encerrado" : clock && d>=today.format(new Date()) ?
      kickoff.format(new Date(d+"T"+clock+":00+01:00"))+" (Brasília)" : "Consulte o resultado atualizado na UEFA";
    game.append(created("p","Rodada "+r+" · "+date.format(new Date(d+"T12:00:00Z"))+" · "+stamp,"sports-match-meta"),
      matchTeams(a,b,score ? score.replace("-"," × ") : "×",atlas.get(alias[key(a)]||key(a)),atlas.get(alias[key(b)]||key(b))));
    const link=created("a","Detalhes na UEFA");
    link.href="https://www.uefa.com/uefachampionsleague/match/"+id+"/";
    link.target="_blank";link.rel="noopener noreferrer";
    link.setAttribute("aria-label","Detalhes na UEFA: "+a+" × "+b);
    game.append(link);
    return game;
  }));
  info.textContent=items.length ? items.length+" jogos nesta seleção. Resultados da edição de 9/12/2026." :
    "Nenhum jogo nesta seleção. Consulte o calendário atualizado no painel ou na UEFA.";
}

export function setChampionLogos(data) {
  for (const table of (Array.isArray(data?.tables) ? data.tables : [])) {
    for (const row of (Array.isArray(table?.rows) ? table.rows : [])) {
      if (!row) continue;
      const logo=safeTeamLogo(row.team_logo);
      if(logo && typeof row.team==="string") atlas.set(key(row.team),logo);
    }
  }
  renderChampions();
}

if (round && team && list && info) {
  for(let n=1;n<=8;n++){
    const option=created("option","Rodada "+n);option.value=n;round.append(option);
  }
  const clubs=[...new Set(leagueGames.flatMap(game=>game.slice(2,4)))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  for(const club of clubs){const option=created("option",club);option.value=club;team.append(option);}
  for(const control of [round,team]) control.addEventListener("change",renderChampions);
  const controls=[...document.querySelectorAll("[data-ucl-mode]")];
  for(const button of controls) button.addEventListener("click",()=>{
    filter=button.dataset.uclMode;
    for(const control of controls) control.setAttribute("aria-pressed",String(control===button));
    renderChampions();
  });
  renderChampions();
}
