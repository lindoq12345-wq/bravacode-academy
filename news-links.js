export const radarOrigin = 'https://bravacode-academy.vercel.app';

export function articlePath(id) {
  if (typeof id !== 'string' || !/^[a-f0-9]{16}$/.test(id)) throw new TypeError('Identificador de notícia inválido.');
  return '/noticia-' + id + '.html';
}

export function articleShareUrl(id) {
  return radarOrigin + articlePath(id);
}

export function shortSummary(article, limit = 190) {
  const text = (article.dek || article.summary || '').trim().replace(/\s+/gu, ' ');
  if (text.length <= limit) return text;
  const excerpt = text.slice(0, limit - 1);
  const sentences = excerpt.match(/^.*[.!?](?=\s)/u);
  if (sentences) return sentences[0];
  return (excerpt.replace(/\s+\S*$/u, '') || excerpt).trimEnd() + '…';
}
