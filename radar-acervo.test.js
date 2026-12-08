import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { displayRadarStory } from './radar-acervo.js';
import { normalizeRadarTranslations } from './radar-translation-schema.js';
import { renderLocalizedArticlePage } from './news-preview.js';
import { publishedArticle } from './noticias-feed.js';

const when = Date.parse('2026-12-09T00:00:00Z');
const template = await readFile(new URL('./noticias.html', import.meta.url), 'utf8');

test('HTML da matéria traduzida traz conteúdo já em chinês, navegação sem JS e prévia canônica original', async () => {
  const id = 'ccda64b7f920fc77';
  const original = publishedArticle(id, when);
  const html = await renderLocalizedArticlePage(template, original, 'zh-CN');
  assert.match(html, /<html lang="zh-CN"/);
  assert.match(html, /<h1 lang="zh-CN">中共中央任命张国清/);
  assert.match(html, /<noscript><nav[^>]*aria-label="语言"/);
  assert.ok(html.includes('href="/noticia-' + id + '.html?idioma=ru"'));
  assert.ok(html.includes('<link rel="canonical" href="https://bravacode-academy.vercel.app/noticia-' + id + '.html">'));
  assert.ok(html.includes('og:title" content="' + original.title));
});

test('traduções vazias, desconhecidas e não revisadas não substituem o original', () => {
  const article = { id: '0123456789abcdef', title: 'Título de teste', summary: 'Texto de teste.', importance: 'Contexto.' };
  assert.equal(normalizeRadarTranslations({ extra: { title: 'Invalid', summary: 'Invalid', importance: 'Invalid' },
    'zh-CN': { title: '有标题', summary: '有摘要', importance: ' ' } }), null);
  const fields = { title: 'Checked title', summary: 'Summary.', importance: 'Context.' };
  const localized = displayRadarStory({ ...article, translations: { en: fields } }, 'en');
  assert.equal(localized.lang, 'en');
  assert.equal(localized.dek, '');
  const fallback = displayRadarStory(article, 'es');
  assert.equal(fallback.lang, 'pt-BR');
  assert.equal(fallback.summary, article.summary);
  const gpt = publishedArticle('edc5bb977e74e241', when);
  assert.match(displayRadarStory(gpt, 'en').summary, /Astra and Sol/);
  assert.equal(displayRadarStory({ ...gpt, summary: 'Texto atualizado em português.' }, 'en').lang, 'pt-BR');
});
