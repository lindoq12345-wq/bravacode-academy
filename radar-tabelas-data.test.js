import test from "node:test";
import assert from "node:assert/strict";
import { clubQuery, confirmsClub, standingsGroups } from "./radar-tabelas-data.js";
import { championships } from "./radar-campeonatos-dados.js";

test("catálogo inclui 108 competições distintas sem perder feminino e base", () => {
  const rows=Object.values(championships).flat();
  assert.equal(new Set(rows.map(r=>r[0])).size,108);
  assert.ok(!rows.some(r=>r[0]==="BrazilPrimeiraLiga"));
  assert.ok(championships.Feminino.some(r=>r[0]==="BrazilBrasileiroWomen"));
  assert.ok(championships["Categorias de base"].some(r=>r[0]==="BrazilCBFBrasileiroU20"));
});

test("mantém pontos e grupos da fonte sem inventar zonamento", () => {
  const summary=standingsGroups({competition_slug:"brazilian-serie-d",tables:[
    {group:"Group 1",rows:[
      {pos:2,team:"Clube B",team_slug:"clube-b",pts:11,p:5,promo_name:""},
      {pos:1,team:"Clube A",team_slug:"clube-a",pts:15,p:5,gd:-2,promo_name:"Qualified"},
      {pos:3,team:"Inválido",pts:null},
    ]},
    {group:"Group 2",rows:[{pos:1,team:"Clube C",pts:9,promo_name:"toString"}]},
  ]},"brazilian-serie-d");
  assert.deepEqual(summary.map(g=>g.name),["Grupo 1","Grupo 2"]);
  assert.deepEqual(summary[0].rows.map(r=>[r.team,r.pts,r.tone,r.difference]),[["Clube A",15,"cup",-2],["Clube B",11,"",null]]);
  assert.equal(summary[1].rows[0].tone,"");
  assert.deepEqual(standingsGroups({competition_slug:"x",tables:[]},"y"),[]);
});

test("busca de clube não troca por homônimo nem por clube estrangeiro", () => {
  assert.equal(clubQuery(" São Paulo - SP "),"sao-paulo-sp");
  assert.equal(confirmsClub({slug:"sao-paulo-sp",name:"São Paulo - SP",country:"Brazil"},"sao-paulo"),true);
  assert.equal(confirmsClub({slug:"gremio-anapolis",name:"Grêmio Anápolis",country:"Brazil"},"gremio"),false);
  assert.equal(confirmsClub({slug:"barcelona",name:"Barcelona",country:"Spain"},"barcelona"),false);
});
