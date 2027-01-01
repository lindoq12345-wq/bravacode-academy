// Adaptação do api/youtube-live.js da BravaTV, apenas canais religiosos.
// A chave fica na configuração de ambiente da Vercel; nunca no cliente.
// 24 playlistItems + até 5 videos.list agrupados por ciclo = 29 unidades;
// com cache compartilhado de 15 min ~2784 unidades/dia (1 ciclo a cada 15 min).
export const CHANNELS=Object.freeze([
  {
    "id": "UCfYrK5JU5EznsnK3wQE7iIg",
    "preferred": "4CAmwaFJo6k"
  },
  {
    "id": "UCVrKQMmA2ew9LFzeIDaOFgw",
    "preferred": "37tiRQro854"
  },
  {
    "id": "UCumLnAQDlMZ_CVbuGNwkgBg",
    "preferred": "_4XT92o4LyI"
  },
  {
    "id": "UC7MUmXqD_kEChxYFME0bdtg"
  },
  {
    "id": "UC_OaSsAydgSIjUtjYn9qLog",
    "preferred": "l2_O7pDT0Fg"
  },
  {
    "id": "UCBpwS_TPjdLt_FLgl0ZtZAg",
    "preferred": "K9Xcfc8M_7M"
  },
  {
    "id": "UC4zrsx9oCWPANniy23F2iIw"
  },
  {
    "id": "UCdB5obv0acug-GcANICp_gA"
  },
  {
    "id": "UCW8b9TqSFP5osoO7oKmojWg"
  },
  {
    "id": "UC1GVT3DIkD32CibVRGpJd5g"
  },
  {
    "id": "UCvBOqRnu4H_xI6vyVFEO3Qw"
  },
  {
    "id": "UC-INGR3vCYeXWK217vFFPeg"
  },
  {
    "id": "UCIOosFcrtBhEwlVeGcYSqiQ"
  },
  {
    "id": "UCXwJsS7O_G5NoPtmRU1QVKA"
  },
  {
    "id": "UCAUglmSESHH79_4vPjL_I-Q"
  },
  {
    "id": "UCVbstcy-kIu5DCGfkmqMHaA"
  },
  {"id":"UCq7QhnR3nvvnzF_9MwrqnsA","preferred":"PNhVhmkyqFw"},
  {"id":"UCKdKqdPhuSzEmiYiM1bQ89w"},
  {"id":"UC9_P8UgE6lExmkrzH4g2L8A"},
  {"id":"UCox7QdNwvjJcqMbWp2M3fdw","preferred":"MYR-TCl9zyE"},
  {"id":"UCILw5I5fCce9B0npA5s8Yag"},
  {"id":"UClQVpDkRWOHR8wAktRFHEUQ"},
  {"id":"UCoX-rEfA140B2ouk10BGcGQ"},
  {"id":"UCEez5_ZNq-qLFyNTPki_Wfw"}
]);
const VIDEO_ID=/^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID=/^UC[A-Za-z0-9_-]{22}$/;
export const CACHE_SECONDS = 900;
const API = 'https://www.googleapis.com/youtube/v3';
let cache = null, pending = null;
export function clearLiveCache(){cache=null;pending=null;}
export function playlistId(id){return CHANNEL_ID.test(id)?'UU'+id.slice(2):null;}
export function classify(video, channelId, now=Date.now()){
  if(!video||!VIDEO_ID.test(video.id)||video.snippet?.channelId!==channelId||video.status?.privacyStatus!=='public')return null;
  const d=video.liveStreamingDetails;
  if(!d||d.actualEndTime||video.snippet?.liveBroadcastContent!=='live' || !d.actualStartTime)return null;
  const started=Date.parse(d.actualStartTime);
  if(!Number.isFinite(started)||started>now)return null;
  return {videoId:video.id,title:String(video.snippet?.title||'Transmissão oficial').slice(0,200),embeddable:video.status?.embeddable===true&&video.status?.madeForKids===false};
}
export function classifyReplay(video,channelId,now=Date.now()){
  if(!video||!VIDEO_ID.test(video.id)||video.snippet?.channelId!==channelId||video.status?.privacyStatus!=='public'||(video.status?.embeddable!==true||video.status?.madeForKids!==false))return null;
  const d=video.liveStreamingDetails,start=Date.parse(d?.actualStartTime),end=Date.parse(d?.actualEndTime);
  if(video.snippet?.liveBroadcastContent!=='none'||!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end>now||now-end>72*3600000)return null;
  return {videoId:video.id,title:String(video.snippet?.title||'Reprise oficial').slice(0,200),endedAt:new Date(end).toISOString(),embeddable:true};
}
async function fetchJson(path, params, key, fetcher){
  const u=new URL(API+'/'+path);
  for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));
  u.searchParams.set('key',key);
  const res=await fetcher(u.toString(),{signal:AbortSignal.timeout(9000),redirect:'error'});
  if(!res.ok)throw Error('Fonte indisponível');
  return res.json();
}
export async function collectLive(key, fetcher=fetch, now=Date.now()){
  const lists=await Promise.all(CHANNELS.map(async c=>{
    try{
      const r=await fetchJson('playlistItems',{part:'contentDetails',playlistId:playlistId(c.id),maxResults:10},key,fetcher);
      const ids=(r.items||[]).map(v=>v.contentDetails?.videoId).filter(v=>VIDEO_ID.test(v));
      if(c.preferred&&VIDEO_ID.test(c.preferred))ids.unshift(c.preferred);
      return {c,ids:[...new Set(ids)],ok:true};
    }catch{return {c,ids:c.preferred?[c.preferred]:[],ok:false};}
  }));
  const ids=[...new Set(lists.flatMap(l=>l.ids))], results=new Map(), checked=new Set();
  for(let i=0;i<ids.length;i+=50){
    const group=ids.slice(i,i+50);
    try{
      const r=await fetchJson('videos',{part:'snippet,status,liveStreamingDetails',id:group.join(',')},key,fetcher);
      for(const id of group)checked.add(id);
      for(const v of r.items||[])if(group.includes(v.id))results.set(v.id,v);
    }catch{/* Não marca como encerrado o que não conseguiu consultar. */}
  }
  const channels=lists.map(({c,ids,ok})=>{
    const lives=ids.map(id=>classify(results.get(id),c.id,now)).filter(Boolean);
    const complete=ok&&ids.every(id=>checked.has(id));
    const state=lives.length?'live':complete?'offline':'unknown';
    const replays=state==='offline'?ids.map(id=>classifyReplay(results.get(id),c.id,now)).filter(Boolean).sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt)).slice(0,1):[];
    return {id:c.id,state,lives,replays};
  });
  return {checkedAt:new Date(now).toISOString(),contentSafety:'non-child-confirmed',channels};
}
function send(req,res,code,body,seconds=0){
  res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':seconds?'public, max-age=60, s-maxage='+seconds:'no-store','X-Content-Type-Options':'nosniff'});
  res.end(req.method==='HEAD'?undefined:JSON.stringify(body));
}
export default async function handler(req,res){
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD','Cache-Control':'no-store'});res.end();return;}
  if(new URL(req.url||'/', 'http://localhost').search){send(req,res,400,{error:'invalid_query'});return;}
  const key=process.env.YOUTUBE_API_KEY;
  if(!key){send(req,res,503,{error:"youtube_api_key_missing",channels:[]});return;}
  const now=Date.now();
  if(cache&&now-cache.at<CACHE_SECONDS*1000){send(req,res,200,cache.value,Math.max(1,Math.floor((CACHE_SECONDS*1000-(now-cache.at))/1000)));return;}
  try{
    if(!pending)pending=collectLive(key).finally(()=>{pending=null;});
    const value=await pending;
    if(value.channels.every(c=>c.state==='unknown')){send(req,res,503,{error:'youtube_unavailable',channels:value.channels});return;}
    cache={at:Date.now(),value};send(req,res,200,value,CACHE_SECONDS);
  }catch{send(req,res,503,{error:'youtube_unavailable',channels:[]});}
}
