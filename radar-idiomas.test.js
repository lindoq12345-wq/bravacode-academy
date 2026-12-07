import assert from 'node:assert/strict';
import test from 'node:test';
import { radarLocale, radarText, saveRadarLocale } from './radar-idiomas.js';
import { localizeRadarStory } from './radar-traducoes.js';
import { articleSocialLinks } from './news-community.js';
import { publishedArticle } from './noticias-feed.js';

test('Radar aceita só os idiomas disponíveis e respeita o idioma explícito do link', () => {
  const storage = new Map();
  const local = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
  assert.equal(radarLocale(null, local), 'pt-BR');
  assert.equal(saveRadarLocale('ru', local), true);
  assert.equal(radarLocale(null, local), 'ru');
  assert.equal(radarLocale('zh-CN', local), 'zh-CN');
  assert.equal(saveRadarLocale('es', local), false);
  assert.equal(radarLocale('fr', null), 'pt-BR');
  assert.equal(radarText('zh-CN', 'language'), '语言');
});

test('traduções preservam data, endereço canônico, identificadores e fontes originais', () => {
  const now = Date.parse('2026-12-08T00:00:00Z');
  const id = 'ccda64b7f920fc77';
  const original = publishedArticle(id, now);
  const zh = localizeRadarStory(original, 'zh-CN');
  assert.match(zh.title, /^中共中央任命张国清/);
  for (const key of ['id', 'publishedAt', 'sources', 'country', 'worldRegion']) assert.equal(zh[key], original[key]);
  assert.match(localizeRadarStory(original, 'ru').title, /Китая/);
  assert.match(localizeRadarStory(original, 'en').title, /Shanghai/);
  assert.equal(localizeRadarStory({ id: '__proto__', title: 'Sem tradução' }, 'en').lang, 'pt-BR');

  const links = articleSocialLinks(zh);
  const x = new URL(links.x);
  assert.equal(x.searchParams.get('url'), 'https://bravacode-academy.vercel.app/noticia-ccda64b7f920fc77.html?idioma=zh-CN');
  assert.match(x.searchParams.get('text'), /^中共中央/);
});
