import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { publishedArticle, fetchNews } from './noticias-feed.js';
import { articleShareUrl, shortSummary } from './news-links.js';
import { renderCover } from './news-cover.js';
import { coverUrl, renderArticlePage } from './news-preview.js';

const [first, second] = fetchNews({ now: Date.UTC(2026, 11, 8) }).items;
const template = await readFile(new URL('./noticias.html', import.meta.url), 'utf8');

test('cada matéria publicada oferece metadados no HTML e uma capa PNG diferente', async () => {
  const images = [];
  for (const article of [first, second]) {
    const html = renderArticlePage(template, article);
    assert.ok(html.includes(`rel="canonical" href="${articleShareUrl(article.id)}"`));
    for (const key of ['property="og:image"', 'name="twitter:image"']) {
      assert.ok(html.includes(`${key} content="${coverUrl(article)}"`));
    }
    assert.ok(!html.includes('bravacode-social.png'));
    assert.equal(publishedArticle(article.id, Date.parse(article.publishedAt) - 1), null);
    const png = await renderCover(article);
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    images.push(png);
  }
  assert.notDeepEqual(images[0], images[1]);
});

test('o resumo respeita a linha fina, caracteres especiais e correções da edição', () => {
  const article = { ...first, title: 'IA & educação', dek: '', summary: 'Ação <local> com "aspas". ' + 'Outra frase longa. '.repeat(15) };
  const html = renderArticlePage(template, article);
  assert.ok(html.includes('og:title" content="IA &amp; educação"'));
  assert.ok(html.includes('og:description" content="Ação &lt;local&gt; com &quot;aspas&quot;.'));
  assert.ok(shortSummary(article).length <= 190);
  const updated = { ...article, dek: 'Resumo da atualização.' };
  assert.equal(shortSummary(updated), updated.dek);
  assert.notEqual(coverUrl(article), coverUrl(updated));
  assert.equal(publishedArticle('inexistente'), null);
});
