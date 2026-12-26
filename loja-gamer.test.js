import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const page=read('./loja-gamer.html');
test('Loja Gamer: 3 configurações, valores novos, compatibilidade e encomendas',()=>{
  assert.equal((page.match(/data-build="/g)||[]).length,3);
  assert.match(page,/R\$ 1\.930,23/);
  assert.match(page,/R\$ 2\.558,39/);
  assert.match(page,/Sob orçamento/);
  assert.match(page,/A320M AM4 DDR4/);
  assert.doesNotMatch(page,/R\$ (1\.830,23|3\.596,84|4\.294,33|6\.571,22)|A520/);
  assert.equal((page.match(/class="button build-cta" href="https:\/\/wa\.me\/5562981036811\?/g)||[]).length,3);
  assert.match(page,/sem frete/);
});
test('catálogo: 10 produtos, sem referências comerciais e fotos locais',()=>{
  assert.equal((page.match(/class="card product-card"/g)||[]).length,10);
  assert.doesNotMatch(page, /href="#lojas"|id="lojas"|Ver referências|Lojas de referência|Referência:|KaBuM!|Magalu|Amazon/);
  const external=[...page.matchAll(/href="(https:\/\/[^"]+)"/g)].map(m=>new URL(m[1]));
  assert.equal(external.filter(u=>['www.kabum.com.br','www.magazineluiza.com.br','www.amazon.com.br'].includes(u.hostname)).length,0);
  assert.ok(external.every(u=>!['tag','aff_id','affiliate','utm_source'].some(k=>u.searchParams.has(k))));
  for(const image of ['loja-gamer-muse-768.webp','loja-gamer-muse-1440.webp']){
    assert.ok(readFileSync(new URL(image,import.meta.url)).length>10000);
    assert.ok(page.includes(image));
    assert.ok(read('./build.mjs').includes(image));
  }
});
test('Loja Gamer acessível nos menus principais e no artefato',()=>{
  for(const file of ['index.html','noticias.html','radar-esporte.html','bravatv.html']){
    assert.match(read('./'+file),/href="\.\/loja-gamer\.html"[^>]*>Loja Gamer<\/a>/);
  }
  assert.match(read('./sitemap.xml'),/loja-gamer\.html/);
  for(const file of ['loja-gamer.html','loja-gamer.css','loja-gamer.js']) assert.ok(read('./build.mjs').includes(file));
});

test('três fotos ilustrativas individuais entregues no build',()=>{
  assert.equal((page.match(/class="build-photo"/g)||[]).length,3);
  for(const name of ['escritorio','gamer-leve','intermediario']){
    const image='loja-gamer-'+name+'.webp';
    assert.ok(readFileSync(new URL(image,import.meta.url)).length>10000);
    assert.ok(page.includes(image));
    assert.ok(read('./build.mjs').includes(image));
  }
});

test('Monte seu PC: preferências, orçamento e WhatsApp sem preço prometido',()=>{
  assert.match(page,/href="#monte-seu-pc">Monte seu PC<\/a>/);
  assert.match(page,/id="monte-seu-pc"/);
  assert.equal((page.match(/<select id="pc-/g)||[]).length,10);
  assert.match(page,/id="pc-whatsapp" class="button" href="https:\/\/wa\.me\/5562981036811\?/);
  assert.match(page,/As escolhas são preferências/);
  for(const id of ["pc-ssd","pc-hdd","pc-case","pc-monitor"]) assert.ok(page.includes(`id="${id}"`));
  assert.match(page,/Nenhuma compra é realizada neste site/);
});
