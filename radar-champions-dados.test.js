import assert from "node:assert/strict";
import test from "node:test";
import {leagueGames} from "./radar-champions-dados.js";

test("fase de liga tem 36 clubes, 144 jogos distintos e 18 jogos por rodada",()=>{
  assert.equal(leagueGames.length,144);
  assert.equal(new Set(leagueGames.map(g=>g[6])).size,144);
  const clubs=new Set(leagueGames.flatMap(g=>g.slice(2,4)));
  assert.equal(clubs.size,36);
  for(const club of clubs) assert.equal(leagueGames.filter(g=>g[2]===club || g[3]===club).length,8);
  for(let r=1;r<=8;r++) assert.equal(leagueGames.filter(g=>g[0]===r).length,18);
  assert.equal(leagueGames.filter(g=>g[4]).length,108);
  for(const [r,d,,,score,time,id] of leagueGames){
    assert.match(d,/^202[67]-\d\d-\d\d$/);
    assert.match(id,/^\d{7}$/);
    if(r<=6) assert.match(score,/^\d+-\d+$/);
    else assert.match(time,/^(18:45|21:00)$/);
  }
});
