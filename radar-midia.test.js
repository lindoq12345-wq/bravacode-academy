import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { channelSignals, prioritizeSignals, radarStations, watchSignal } from "./radar-midia.js";
import { interpretRadioVoice, safeStream } from "./radio-radar-core.js";

test("a busca por voz reconhece países do catálogo mundial além dos atalhos", () => {
  const regions = [{code:"ZA", name:"África do Sul"}, {code:"NZ", name:"Nova Zelândia"}];
  assert.deepEqual(interpretRadioVoice("Ouvir rádio da África do Sul", regions),
    {action:"search",filters:{countrycode:"ZA"}});
  assert.deepEqual(interpretRadioVoice("Tocar jazz da Nova Zelândia", regions),
    {action:"search",filters:{tag:"jazz",countrycode:"NZ"}});
});

test("o atalho de rádio inclui os quatro áudios da grade, sem vídeos ou reprises", () => {
  const {groups} = JSON.parse(readFileSync(new URL("./bravatv-esportes.json", import.meta.url)));
  const list = radarStations(groups);
  for (const id of [
    "local-bandeirantes-goiania", "local-sagres-730", "local-radio-rio-mar", "local-banda-b",
  ]) assert.ok(list.some(entry => entry.id === id));
  assert.ok(list.every(entry => entry.url.startsWith("https://")));
  assert.equal(safeStream(list.find(entry => entry.id === "local-sagres-730").url), null,
    "a exceção da Sagres não se aplica à busca externa");
});

test("a grade não autoriza portas livres, URLs locais, credenciais ou listas de reprodução", () => {
  const urls = ["http://site.com/stream", "https://radio.example.org:20010/stream",
    "https://127.0.0.1/stream", "https://abc@exemplo.com/", "https://exemplo.com/canal.m3u8",
    "https://cast4.audiostream.com.br:20010/outro"];
  const items = urls.map(streamUrl => ({type:"audio", status:"radio", id:"sagres-730", name:"Teste", streamUrl}));
  assert.deepEqual(radarStations([{id:"radios-go", items}]), []);
});

test("a TV mantém as lives simultâneas, elimina duplicatas e filtra encerradas ou bloqueadas", () => {
  const live = {videoId:"aaaaaaaaaaa", live:true, embeddable:true};
  const other = {...live,videoId:"bbbbbbbbbbb"};
  const channels = [{ name:"Esporte", lives:[live,other,{...live,videoId:"ccccccccccc",ended:true}] },
    {...other,name:"Duplicado"},{...live,videoId:"ddddddddddd",upcoming:true},
    {...live,videoId:"eeeeeeeeeee",embeddable:false},{...live,videoId:"x"}];
  const signals = channelSignals(channels);
  assert.deepEqual(signals.map(item=>item.videoId),[live.videoId,other.videoId]);
  assert.equal(signals[1].name,"Esporte");
  assert.equal(prioritizeSignals(signals,other.videoId)[0].videoId,other.videoId);
  assert.equal(prioritizeSignals(signals,"ddddddddddd")[0].videoId,live.videoId);
  assert.equal(signals[0].videoId,live.videoId);
});

function simulate(t, initialTime = 0) {
  let time = initialTime, now = 0, tick, hidden = false;
  const events = [], waiting = [];
  t.mock.method(performance, "now", () => now);
  t.mock.method(globalThis, "setInterval", fn => { tick = fn; return 1; });
  t.mock.method(globalThis, "clearInterval", () => {});
  const stop = watchSignal({
    readTime: () => time, suspended: () => hidden, onProgress: () => events.push("progress"),
    onWaiting: () => waiting.push(now),
    onTimeout: reason => events.push(reason),
  });
  return {events, waiting, stop, sample(at, position, suspended = false) {
    now = at; time = position; hidden = suspended; tick();
  }};
}

test("o aviso de espera aparece uma vez e não interrompe a abertura do vídeo", t => {
  const s = simulate(t);
  s.sample(3900,0);
  assert.deepEqual(s.waiting,[]);
  s.sample(4000,0);
  s.sample(6000,0);
  s.sample(8100,1);
  s.sample(13000,2);
  assert.deepEqual(s.waiting,[4000]);
  assert.deepEqual(s.events,["progress"]);
});

test("prontidão sem avanço expira em 12 s e só dispara uma troca", t => {
  const s = simulate(t);
  s.sample(11999,0);
  assert.deepEqual(s.events,[]);
  s.sample(12000,0);
  s.sample(36000,0);
  assert.deepEqual(s.events,["opening"]);
});

test("após avanço, só um congelamento prolongado dispara outra tentativa", t => {
  const s = simulate(t);
  s.sample(2000,1);
  s.sample(9000,4);
  s.sample(10000,1);
  s.sample(11000,2);
  s.sample(35999,2);
  assert.deepEqual(s.events,["progress"]);
  s.sample(36000,2);
  assert.deepEqual(s.events,["progress","stalled"]);
});

test("suspensão e cancelamento não provocam trocas atrasadas", t => {
  const s = simulate(t);
  s.sample(27000,0,true);
  s.sample(28000,0);
  s.stop();
  s.sample(60000,0);
  assert.deepEqual(s.events,[]);
});

test("zero é uma amostra válida de referência após a abertura do iframe", t => {
  const s = simulate(t, null);
  s.sample(1000,0);
  s.sample(2000,2);
  s.sample(13000,2);
  assert.deepEqual(s.events,["progress"]);
  s.sample(27000,2);
  assert.deepEqual(s.events,["progress","stalled"]);
});
