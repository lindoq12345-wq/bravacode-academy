import { safeTeamLogo } from "./radar-escudos.js?v=1";

const zone = {
  "promotion": ["up","Acesso"],
  "upgrade team": ["up","Acesso"],
  "qualified": ["cup","Classificado"],
  "title play-offs": ["cup","Classificado aos playoffs"],
  "libc cl group stage": ["cup","Libertadores · fase de grupos"],
  "libc cl qualifiers": ["cup","Libertadores · fase preliminar"],
  "libc cl qualification": ["cup","Libertadores · fase preliminar"],
  "copa sudamericana": ["cup","Sul-Americana"],
  "libc sc group stage": ["cup","Sul-Americana"],
  "relegation": ["down","Rebaixamento"],
  "down grade team": ["down","Rebaixamento"],
  "relegation play-off": ["down","Playoff de permanência"],
};
const bounded = (s, n = 100) => typeof s === "string" ? s.trim().slice(0,n) : "";
export const safeClub = s => typeof s === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 90;

function stat(value, limit=999) {
  if (typeof value !== "number" && (typeof value !== "string" || !/^-?\d+$/.test(value))) return null;
  const n = Number(value);
  return Number.isInteger(n) && Math.abs(n)<=limit ? n : null;
}

export function standingsGroups(data, slug) {
  if (!data || data.competition_slug!==slug || !Array.isArray(data.tables)) return [];
  return data.tables.slice(0,32).flatMap(table => {
    if (!table || !Array.isArray(table.rows)) return [];
    const rows = table.rows.slice(0,150).flatMap(row => {
      if (!row) return [];
      const pos=stat(row.pos,200), team=bounded(row.team), pts=stat(row.pts);
      if (pos===null || pos<1 || !team || pts===null) return [];
      const raw = bounded(row.promo_name).toLowerCase();
      const classification = Object.hasOwn(zone,raw) ? zone[raw] : ["", ""];
      return [{pos, team, logo:safeTeamLogo(row.team_logo), slug:safeClub(row.team_slug)?row.team_slug:"", pts, played:stat(row.p),
        wins:stat(row.w), draws:stat(row.d), losses:stat(row.l), goalsFor:stat(row.gf), goalsAgainst:stat(row.ga), difference:stat(row.gd),
        form: /^[WDL]{1,5}$/.test(row.form || "") ? row.form : "",
        tone:classification[0], label:classification[1]}];
    }).sort((a,b)=>a.pos-b.pos);
    return rows.length ? [{name:bounded(table.group).replace(/^Group\b/i,"Grupo").replace(/^Regular season$/i,"Fase de pontos"), rows}] : [];
  });
}

export function clubQuery(value) {
  return bounded(value,120).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase()
    .replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
}

export function confirmsClub(team, query) {
  const state = '(ac|al|ap|am|ba|ce|df|es|go|ma|mt|ms|mg|pa|pb|pr|pe|pi|rj|rn|rs|ro|rr|sc|sp|se|to)';
  const removeState = s => s.replace(new RegExp("-"+state+"$"),"");
  if (!safeClub(query) || !safeClub(team?.slug) || !/^bra[sz]il$/i.test(bounded(team?.country))) return false;
  const name = clubQuery(team.name);
  return [team.slug,name].some(s => s===query || (!new RegExp("-"+state+"$").test(query) && removeState(s)===query));
}
