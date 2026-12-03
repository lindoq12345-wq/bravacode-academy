import test from 'node:test';
import assert from 'node:assert/strict';
import { SOURCES, fetchNews, parseRss } from './noticias-feed.js';

const now = Date.parse('2026-12-03T15:00:00Z');
const item = (title, link, pubDate = 'Thu, 03 Dec 2026 12:00:00 GMT') =>
  '<item><title>' + title + '</title><link>' + link + '</link><pubDate>' + pubDate + '</pubDate></item>';
const rss = (...parts) => '<rss version="2.0"><channel>' + parts.join('') + '</channel></rss>';

test('só aceita manchetes recentes com link HTTPS da própria fonte', () => {
  const source = SOURCES[0];
  const headlines = parseRss(rss(
    item('<![CDATA[IA &amp; pesquisa]]>', 'https://tecnoblog.net/noticias/projeto/?utm_source=feed'),
    item('Esse link não é da fonte', 'https://example.test/'),
    item('Fora da janela', 'https://tecnoblog.net/outros/', 'Fri, 06 Nov 2026 12:00:00 GMT'),
  ), source, now);
  assert.equal(headlines.length, 1);
  assert.equal(headlines[0].title, 'IA & pesquisa');
  assert.equal(headlines[0].category, 'ia');
  assert.equal(headlines[0].url, 'https://tecnoblog.net/noticias/projeto/');
});

test('retorna notícia única e continua se as outras fontes falharem', async () => {
  const article = item('Tecnologia nova', 'https://tecnoblog.net/noticias/projeto/');
  const data = await fetchNews({ now, fetchImpl: async (url, options) => {
    assert.equal(options.redirect, 'error');
    return url === SOURCES[0].feed ? new Response(rss(article, article)) : new Response('Falha', {status:503});
  }});
  assert.equal(data.items.length, 1);
  assert.deepEqual(data.sources.map(s => s.ok), [true, false, false]);
  assert.equal(data.checkedAt, '2026-12-03T15:00:00.000Z');
});
