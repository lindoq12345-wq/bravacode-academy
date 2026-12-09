import {test} from "node:test";
import assert from "node:assert/strict";
import {safeTeamLogo, teamIdentity} from "./radar-escudos.js";

test("confia somente em escudos de times da origem fornecida pela API",()=>{
  const png="https://img.thesports.com/football/team/5d83fbd4a22c445080c53e8ab832a889.png";
  assert.equal(safeTeamLogo(png),png);
  for(const bad of ["javascript:alert(1)",png+"?x",png.replace("/team/","/competition/"),png.replace("img.thesports.com","img.thesports.com.example")]) assert.equal(safeTeamLogo(bad),"");
  assert.equal(teamIdentity("Vila Nova - GO","").code,"VIL");
  assert.match(teamIdentity("Goiás - GO","").image,/wikimedia\.org/);
  assert.equal(teamIdentity("Atlético Mineiro","").image,"");
});
