import { createHash } from 'node:crypto';
import { editorialItems } from './noticias-edicao.js';
import { normalizeRadarTranslations } from './radar-translation-schema.js';
import { worldLocation } from './news-geography.js';

export const NEWS_CACHE = 'public, max-age=60, s-maxage=120, stale-while-revalidate=60';
const CATEGORIES = new Set(['politica', 'economia', 'esportes', 'entretenimento', 'tech', 'ia', 'filosofia']);
const CARD_DESKS = new Set(['vagas', 'em-alta', 'tecnologia', 'entretenimento', 'auto']);
const REGIONS = new Set(['brasil', 'mundo']);
const BRAZIL_REGIONS = new Set(['norte', 'nordeste', 'centro-oeste', 'sudeste', 'sul']);
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/i;
const BREAKING_MS = 6 * 3600_000;
const text = (value, limit) => typeof value === 'string' && value.trim().length <= limit ? value.trim() : '';

function normalizeSource(source) {
  if (!source || !text(source.name, 100) || !ISO_DAY.test(source.publishedAt)) return null;
  const date = new Date(source.publishedAt);
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== source.publishedAt) return null;
  try {
    const url = new URL(source.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.pathname === '/' || !url.hostname.includes('.')) return null;
    return { name: source.name.trim(), url: url.href, publishedAt: source.publishedAt };
  } catch { return null; }
}

function sourceDomain(source) {
  const labels = new URL(source.url).hostname.split('.');
  const secondLevel = ['co', 'com', 'org', 'gov', 'govt', 'ac', 'edu', 'net'].includes(labels.at(-2));
  return labels.slice(labels.at(-1).length === 2 && secondLevel ? -3 : -2).join('.');
}

const publicId = slug => createHash('sha256').update(slug).digest('hex').slice(0, 16);

export function publishedArticle(id, now = Date.now()) {
  if (typeof id !== 'string' || !/^[a-f0-9]{16}$/.test(id)) return null;
  const item = editorialItems.find(record => publicId(record.id) === id);
  return item ? normalizeItem(item, now) : null;
}

function normalizeItem(item, now) {
  if (!item || !/^[a-z0-9][a-z0-9-]{1,79}$/.test(item.id) || !CATEGORIES.has(item.category) || !REGIONS.has(item.region) ||
      !ISO_INSTANT.test(item.publishedAt) || !Array.isArray(item.sources) || !item.sources.length || item.sources.length > 8) return null;
  const title = text(item.title, 145), summary = text(item.summary, 1250), importance = text(item.importance, 850);
  const created = Date.parse(item.publishedAt);
  if (!title || !summary || !importance || !Number.isFinite(created) || created > now) return null;
  const sources = item.sources.map(normalizeSource);
  const latestSourceDay = new Date(created + 86400_000).toISOString().slice(0, 10);
  if (sources.some(source => !source || source.publishedAt > latestSourceDay) || new Set(sources.map(source => source.url)).size !== sources.length) return null;
  const recentDay = new Date(created - 86400_000).toISOString().slice(0, 10);
  const breakingSources = new Set(sources.filter(source => source.publishedAt >= recentDay).map(sourceDomain));
  // Dois domínios são uma salvaguarda básica; a independência e a confirmação dos fatos são verificadas na edição.
  const breaking = item.breaking === true && now - created < BREAKING_MS && breakingSources.size >= 2;
  const featured = typeof item.featuredUntil === 'string' && ISO_INSTANT.test(item.featuredUntil) && Date.parse(item.featuredUntil) > now;
  const translations = normalizeRadarTranslations(item.translations);
  return {
    ...(translations ? { translations } : {}),
    ...(CARD_DESKS.has(item.desk) ? { desk: item.desk } : {}),
    ...(typeof item.cardUntil === 'string' && ISO_INSTANT.test(item.cardUntil) ? { cardUntil: item.cardUntil } : {}),
    id: publicId(item.id), title, summary, importance,
    source: sources[0].name, url: sources[0].url, sources, category: item.category, region: item.region, lang: 'pt-BR',
    publishedAt: new Date(created).toISOString(), breaking, featured,
    ...(item.region === 'brasil' && BRAZIL_REGIONS.has(item.brazilRegion) ? { brazilRegion: item.brazilRegion } : {}),
    ...(item.region === 'mundo' ? worldLocation(item.country, item.worldRegion) : null),
    ...(text(item.dek, 230) ? { dek: text(item.dek, 230) } : {}),
    ...(typeof item.museInvite === 'string' && /^[A-Z0-9]{6}$/.test(item.museInvite) ? { museInvite: item.museInvite } : {}),
  };
}

function uniqueArticles(items, now) {
  const articles = new Map();
  for (const record of items) {
    const article = normalizeItem(record, now);
    if (article && !articles.has(article.id)) articles.set(article.id, article);
  }
  return [...articles.values()];
}

export function fetchNews({ items = editorialItems, now = Date.now() } = {}) {
  const current = uniqueArticles(items, now)
    .sort((a, b) => Number(b.breaking) - Number(a.breaking) || Number(b.featured) - Number(a.featured) || b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 100);
  return {
    items: current, sources: [{ name: 'Redação Radar em Foco', ok: true }],
    checkedAt: current.reduce((latest, item) => !latest || item.publishedAt > latest ? item.publishedAt : latest, null),
  };
}

export function fetchArchive({ items = editorialItems, now = Date.now(), before = null } = {}) {
  const records = uniqueArticles(items, now).sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt) || b.id.localeCompare(a.id));
  if (before !== null && (typeof before !== 'string' || !/^[a-f0-9]{16}$/.test(before))) return null;
  const start = before === null ? 0 : records.findIndex(item => item.id === before) + 1;
  if (before !== null && start === 0) return null;
  const page = records.slice(start, start + 30);
  return {
    items: page, checkedAt: records[0]?.publishedAt ?? null,
    sources: [{ name: 'Redação Radar em Foco', ok: true }],
    nextBefore: start + page.length < records.length ? page.at(-1).id : null,
  };
}

export function readNews(params) {
  return params.get('arquivo') === '1' ? fetchArchive({ before: params.get('antes') }) : fetchNews();
}
