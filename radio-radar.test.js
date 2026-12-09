import test from "node:test";
import assert from "node:assert/strict";
import { interpretRadioVoice, safeStream } from "./radio-radar-core.js";
import { radioCatalogRequest, mapRadioCatalog } from "./api/radio-radar.js";

test("interpreta estação, gênero, país e controle em português",()=>{
  assert.deepEqual(interpretRadioVoice("Tocar jazz do Brasil."),{action:"search",filters:{tag:"jazz",countrycode:"BR"}});
  assert.deepEqual(interpretRadioVoice("Toque Rádio Braba"),{action:"search",filters:{name:"radio braba"}});
  assert.deepEqual(interpretRadioVoice("Tocar uma rádio da China"),{action:"search",filters:{countrycode:"CN"}});
  assert.deepEqual(interpretRadioVoice("Tocar música ambiente"),{action:"search",filters:{tag:"ambient"}});
  assert.deepEqual(interpretRadioVoice("Próxima rádio"),{action:"next"});
  assert.deepEqual(interpretRadioVoice("Parar"),{action:"stop"});
  assert.deepEqual(interpretRadioVoice("Retomar"),{action:"resume"});
});
test("aceita somente URLs públicas de áudio HTTPS sem credenciais",()=>{
  assert.equal(safeStream("https://radio.example.org/live"),"https://radio.example.org/live");
  for(const url of ["http://radio.example.org/","https://127.0.0.1/","https://router.home/","https://abc@radio.example.org/","https://radio.example.org/live.m3u8","javascript:alert(1)","https://[::1]/"]){
    assert.equal(safeStream(url),null);
  }
});
test("consulta só o catálogo fixo, com filtros limitados",()=>{
  const result=radioCatalogRequest("/api/radio-radar?countrycode=br&name=teste&offset=18&url=https://localhost/&limit=500");
  assert.equal(result.path,"stations");
  assert.deepEqual(Object.fromEntries(result.query),{order:"votes",limit:"18",name:"teste",countrycode:"BR",offset:"18"});
  assert.equal(radioCatalogRequest("/api/radio-radar?lista=paises").path,"countries");
  const data=mapRadioCatalog("stations",{stations:[null,{stationuuid:"a",name:"Rádio A",url_resolved:"https://radio.example.org/live"}],nextOffset:18,hasMore:true});
  assert.deepEqual(data,{stations:[{id:"a",name:"Rádio A",country:"",url:"https://radio.example.org/live"}],nextOffset:18,hasMore:true});
});
