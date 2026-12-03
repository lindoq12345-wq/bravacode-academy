import { createHash } from 'node:crypto';

export const NEWS_CACHE = 'public, max-age=300, s-maxage=1800, stale-while-revalidate=300';
export const SOURCES = Object.freeze([
  { id: 'tecnoblog', name: 'Tecnoblog', lang: 'pt-BR', feed: 'https://tecnoblog.net/feed/', home: 'https://tecnoblog.net/', hosts: ['tecnoblog.net', 'www.tecnoblog.net'] },
  { id: 'openai', name: 'OpenAI News', lang: 'en', feed: 'https://openai.com/news/rss.xml', home: 'https://openai.com/news/', hosts: ['openai.com', 'www.openai.com'] },
  { id: 'github', name: 'GitHub Changelog', lang: 'en', feed: 'https://blog.github.com/changelog/feed/', home: 'https://github.blog/changelog/', hosts: ['github.blog', 'blog.github.com'] },
]);

function plain(value) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, '').replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (match, token) => {
      if (token[0] !== '#') return named[token] ?? match;
      const numeric = /^#x/i.test(token) ? Number.parseInt(token.slice(2), 16) : Number(token.slice(1));
      return Number.isInteger(numeric) && numeric > 0 && numeric <= 0x10ffff ? String.fromCodePoint(numeric) : '';
    }).replace(/\s+/g, ' ').trim();
}
const field = (item, key) => item.match(new RegExp('<' + key + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + key + '>', 'i'))?.[1] ?? '';
function safeUrl(link, source) {
  try {
    const url = new URL(link);
    if (url.protocol !== 'https:' || !source.hosts.includes(url.hostname) || url.username || url.password || url.port) return null;
    url.search = '';
    url.hash = '';
    return url.href;
  } catch { return null; }
}

export function parseRss(xml, source, now = Date.now()) {
  if (!/<rss\b[^>]*>/i.test(xml) || !/<channel\b/i.test(xml)) throw new Error('RSS inválido');
  const items = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0, 35);
  return items.flatMap(([, item]) => {
    const title = plain(field(item, 'title')).slice(0, 190);
    const url = safeUrl(plain(field(item, 'link')), source);
    const created = Date.parse(plain(field(item, 'pubDate')));
    if (!title || !url || !Number.isFinite(created) || created > now + 15 * 60_000 || created < now - 14 * 86400_000) return [];
    const category = source.id === 'openai' || /\b(?:ia|ai|chatgpt|gemini|copilot|claude|llm[s]?|inteligência artificial|artificial intelligence)\b/iu.test(title)
      ? 'ia' : source.id === 'github' ? 'dev' : 'tech';
    return [{ id: createHash('sha256').update(url).digest('hex').slice(0, 16), title, url, source: source.name, category, lang: source.lang, publishedAt: new Date(created).toISOString() }];
  });
}

async function readBounded(response) {
  if (!response.body) throw new Error('feed vazio');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0, result = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return result + decoder.decode();
      bytes += value.byteLength;
      if (bytes > 1_500_000) throw new Error('feed grande demais');
      result += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function fetchNews({ fetchImpl = fetch, now = Date.now(), timeoutMs = 10000 } = {}) {
  const result = await Promise.all(SOURCES.map(async (source) => {
    try {
      const response = await fetchImpl(source.feed, {
        redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
        headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
      });
      if (!response.ok || response.redirected || (response.url && response.url !== source.feed)) throw new Error('feed indisponível');
      return { name: source.name, ok: true, items: parseRss(await readBounded(response), source, now) };
    } catch {
      return { name: source.name, ok: false, items: [] };
    }
  }));
  const items = [...new Map(result.flatMap(source => source.items).map(item => [item.id, item])).values()]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 60);
  return { items, sources: result.map(({ name, ok }) => ({ name, ok })), checkedAt: new Date(now).toISOString() };
}
