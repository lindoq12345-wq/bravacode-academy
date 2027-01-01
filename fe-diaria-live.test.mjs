import test from 'node:test';
import assert from 'node:assert/strict';
const VIDEO_ID=/^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID=/^UC[A-Za-z0-9_-]{22}$/;
import handler,{CHANNELS,classify,classifyReplay,collectLive,playlistId} from "./api/fe-diaria-live.js";
const now=Date.parse('2027-01-01T18:00:00Z');
const c=CHANNELS[0];
const valid={id:'AAAAAAAAAAA',snippet:{title:'Missa',channelId:c.id,liveBroadcastContent:'live'},status:{privacyStatus:'public',embeddable:true,madeForKids:false},liveStreamingDetails:{actualStartTime:'2027-01-01T17:00:00Z'}};
test('catálogo único de canais oficiais e preferidos válidos',()=>{assert.equal(CHANNELS.length,24);assert.equal(new Set(CHANNELS.map(c=>c.id)).size,24);for(const c of CHANNELS){assert.match(c.id,CHANNEL_ID);if(c.preferred)assert.match(c.preferred,VIDEO_ID);}assert.equal(playlistId(c.id),'UU'+c.id.slice(2));});
test('live pública e incorporável é permitida',()=>assert.deepEqual(classify(valid,c.id,now),{videoId:'AAAAAAAAAAA',title:'Missa',embeddable:true}));
test('live bloqueada não libera incorporação',()=>assert.equal(classify({...valid,status:{...valid.status,embeddable:false}},c.id,now).embeddable,false));
test('gravação encerrada, programada, privada, futura, canal incorreto e vídeo comum não são live',()=>{for(const v of [
 {...valid,liveStreamingDetails:{...valid.liveStreamingDetails,actualEndTime:'2027-01-01T17:30:00Z'}},
 {...valid,liveStreamingDetails:{scheduledStartTime:'2027-01-01T19:00:00Z'}},
 {...valid,status:{...valid.status,privacyStatus:'private'}},
 {...valid,liveStreamingDetails:{actualStartTime:'2027-01-01T19:00:00Z'}},
 {...valid,snippet:{...valid.snippet,channelId:CHANNELS[1].id}},
 {...valid,snippet:{...valid.snippet,liveBroadcastContent:'none'}},
 {...valid,liveStreamingDetails:undefined}
 ])assert.equal(classify(v,c.id,now),null);});
test('API agrupa os IDs, valida propriedade, reconhece todas as lives e não retorna chave',async()=>{
 const calls=[];const fixtureFetch=async url=>{
  const u=new URL(url);calls.push(u);assert.equal(u.origin,'https://www.googleapis.com');
  if(u.pathname.endsWith('/playlistItems'))return {ok:true,json:async()=>({items:u.searchParams.get('playlistId')===playlistId(c.id)?[{contentDetails:{videoId:valid.id}},{contentDetails:{videoId:'BBBBBBBBBBB'}}]:[]})};
  return {ok:true,json:async()=>({items:[valid,{...valid,id:'BBBBBBBBBBB',status:{...valid.status,embeddable:false}},{...valid,id:CHANNELS[1].preferred}]})};
 };const result=await collectLive('test-only',fixtureFetch,now);
 assert.equal(calls.filter(u=>u.pathname.endsWith('/videos')).length,1);
 assert.equal(result.channels[0].lives.length,2);
 assert.equal(result.channels[1].lives.length,0);
 assert.ok(!JSON.stringify(result).includes('test-only'));
});
test('requisição GET com parâmetros é rejeitada antes de consultar a API',async()=>{let status;await handler({method:'GET',url:'/api/fe-live?ids=anything'},{writeHead(s){status=s;return this},end(){}});assert.equal(status,400)});
test('POST é rejeitado',async()=>{let status;await handler({method:'POST',url:'/api/fe-live'},{writeHead(s){status=s;return this},end(){}});assert.equal(status,405)});

test('canal retirado não está mais no catálogo',()=>assert.equal(CHANNELS.some(c=>c.id==='UCR7-v7B7Rj-itiNGtajUNdg'),false));

test('reprise exige live encerrada há até 72h, pública, incorporável e do canal correto',()=>{
 const v={...valid,snippet:{...valid.snippet,liveBroadcastContent:'none'},liveStreamingDetails:{actualStartTime:'2027-01-01T16:00:00Z',actualEndTime:'2027-01-01T17:00:00Z'}};
 assert.equal(classifyReplay(v,c.id,now).videoId,v.id);
 for(const x of [valid,{...v,liveStreamingDetails:undefined},{...v,status:{...v.status,embeddable:false}},{...v,status:{...v.status,privacyStatus:'private'}},{...v,snippet:{...v.snippet,channelId:CHANNELS[1].id}},{...v,liveStreamingDetails:{actualStartTime:'2026-12-27T16:00:00Z',actualEndTime:'2026-12-27T17:00:00Z'}},{...v,liveStreamingDetails:{actualStartTime:'2027-01-01T16:00:00Z',actualEndTime:'2027-01-01T19:00:00Z'}}])assert.equal(classifyReplay(x,c.id,now),null);
});
test('reprises nunca são entregues quando canal está ao vivo ou consulta incompleta',async()=>{
 const archive={...valid,id:'CCCCCCCCCCC',snippet:{...valid.snippet,liveBroadcastContent:'none'},liveStreamingDetails:{actualStartTime:'2027-01-01T16:00:00Z',actualEndTime:'2027-01-01T17:00:00Z'}};
 const fixture=(isLive,fail)=>async url=>{const u=new URL(url);if(u.pathname.endsWith('/playlistItems')){if(fail&&u.searchParams.get('playlistId')===playlistId(c.id))throw Error();return {ok:true,json:async()=>({items:u.searchParams.get('playlistId')===playlistId(c.id)?[{contentDetails:{videoId:archive.id}},{contentDetails:{videoId:valid.id}}]:[]})}};return {ok:true,json:async()=>({items:isLive?[archive,valid]:[archive]})}};
 for(const [isLive,fail,expected] of [[false,false,1],[true,false,0],[false,true,0]]){const d=await collectLive('test',fixture(isLive,fail),now);assert.equal(d.channels[0].replays.length,expected);}
});

test('somente reprodução de conteúdo com status não infantil confirmado',()=>{for(const flag of [true,undefined]){const v={...valid,status:{...valid.status,madeForKids:flag}};assert.equal(classify(v,c.id,now).embeddable,false);const archive={...v,snippet:{...v.snippet,liveBroadcastContent:'none'},liveStreamingDetails:{actualStartTime:'2027-01-01T16:00:00Z',actualEndTime:'2027-01-01T17:00:00Z'}};assert.equal(classifyReplay(archive,c.id,now),null);}});

test('novas fontes oficiais, com os dois IDs ao vivo sujeitos à confirmação da API',()=>{assert.ok(CHANNELS.some(x=>x.id==='UCq7QhnR3nvvnzF_9MwrqnsA'&&x.preferred==='PNhVhmkyqFw'));assert.ok(CHANNELS.some(x=>x.id==='UCKdKqdPhuSzEmiYiM1bQ89w'));assert.ok(CHANNELS.some(x=>x.id==='UC9_P8UgE6lExmkrzH4g2L8A'));assert.ok(CHANNELS.some(x=>x.id==='UCox7QdNwvjJcqMbWp2M3fdw'&&x.preferred==='MYR-TCl9zyE'));assert.ok(CHANNELS.some(x=>x.id==='UCILw5I5fCce9B0npA5s8Yag'));assert.ok(CHANNELS.some(x=>x.id==='UClQVpDkRWOHR8wAktRFHEUQ'));assert.ok(CHANNELS.some(x=>x.id==='UCoX-rEfA140B2ouk10BGcGQ'));assert.ok(CHANNELS.some(x=>x.id==='UCEez5_ZNq-qLFyNTPki_Wfw'));});
