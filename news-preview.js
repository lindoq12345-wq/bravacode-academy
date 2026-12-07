import { createHash } from 'node:crypto';
import { articleShareUrl, radarOrigin, shortSummary } from './news-links.js';

function escape(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function coverUrl(article) {
  const version = createHash('sha256').update(JSON.stringify([article.title, shortSummary(article), article.category, article.publishedAt])).digest('hex').slice(0, 10);
  return radarOrigin + '/capa-' + article.id + '-' + version + '.png';
}

export function renderArticlePage(template, article) {
  const title = escape(article.title);
  const description = escape(shortSummary(article));
  const image = coverUrl(article);
  const url = articleShareUrl(article.id);
  const metadata = `<title>${title} · Radar BravaCode</title>
    <meta name="description" content="${description}">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="article">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:site_name" content="Radar BravaCode">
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
  const sources = article.sources.map(source => `<li><a href="${escape(source.url)}">${escape(source.name)}</a></li>`).join('');
  const dek = article.dek ? `<p class="revista-linha-fina">${escape(article.dek)}</p>` : '';
  const published = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'medium' }).format(new Date(article.publishedAt));
  const body = `<article id="revista-artigo" class="revista-artigo"><a href="./noticias.html">← Voltar às notícias</a>
    <header class="revista-artigo-cabecalho"><h1>${title}</h1>${dek}
    <p class="revista-meta">Redação BravaCode · <time datetime="${article.publishedAt}">${published}</time></p></header>
    <h2>O que aconteceu</h2><p>${escape(article.summary)}</p>
    <h2>Por que importa</h2><p>${escape(article.importance)}</p>
    <h2>Fontes para conferir</h2><ul>${sources}</ul></article>
    <script id="revista-dados" type="application/json">${JSON.stringify(article).replaceAll('<', '\\u003c')}</script>`;
  return template
    .replace(/<!-- inicio: previa social -->[\s\S]*?<!-- fim: previa social -->/, () => metadata)
    .replace('<div id="revista-home">', '<div id="revista-home" hidden>')
    .replace('<article id="revista-artigo" class="revista-artigo" hidden></article>', () => body);
}
