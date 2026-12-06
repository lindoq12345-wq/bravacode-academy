import test from "node:test";
import assert from "node:assert/strict";
import { isFresh, normalizeEvents, normalizeList, normalizeMatch } from "./radar-placar-data.js";

const now = Date.parse("2026-12-06T21:00:00Z");
const match = {
  home: "Grêmio", away: "Palmeiras", time: "2026-12-06T20:00:00Z",
  url: "/football/match/gremio-vs-palmeiras/l7oqdehjnj0nr51/",
  status: "live", live_minute: 52, country_slug: "brazil", competition_slug: "brazilian-cup",
  home_score: 0, away_score: "1",
};

test("normaliza partida e rejeita placares ausentes ou jogos antigos marcados como ao vivo", () => {
  const m = normalizeMatch(match, now);
  assert.deepEqual([m.id,m.isLive,m.isBrazil,m.minute,m.homeScore,m.awayScore,m.competition],
    ["l7oqdehjnj0nr51",true,true,52,0,1,"Copa do Brasil"]);
  assert.equal(normalizeMatch({...match, time:"2026-12-05T20:00:00Z"}, now).isLive, false);
  assert.equal(normalizeMatch({...match, status:"upcoming"}, now).isUpcoming, false);
  const future=normalizeMatch({...match,status:"upcoming",time:"2026-12-08T20:00:00Z",home_score:null},now);
  assert.equal(future.isUpcoming,true);
  assert.equal(future.homeScore,null);
  assert.equal(normalizeList([null,match,match,{...match,url:"https://other.example/123"}],now).length,1);
});

test("ordena lances com acréscimos e só exibe eventos reconhecidos", () => {
  const events = normalizeEvents([
    {time:25,type:"Yellow card",player:"Jogador A",side:"home"},
    {time:45,added_time:3,type:"Goal",player:"Jogador B",side:"away"},
    {time:45,type:"Substitution",player_in:"Jogador C",player_out:"Jogador D"},
    {time:70,type:"unsupported"}, {time:-2,type:"Goal"}, null,
  ]);
  assert.deepEqual(events.map(e=>[e.minute,e.added,e.kind,e.details]),[
    [45,3,"Gol","Jogador B"],[45,null,"Substituição","Entra Jogador C; sai Jogador D"],[25,null,"Cartão amarelo","Jogador A"],
  ]);
});

test("fonte antiga ou data inválida não confirma o estado ao vivo", () => {
  assert.equal(isFresh("2026-12-06T20:57:00Z",now),true);
  assert.equal(isFresh("2026-12-06T20:54:59Z",now),false);
  assert.equal(isFresh("2026-12-07T20:00:00Z",now),false);
  assert.equal(isFresh(null,now),false);
});
