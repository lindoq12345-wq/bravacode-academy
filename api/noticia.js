import { readFile } from 'node:fs/promises';
import { publishedArticle, NEWS_CACHE } from '../noticias-feed.js';
import { renderLocalizedArticlePage } from '../news-preview.js';

export default async function handler(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const { id, capa, idioma } = request.query;
  const article = publishedArticle(id);
  if (!article) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }).end('Notícia indisponível.');
    return;
  }
  const isCover = capa === '1';
  let body;
  if (request.method === 'GET') {
    if (isCover) {
      const { renderCover } = await import('../news-cover.js');
      body = await renderCover(article);
    } else {
      const template = await readFile(new URL('../noticias.html', import.meta.url), 'utf8');
      body = await renderLocalizedArticlePage(template, article, idioma);
    }
  }
  response.writeHead(200, { 'Content-Type': isCover ? 'image/png' : 'text/html; charset=utf-8', 'Cache-Control': NEWS_CACHE });
  response.end(body);
}
