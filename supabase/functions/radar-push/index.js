import webpush from 'npm:web-push@3.6.7';
import { Buffer } from 'node:buffer';
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { academy, newArticles, pushPayload, validateSubscription } from './rules.mjs';

const root = Deno.env.get('SUPABASE_URL');
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const base = root + '/rest/v1/';
const config = 'radar_push_config?singleton=eq.true';
const table = 'radar_push_subscriptions';
const cors = {
  'Access-Control-Allow-Origin': academy, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type', 'Cache-Control': 'no-store', Vary: 'Origin',
};
const reply = (obj, status=200) => Response.json(obj, { status, headers: cors });
const digest = token => createHash('sha256').update(token).digest('hex');
const sanitizeToken = token => typeof token === 'string' && /^[a-f0-9]{64}$/.test(token);
const when = ms => new Date(ms).toISOString();
function same(a,b) {
  return sanitizeToken(a) && sanitizeToken(b) && timingSafeEqual(Buffer.from(a),Buffer.from(b));
}
async function db(path, method='GET', body, prefer) {
  const response = await fetch(base+path, {
    method, headers: { apikey:key, Authorization:'Bearer '+key, 'Content-Type':'application/json',
      ...(prefer ? { Prefer:prefer } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal:AbortSignal.timeout(6500),
  });
  if (!response.ok) throw new Error('database '+response.status);
  return response.status===204 || response.headers.get('Content-Length')==='0' ? null : await response.json();
}
async function settings() {
  const [row] = await db(config+'&select=public_key,private_key,dispatch_token');
  if (!row) throw new Error('not initialized');
  if (row.public_key) return row;
  const keys = webpush.generateVAPIDKeys();
  const [updated] = await db(config+'&public_key=is.null', 'PATCH',
    { public_key:keys.publicKey, private_key:keys.privateKey }, 'return=representation');
  if (updated) return updated;
  return (await db(config+'&select=public_key,private_key,dispatch_token'))[0];
}

async function deliver(row, payload, keys) {
  const query = table+'?id=eq.'+row.id;
  const subscription = validateSubscription(row.subscription);
  if (!subscription) { await db(query,'DELETE'); return false; }
  let response;
  try {
    const output = webpush.generateRequestDetails(subscription,JSON.stringify(payload),{
      TTL:21600, urgency:'normal',
      topic:'radar-bravacode', vapidDetails:{
        subject:academy, publicKey:keys.public_key, privateKey:keys.private_key,
      },
    });
    const headers = new Headers(output.headers);
    headers.delete('Content-Length');
    response = await fetch(output.endpoint,{
      method:'POST', headers, body:output.body, redirect:'error',
      signal:AbortSignal.timeout(5000),
    });
  } catch { /* Delivery is retried without advancing the cursor. */ }
  if (response?.ok) {
    await db(query,'PATCH',{ last_seen:payload.cursor, retry_at:null, last_active:when(Date.now()) });
    return true;
  }
  if ([404,410].includes(response?.status)) await db(query,'DELETE');
  else await db(query,'PATCH',{ retry_at:when(Date.now()+30*60_000) });
  return false;
}
async function dispatch(request) {
  const presented = request.headers.get('x-radar-dispatch');
  if (!sanitizeToken(presented)) return reply({ error:'forbidden' },403);
  const keys = await settings();
  if (!same(presented,keys.dispatch_token)) return reply({ error:'forbidden' },403);
  const now = Date.now();
  const [lease] = await db(config+'&lease_until=lt.'+encodeURIComponent(when(now)), 'PATCH',
    { lease_until:when(now+4*60_000) }, 'return=representation');
  if (!lease) return reply({ busy:true });
  try {
    await db(table+'?last_active=lt.'+encodeURIComponent(when(now-180*24*3600_000)),'DELETE');
    const feed = await fetch(academy+'/api/noticias', { cache:'no-store', signal:AbortSignal.timeout(10000) });
    if (!feed.ok) return reply({ error:'feed indisponível' },503);
    const articles = newArticles(await feed.json(),now);
    if (!articles.length) return reply({ sent:0 });
    const stamp = encodeURIComponent(when(articles[0].date));
    const rows = await db(table+'?select=id,subscription,last_seen&last_seen=lt.'+stamp+
      '&or=(retry_at.is.null,retry_at.lt.'+encodeURIComponent(when(now))+')&order=last_seen.asc,id.asc&limit=60');
    let sent = 0;
    for (let i=0;i<rows.length;i+=12) {
      const done = await Promise.allSettled(rows.slice(i,i+12).map(row => {
        const payload = pushPayload(articles,row.last_seen);
        if (!payload) return false;
        return deliver(row,{ ...payload, cursor:when(articles[0].date) },keys);
      }));
      sent += done.filter(result => result.status==='fulfilled' && result.value).length;
    }
    return reply({ sent, processed:rows.length });
  } finally {
    await db(config+'&lease_until=eq.'+encodeURIComponent(lease.lease_until),'PATCH',{ lease_until:when(now) });
  }
}

Deno.serve(async request => {
  const action = new URL(request.url).searchParams.get('action');
  try {
    if (action==='dispatch') return request.method==='POST' ? await dispatch(request) : reply({},405);
    if (request.headers.get('Origin') !== academy) return reply({ error:'origin' },403);
    if (request.method==='OPTIONS') return new Response(null,{ status:204,headers:cors });
    if (action==='config' && request.method==='GET') return reply({ publicKey:(await settings()).public_key });
    if (request.method!=='POST' || !['subscribe','unsubscribe'].includes(action)) return reply({},405);
    const reader = request.body?.getReader();
    if (!reader) return reply({},400);
    const decoder = new TextDecoder();
    let text = '', length = 0;
    for (;;) {
      const { done,value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length>4096) { await reader.cancel(); return reply({},413); }
      text += decoder.decode(value,{ stream:true });
    }
    let input;
    try { input = JSON.parse(text+decoder.decode()); } catch { return reply({},400); }
    if (!sanitizeToken(input?.token)) return reply({},400);
    const tokenHash = digest(input.token);
    if (action==='unsubscribe') {
      await db(table+'?token_hash=eq.'+tokenHash,'DELETE');
      return reply({ saved:false });
    }
    const subscription = validateSubscription(input.subscription);
    if (!subscription) return reply({ error:'dispositivo incompatível' },400);
    const pepper = (await settings()).dispatch_token;
    const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';
    const rateKey = createHmac('sha256',pepper).update(ip.slice(0,80)).digest('hex');
    const ok = await db('rpc/brava_radar_register_push','POST',{
      p_subscription:subscription, p_token:tokenHash, p_rate:rateKey,
    });
    return ok ? reply({ saved:true }) : reply({ error:'limite de ativações' },429);
  } catch {
    return reply({ error:'avisos temporariamente indisponíveis' },503);
  }
});
