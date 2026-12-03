import { fetchNews, NEWS_CACHE } from '../noticias-feed.js';

export default async function handler(request, response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    response.setHeader('Cache-Control', 'no-store');
    response.status(405).end();
    return;
  }
  const result = await fetchNews();
  response.setHeader('Cache-Control', result.sources.every(source => source.ok) ? NEWS_CACHE : 'no-store');
  response.status(result.sources.some(source => source.ok) ? 200 : 503).json(result);
}
