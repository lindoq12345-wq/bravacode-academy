// Catálogo do próprio canal Fé Diária — chave somente no servidor.
export const CHANNEL='UCJ6eY1HnnsnR2ZBMla02M0Q';
const ID=/^[A-Za-z0-9_-]{11}$/;
const TTL=900;
let cache,pending;
async function get(path,params,key,fetcher){
 const u=new URL('https://www.googleapis.com/youtube/v3/'+path);
 for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);
 u.searchParams.set('key',key);
 const r=await fetcher(u.href,{redirect:'error',signal:AbortSignal.timeout(4500)});
 if(!r.ok)throw Error('YouTube indisponível');
 const data=await r.json();
 if(!Array.isArray(data.items))throw Error('Resposta inválida');
 return data.items;
}
export function safeVideo(v,now=Date.now()){
 const s=v?.snippet,t=Date.parse(s?.publishedAt),status=v?.status;
 if(!ID.test(v?.id)||s?.channelId!==CHANNEL||status?.privacyStatus!=='public'||status?.madeForKids!==false||s.liveBroadcastContent!=='none'||!Number.isFinite(t)||t>now||typeof s.title!=='string'||!s.title.trim())return null;
 const m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(v.contentDetails?.duration||'');
 if(!m)return null;
 const duration=Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0);
 if(duration<=0)return null;
 return {id:v.id,title:s.title.slice(0,200),date:new Date(t).toISOString(),duration,embeddable:status.embeddable===true};
}
export async function collectVideos(key,fetcher=fetch,now=Date.now()){
 const uploads=await get('playlistItems',{part:'contentDetails',playlistId:'UU'+CHANNEL.slice(2),maxResults:'50'},key,fetcher);
 const ids=[...new Set(uploads.map(x=>x.contentDetails?.videoId).filter(x=>ID.test(x)))];
 if(!ids.length)return [];
 const videos=await get('videos',{part:'snippet,status,contentDetails',id:ids.join(',')},key,fetcher);
 return videos.filter(x=>ids.includes(x.id)).map(v=>safeVideo(v,now)).filter(Boolean).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
}
function send(req,res,code,body,ttl=0){
 res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':ttl?'public, max-age=60, s-maxage='+ttl:'no-store','X-Content-Type-Options':'nosniff'});
 res.end(req.method==='HEAD'?undefined:JSON.stringify(body));
}
export default async function handler(req,res){
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD','Cache-Control':'no-store'});res.end();return;}
 if(new URL(req.url||'/','http://localhost').search){send(req,res,400,{error:'invalid_query'});return;}
 const key=process.env.YOUTUBE_API_KEY;
 if(!key){send(req,res,503,{error:'youtube_unavailable',videos:[]});return;}
 const now=Date.now();
 if(cache&&now-cache.at<TTL*1000){send(req,res,200,cache.value,Math.max(1,Math.floor((TTL*1000-(now-cache.at))/1000)));return;}
 try{
  if(!pending)pending=collectVideos(key).finally(()=>{pending=null;});
  const videos=await pending;const value={channelId:CHANNEL,checkedAt:new Date().toISOString(),videos};
  cache={at:Date.now(),value};send(req,res,200,value,TTL);
 }catch{send(req,res,503,{error:'youtube_unavailable',videos:[]});}
}
