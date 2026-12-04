import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { newArticles, pushPayload, validateSubscription } from './supabase/functions/radar-push/rules.mjs';

const keys = { p256dh:'B'+'a'.repeat(86), auth:'a'.repeat(22) };
const ids = ['aaaaaaaaaaaaaaaa','bbbbbbbbbbbbbbbb','cccccccccccccccc'];
const entry = (id,time,title=id) => ({ id, title, publishedAt:new Date(time).toISOString() });
test('aceita somente serviços conhecidos e endpoints de inscrição HTTPS', () => {
  for (const endpoint of ['https://fcm.googleapis.com/fcm/send/Abc:984-a',
    'https://updates.push.services.mozilla.com/wpush/v2/Token_',
    'https://web.push.apple.com/Token_', 'https://x.notify.windows.com/?token=abc']) {
    assert.equal(validateSubscription({ endpoint, keys })?.endpoint,endpoint);
  }
  for (const endpoint of ['https://fcm.googleapis.com.com/fcm/send/a','https://fcm.googleapis.com@evil.test/fcm/send/a',
    'https://fcm.googleapis.com:444/fcm/send/a','http://fcm.googleapis.com/fcm/send/a',
    'https://fcm.googleapis.com/admin','https://fcm.googleapis.com/fcm/send/%2Fa',
    'https://fcm.googleapis.com/fcm/send/a?redirect=1','https://127.0.0.1/fcm/send/a']) {
    assert.equal(validateSubscription({ endpoint,keys }),null);
  }
  assert.equal(validateSubscription({ endpoint:'https://fcm.googleapis.com/fcm/send/a',keys:null }),null);
});
test('agrupa apenas artigos novos, sem notificar histórico, itens futuros ou duplicados', () => {
  const now=Date.parse('2026-12-04T17:00:00Z');
  const list=newArticles({ items:[
    entry(ids[0],now-4000),entry(ids[1],now-1000,'Mais recente'),
    entry(ids[2],now+1),entry(ids[1],now-1000,'Mais recente'),
    entry('dddddddddddddddd',now-90_000_000),
  ] },now);
  assert.deepEqual(list.map(x=>x.id),[ids[1],ids[0]]);
  assert.equal(pushPayload(list,new Date(now)),null);
  assert.deepEqual(pushPayload(list,new Date(now-5000)),{ id:ids[1], title:'Mais recente', count:2 });
  assert.deepEqual(pushPayload(list,new Date(now-3500)),{ id:ids[1], title:'Mais recente', count:1 });
});
test('worker mostra aviso e abre só a notícia interna, inclusive com o site fechado', async () => {
  const handlers = {};
  const origin = 'https://bravacode-academy.vercel.app';
  const noted = [], opened=[];
  const context = { URL, self:{
    location:{origin}, addEventListener(name,fn){ handlers[name]=fn; },
    registration:{ async showNotification(...args){noted.push(args);} },
    clients:{ async matchAll(){return[];}, async openWindow(value){opened.push(value);} },
  } };
  vm.runInNewContext(await readFile(new URL('./service-worker.js',import.meta.url),'utf8'),context);
  let later;
  handlers.push({ data:{ json:()=>({id:ids[0],title:'Nova edição',count:3,url:'https://externo.invalid'}) }, waitUntil(p){later=p;} });
  await later;
  assert.equal(noted[0][0],'Radar BravaCode');
  assert.equal(noted[0][1].body,'Nova edição (+2 no Radar)');
  handlers.notificationclick({ notification:{ close(){}, data:noted[0][1].data }, waitUntil(p){later=p;} });
  await later;
  assert.deepEqual(opened,[origin+'/noticias.html#noticia-'+ids[0]]);
  handlers.notificationclick({ notification:{ close(){}, data:{id:'https://externo.invalid'} }, waitUntil(){assert.fail();} });
});
