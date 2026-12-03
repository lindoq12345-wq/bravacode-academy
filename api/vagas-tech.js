import { fetchVagas, VAGAS_CACHE_CONTROL } from '../vagas-feed.js';

export default async function handler(request, response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    response.setHeader('Cache-Control', 'no-store');
    response.status(405).end();
    return;
  }
  const result = await fetchVagas();
  response.setHeader('Cache-Control', result.sources.every(source => source.ok) ? VAGAS_CACHE_CONTROL : 'no-store');
  response.status(result.sources.some(source => source.ok) ? 200 : 503).json(result);
}
