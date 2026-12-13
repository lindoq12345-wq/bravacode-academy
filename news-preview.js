import { createHash } from 'node:crypto';
import { articleShareUrl, radarOrigin, shortSummary } from './news-links.js';
import { displayRadarStory } from './radar-acervo.js';
import { radarLocale, radarText } from './radar-idiomas.js';

function escape(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function coverUrl(article) {
  const version = createHash('sha256').update(JSON.stringify([article.title, shortSummary(article), article.category, article.publishedAt])).digest('hex').slice(0, 10);
  return radarOrigin + '/capa-' + article.id + '-' + version + '.png';
}

export async function renderLocalizedArticlePage(template, original, requestedLocale) {
  const locale = radarLocale(requestedLocale, null);
  const view = displayRadarStory(original, locale);
  return renderArticlePage(template, original, { view, locale });
}

export function renderArticlePage(template, article, { view = article, locale = 'pt-BR' } = {}) {
  const t = key => escape(radarText(locale, key));
  const title = escape(article.title);
  const heading = escape(view.title);
  const description = escape(shortSummary(article));
  const image = coverUrl(article);
  const url = articleShareUrl(article.id);
  const readerPath = new URL(url).pathname;
  const metadata = `<title>${heading} · Radar em Foco</title>
    <meta name="description" content="${escape(shortSummary(view))}">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="article">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:site_name" content="Radar em Foco">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${image}">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${title} — ${description}">
    <meta property="article:published_time" content="${article.publishedAt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${image}">
    <meta name="twitter:image:alt" content="${title} — ${description}">`;
  const lang = view.lang ?? 'pt-BR';
  const sources = article.sources.map(source => `<li><a lang="pt-BR" href="${escape(source.url)}">${escape(source.name)}</a></li>`).join('');
  const dek = view.dek ? `<p lang="${lang}" class="revista-linha-fina">${escape(view.dek)}</p>` : '';
  const published = new Intl.DateTimeFormat(locale, { timeZone: 'America/Sao_Paulo', dateStyle: 'medium' }).format(new Date(article.publishedAt));
  const languageQuery = '?idioma=' + locale;
  const notice = lang !== locale ? `<p class="revista-idioma-original">${t('untranslated')}</p>` :
    (lang === 'pt-BR' ? '' : `<p class="revista-idioma-original"><a href="${readerPath}?idioma=pt-BR">${t('originalInPortuguese')}</a></p>`);
  const body = `<article id="revista-artigo" class="revista-artigo"><a href="./noticias.html${languageQuery}">${t('back')}</a>
    <header class="revista-artigo-cabecalho"><h1 lang="${lang}">${heading}</h1>${notice}${dek}
    <p class="revista-meta">${t('editors')} · <time datetime="${article.publishedAt}">${published}</time></p></header>
    <h2>${t('happened')}</h2><p lang="${lang}">${escape(view.summary)}</p>
    <h2>${t('matters')}</h2><p lang="${lang}">${escape(view.importance)}</p>
    <h2>${t('sources')}</h2><ul>${sources}</ul></article>
    <script id="revista-dados" type="application/json">${JSON.stringify(article).replaceAll('<', '\\u003c')}</script>`;
  const articleLocales = [
    ['pt-BR', 'Português (Brasil)'], ['en', 'English'], ['zh-CN', '简体中文'], ['ru', 'Русский'],
  ];
  const noScript = `<noscript><nav class="revista-pracas" aria-label="${t('language')}">${articleLocales.map(
    ([code, label]) => `<a lang="${code}" href="${readerPath}?idioma=${code}"${code === locale ? ' aria-current="page"' : ''}>${label}</a>`
  ).join(' ')}</nav></noscript>`;
  const translatedTemplate = template.replace(/(<[a-z][^>]*\bdata-radar-text="([a-z-]+)"[^>]*>)[^<]*(<\/)/gi,
    (_match, open, key, end) => open + t(key) + end);
  return translatedTemplate
    .replace('<html lang="pt-BR"', '<html lang="' + locale + '"')
    .replace(/<!-- inicio: previa social -->[\s\S]*?<!-- fim: previa social -->/, () => metadata)
    .replace('<div id="revista-home">', '<div id="revista-home" hidden>')
    // O template agora é React: o feed vive dentro de #react-root (sem
    // <div id="revista-home"> no HTML estático). Esconde a raiz no artigo
    // servido para não exibir o feed abaixo da matéria antes da hidratação.
    .replace('<div id="react-root"', '<div id="react-root" hidden')
    .replace('<article id="revista-artigo" class="revista-artigo" hidden></article>', () => noScript + body);
}
