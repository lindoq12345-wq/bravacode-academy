import { safeStream } from "../radio-radar-core.js";

export function radioCatalogRequest(requestUrl) {
  const inParams = new URL(requestUrl,"https://example.invalid").searchParams;
  if (inParams.get("lista") === "paises") return {path:"countries",query:new URLSearchParams()};
  const query = new URLSearchParams({order:"votes",limit:"18"});
  const name = inParams.get("name")?.trim().slice(0,80);
  const countrycode = inParams.get("countrycode")?.toUpperCase();
  const tag = inParams.get("tag")?.trim().slice(0,60);
  const offset = inParams.get("offset") || "";
  if (name) query.set("name",name);
  if (/^[A-Z]{2}$/.test(countrycode ?? "")) query.set("countrycode",countrycode);
  if (tag) query.set("tag",tag);
  if (/^\d{1,5}$/.test(offset)) query.set("offset",offset);
  return {path:"stations",query};
}

export function mapRadioCatalog(path,data) {
  if (path === "countries") return (Array.isArray(data) ? data : []).filter(item=>/^[A-Z]{2}$/.test(item?.code ?? "") && typeof item.name==="string")
    .slice(0,260).map(item=>({code:item.code,name:item.name.slice(0,100)}));
  const stations = (Array.isArray(data?.stations) ? data.stations : []).slice(0,18).flatMap(item=>{
    const url=safeStream(item?.url_resolved||item?.url);
    if (!url || typeof item.stationuuid!=="string" || typeof item.name!=="string") return [];
    return [{id:item.stationuuid.slice(0,80),name:item.name.trim().slice(0,140)||"Rádio sem nome",
      country:typeof item.country==="string"?item.country.slice(0,90):"",url}];
  });
  const nextOffset=Number.isSafeInteger(data?.nextOffset)?data.nextOffset:0;
  return {stations,nextOffset,hasMore:Boolean(data?.hasMore && nextOffset>0 && nextOffset<=99999)};
}

export default async function handler(req,res) {
  const send = (status,body,cache="no-store") => {
    res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":cache});
    res.end(req.method==="HEAD"?undefined:JSON.stringify(body));
  };
  if (!["GET","HEAD"].includes(req.method)) {
    res.setHeader("Allow","GET, HEAD");
    return send(405,{error:"Método não permitido."});
  }
  const {path,query}=radioCatalogRequest(req.url);
  try {
    const upstream=await fetch("https://radio-brava.vercel.app/api/" + path + "?" + query,
      {headers:{Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(7000)});
    if (!upstream.ok) throw new Error("catalog");
    return send(200,mapRadioCatalog(path,await upstream.json()),"public, max-age=30, s-maxage=180, stale-while-revalidate=60");
  } catch { return send(502,{error:"O catálogo está indisponível agora."}); }
}
