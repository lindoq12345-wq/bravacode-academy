import test from 'node:test';
import assert from 'node:assert/strict';
import handler,{CHANNEL,safeVideo,collectVideos} from '../api/fe-diaria-videos.js';
const date=new Date(Date.now()-60000).toISOString();
const video=(over={})=>({id:'ABCDEFGHIJK',snippet:{channelId:CHANNEL,title:'O caminho | Gênesis 15:1–21',publishedAt:date,liveBroadcastContent:'none'},status:{privacyStatus:'public',madeForKids:false,embeddable:true},contentDetails:{duration:'PT30S'},...over});
test('Catálogo oficial disponibiliza somente vídeo público confirmado e duração real',()=>{
 assert.equal(safeVideo(video()).duration,30);
 assert.equal(safeVideo(video({contentDetails:{duration:'PT9M59S'}})).duration,599);
 for(const privacyStatus of ['private','unlisted'])assert.equal(safeVideo(video({status:{privacyStatus,madeForKids:false,embeddable:true}})),null);
 assert.equal(safeVideo(video({status:{privacyStatus:'public',madeForKids:true,embeddable:true}})),null);
 assert.equal(safeVideo(video({snippet:{...video().snippet,channelId:'outro'}})),null);
 assert.equal(safeVideo(video({snippet:{...video().snippet,liveBroadcastContent:'upcoming'}})),null);
 assert.equal(safeVideo(video({snippet:{...video().snippet,publishedAt:'2099-01-01'}})),null);
 assert.equal(safeVideo(video({status:{...video().status,embeddable:false}})).embeddable,false);
});
test('Consulta playlist oficial e detalhes em duas chamadas sem resultados duplicados',async()=>{
 let count=0;
 const result=await collectVideos('teste',async address=>{
  const u=new URL(address);assert.equal(u.hostname,'www.googleapis.com');count++;
  if(u.pathname.endsWith('playlistItems')){
   assert.equal(u.searchParams.get('playlistId'),'UU'+CHANNEL.slice(2));
   return new Response(JSON.stringify({items:[{contentDetails:{videoId:'ABCDEFGHIJK'}},{contentDetails:{videoId:'ABCDEFGHIJK'}},{contentDetails:{videoId:'invalid'}}]}));
  }
  assert.equal(u.searchParams.get('id'),'ABCDEFGHIJK');
  return new Response(JSON.stringify({items:[video(),video({id:'ZZZZZZZZZZZ'})]}));
 });
 assert.equal(count,2);assert.equal(result.length,1);assert.equal(result[0].id,'ABCDEFGHIJK');
 assert.ok(!JSON.stringify(result).includes('teste'));
});
test('Falha de upstream e método impróprio não vazam chave',async()=>{
 await assert.rejects(collectVideos('teste',async()=>new Response('',{status:403})),/YouTube indisponível/);
 const res={writeHead(code){this.code=code},end(body){this.body=body}};
 await handler({method:'POST',url:'/'},res);assert.equal(res.code,405);
 await handler({method:'GET',url:'/?channel=other'},res);assert.equal(res.code,400);
});
