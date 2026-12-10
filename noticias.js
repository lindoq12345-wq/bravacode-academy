import { articlePath } from './news-links.js';
import { radarCount, radarLocale, radarText, saveRadarLocale } from './radar-idiomas.js?v=arquivo1';
import { displayRadarStory } from './radar-acervo.js';
import { worldCountries, worldFilter } from './news-geography.js';
import { bindNavigation } from './navigation.js?v=radar-nav1';
import { initializeAccount } from './account.js?v=noticias-sociais1';
import { bindArticleShare, bindNewsCommunity } from './news-community.js?v=idiomas1';
import { bindTheme } from './theme.js?v=2';

bindNavigation(document, window);

const extraNav = document.getElementById('revista-menu-extra');
const extraSummary = extraNav.querySelector('summary');
document.addEventListener('click', event => {
  if (!extraNav.contains(event.target) || event.target.closest('a[href]')) extraNav.open = false;
});
extraNav.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !extraNav.open) return;
  event.stopPropagation();
  extraNav.open = false;
  extraSummary.focus();
});
document.addEventListener('focusin', event => {
  if (!extraNav.contains(event.target)) extraNav.open = false;
});

const $ = (id) => document.getElementById(id);
const home = $('revista-home'), article = $('revista-artigo'), list = $('revista-lista');
const status = $('revista-status'), filter = $('revista-filtro'), region = $('revista-regiao'), more = $('revista-mais');
const retry = $('revista-tentar'), theme = $('revista-tema');
const label = { politica: 'Política', economia: 'Economia', esportes: 'Esportes', tech: 'Tecnologia', ia: 'Inteligência artificial' };
const geography = { brasil: 'Brasil', mundo: 'Mundo' };
const brazilRegions = { norte: 'Norte', nordeste: 'Nordeste', 'centro-oeste': 'Centro-Oeste', sudeste: 'Sudeste', sul: 'Sul' };
const incomingUrl = new URL(location.href);
const initialLocale = incomingUrl.searchParams.get('idioma');
const isArchive = incomingUrl.searchParams.get('arquivo') === '1';
const legacyId = incomingUrl.hash.match(/^#noticia-([a-f0-9]{16})$/)?.[1] || incomingUrl.searchParams.get('noticia');
const legacyArticle = /^[a-f0-9]{16}$/.test(legacyId ?? '') ? articlePath(legacyId) : null;
let locale = radarLocale(initialLocale, browserStorage());
let pinnedPortuguese = initialLocale === 'pt-BR';
let date, time, sourceDate;
const t = key => radarText(locale, key);
const fill = (key, name, value) => t(key).replace(name, value);
function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}
function carryLocale(path) {
  const url = new URL(path, location.href);
  if (locale !== 'pt-BR' || pinnedPortuguese) url.searchParams.set('idioma', locale);
  else url.searchParams.delete('idioma');
  return url.pathname + url.search + url.hash;
}
function applyLocale() {
  document.documentElement.lang = locale;
  $('revista-idioma-atual').textContent = ({ 'pt-BR': 'PT', en: 'EN', 'zh-CN': '中文', ru: 'РУ' })[locale];
  date = new Intl.DateTimeFormat(locale, { timeZone: 'America/Sao_Paulo', dateStyle: 'medium' });
  time = new Intl.DateTimeFormat(locale, { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
  sourceDate = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', dateStyle: 'medium' });
  document.querySelectorAll('[data-radar-text]').forEach(el => { el.textContent = t(el.dataset.radarText); });
  document.querySelectorAll('[data-radar-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.radarLabel)); });
  $('primary-nav').setAttribute('aria-label', t('menu'));
  $('regioes').setAttribute('aria-label', t('brazilBy'));
  document.querySelectorAll('#regioes a, #mundo a').forEach(el => { el.href = carryLocale(el.href); });
  region.querySelectorAll('optgroup').forEach(group => { group.label = t(group.dataset.country); });
  region.querySelectorAll('[data-world-country]').forEach(option => {
    option.textContent = option.dataset.worldRegion ? t(option.dataset.worldRegion) : t(option.dataset.worldCountry) + ' · ' + t('allRegions');
  });
  updateThemeLabel(document.documentElement.dataset.theme);
  $('revista-feed-title').textContent = t(isArchive ? 'archive' : 'latest');
  updateArchiveLinks();
  document.title = t('title');
  if (!loaded || failed) status.textContent = t(failed ? 'failed' : 'pending');
  if (loaded && !failed) { render(); route(); }
}
let items = [], checked, limit = 9, loaded = false, failed = false, lastCard, archiveCursor = null;
function updateArchiveLinks() {
  const start = $('revista-arquivo');
  const moreArchive = $('revista-arquivo-mais');
  start.href = carryLocale(isArchive ? './noticias.html' : './noticias.html?arquivo=1');
  start.textContent = t(isArchive ? 'latest' : 'archive');
  moreArchive.hidden = !isArchive || !archiveCursor;
  if (isArchive && archiveCursor) {
    const next = new URL(carryLocale('./noticias.html?arquivo=1&antes=' + archiveCursor), location.href);
    if (filter.value !== 'all') next.searchParams.set('tema', filter.value);
    if (region.value !== 'all') next.searchParams.set('regiao', region.value);
    moreArchive.href = next.pathname + next.search;
  }
}
const communityControls = new Map();
let account = Object.freeze({ ready: false, available: false, canWrite: false });
let accountKey;
const communityObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting && !target.closest('[hidden]')) communityControls.get(target)?.show();
    else communityControls.get(target)?.hide();
  }
}) : null;

function publishAccount(user, available) {
  const canWrite = available && Boolean(user?.emailVerified);
  const key = [available, canWrite, user?.uid].join(':');
  if (key === accountKey) return;
  accountKey = key;
  account = Object.freeze({ ready: true, available, canWrite });
  for (const control of communityControls.values()) control.setAccount(account);
}
void initializeAccount(user => publishAccount(user, true))
  .then(state => publishAccount(state.user, state.configured && !state.error));

function community(item, heading = 4) {
  const root = make('div', '', 'brava-community');
  root.lang = 'pt-BR';
  const controls = bindNewsCommunity(root, item, heading);
  communityControls.set(root, controls);
  controls.setAccount(account);
  if (communityObserver) communityObserver.observe(root);
  else queueMicrotask(() => {
    if (root.isConnected && !root.closest('[hidden]')) controls.show();
  });
  return root;
}

function forgetCommunities(container) {
  for (const root of container.querySelectorAll('[data-news-community]')) {
    communityObserver?.unobserve(root);
    communityControls.delete(root);
  }
}


function updateThemeLabel(current) {
  const next = t(current === 'dark' ? 'light' : 'dark');
  $('revista-tema-label').textContent = next;
  theme.setAttribute('aria-label', fill('theme', '{name}', next.toLocaleLowerCase(locale)));
}
const applyTheme = bindTheme(updateThemeLabel, { defaultTheme: 'dark' });
theme.addEventListener('click', applyTheme);
theme.hidden = false;

function make(tag, value, cls) {
  const e = document.createElement(tag);
  if (value) e.textContent = value;
  if (cls) e.className = cls;
  return e;
}
function readSource(source) {
  try {
    if (!source || typeof source.name !== 'string' || !source.name.trim() ||
        !/^\d{4}-\d{2}-\d{2}$/.test(source.publishedAt) || !Number.isFinite(Date.parse(source.publishedAt))) return null;
    const url = new URL(source.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.pathname === '/' || !url.hostname.includes('.')) return null;
    return { ...source, url: url.href };
  } catch { return null; }
}
function safe(value) {
  if (!value || !/^[a-f0-9]{16}$/.test(value.id) || typeof value.title !== 'string' || !value.title.trim() ||
      typeof value.summary !== 'string' || !value.summary.trim() ||
      typeof value.importance !== 'string' || !value.importance.trim() ||
      !Object.hasOwn(label, value.category) || !Object.hasOwn(geography, value.region) ||
      !Number.isFinite(Date.parse(value.publishedAt)) || !Array.isArray(value.sources)) return null;
  const sources = value.sources.map(readSource).filter(Boolean);
  if (!sources.length) return null;
  return { ...value, sources, breaking: value.breaking === true && sources.length >= 2 && Date.now() - Date.parse(value.publishedAt) < 6 * 3600_000 };
}
function meta(item) {
  const row = make('p', t('editors') + ' · ', 'revista-meta');
  const stamp = make('time', date.format(new Date(item.publishedAt)));
  stamp.dateTime = item.publishedAt;
  row.append(stamp);
  return row;
}
function tags(item) {
  const row = make('p', '', 'revista-etiquetas');
  if (item.breaking) row.append(make('strong', t('breaking'), 'revista-urgente'));
  else if (item.featured === true) row.append(make('strong', t('featured'), 'revista-urgente'));
  const where = item.region === 'mundo' ? worldFilter(item.country) : null;
  const country = where ? worldCountries[where.country] : null;
  const place = country ? [t(where.country), Object.hasOwn(country.regions, item.worldRegion) ? t(item.worldRegion) : null].filter(Boolean).join(' / ') :
    (item.region === 'brasil' && Object.hasOwn(brazilRegions, item.brazilRegion) ? t(item.brazilRegion) : t(item.region));
  row.append(make('span', `${t(item.category)} · ${place}`, 'revista-category'));
  return row;
}
function originalNotice(item, offerOriginal = false) {
  if (item.lang === locale && (locale === 'pt-BR' || !offerOriginal)) return null;
  const note = make('p', item.lang !== locale ? t('untranslated') : '', 'revista-idioma-original');
  if (item.lang === locale && offerOriginal) {
    const original = make('a', t('originalInPortuguese'));
    original.href = articlePath(item.id) + '?idioma=pt-BR';
    note.append(' ', original);
  }
  return note;
}
function articleText(tag, value, item, cls) {
  const node = make(tag, value, cls);
  node.lang = item.lang;
  return node;
}
function card(original) {
  const item = displayRadarStory(original, locale);
  const el = make('article', '', 'revista-card');
  el.dataset.topic = item.category;
  const heading = articleText('h3', item.title, item);
  const open = make('a', t('read') + ' →');
  open.href = carryLocale(articlePath(item.id));
  open.dataset.newsOpen = item.id;
  open.setAttribute('aria-label', t('read') + ': ' + item.title);
  const notice = originalNotice(item);
  el.append(tags(item), heading, articleText('p', item.summary, item, 'revista-resumo'), ...(notice ? [notice] : []), meta(item), open, community(item));
  return el;
}
function render() {
  if (!loaded) return;
  const world = worldFilter(region.value);
  const country = world ? worldCountries[world.country] : null;
  const filtered = items.filter(item => (filter.value === 'all' || filter.value === item.category) &&
    (region.value === 'all' || region.value === item.region ||
      (item.region === 'brasil' && Object.hasOwn(brazilRegions, region.value) && region.value === item.brazilRegion) ||
      (world && item.region === 'mundo' && item.country === world.country && (!world.worldRegion || world.worldRegion === item.worldRegion))));
  const place = Object.hasOwn(brazilRegions, region.value) ? t(region.value) : null;
  $('revista-feed-title').textContent = country ? (locale === 'pt-BR' ? 'Notícias ' + country.place : fill('regionTitle', '{place}', t(world.country))) + (world.worldRegion ? ' · ' + t(world.worldRegion) : '') :
    (place ? (locale === 'pt-BR' ? 'Notícias do ' + place : fill('regionTitle', '{place}', place)) : region.value === 'mundo' ? t('worldTitle') : t('latest'));
  renderWorldRegions(world);
  for (const a of document.querySelectorAll('[data-praca]')) {
    if (a.dataset.praca === region.value) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  forgetCommunities(list);
  list.replaceChildren(...filtered.slice(0, limit).map(card));
  more.hidden = filtered.length <= limit;
  status.textContent = (filtered.length ? radarCount(locale, filtered.length) : t('empty')) +
    (checked ? ' ' + fill('dateNote', '{date}', time.format(checked)) : '');
}
function renderWorldRegions(world) {
  const root = $('revista-mundo-regioes');
  if (root.dataset.country === (world?.country ?? '') && root.dataset.locale === locale) return;
  root.dataset.country = world?.country ?? '';
  root.dataset.locale = locale;
  root.hidden = !world;
  root.replaceChildren();
  if (!world) return;
  const country = worldCountries[world.country];
  root.append(make('p', (locale === 'pt-BR' ? 'Regiões ' + country.place : fill('regionsOf', '{place}', t(world.country)))));
  for (const key of Object.keys(country.regions)) {
    const a = make('a', t(key));
    a.dataset.praca = world.country + '-' + key;
    a.href = carryLocale('./noticias.html?regiao=' + a.dataset.praca + '#mundo');
    root.append(a);
  }
}
function verifySources(entries) {
  const list = make('ul', '', 'revista-verificacao');
  for (const entry of entries) {
    const row = make('li');
    const link = make('a', entry.name);
    link.lang = 'pt-BR';
    link.href = entry.url;
    const stamp = make('time', sourceDate.format(new Date(entry.publishedAt)));
    stamp.dateTime = entry.publishedAt;
    row.append(link, ' · ', stamp);
    list.append(row);
  }
  return list;
}
function inviteCard(code) {
  if (typeof code !== 'string' || !/^[A-Z0-9]{6}$/.test(code)) return '';
  const section = make('section', '', 'revista-convite');
  section.lang = 'pt-BR';
  const heading = make('h2', 'Código de convite do Muse');
  heading.id = 'revista-convite-title';
  section.setAttribute('aria-labelledby', heading.id);
  const row = make('div', '', 'revista-convite-acoes');
  const token = make('code', code);
  const copy = make('button', 'Copiar código');
  copy.type = 'button';
  const status = make('p', '', 'revista-convite-status');
  status.setAttribute('role', 'status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      status.textContent = 'Código copiado.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(token);
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = 'Selecione ou copie o código manualmente.';
    }
  });
  row.append(token, copy);
  const open = make('a', 'Abrir o Muse');
  open.href = 'https://muse.ai/join';
  section.append(heading, row,
    make('p', 'No Muse, entre em Configurações e escolha “Resgatar código do convite”. Na versão web, essa opção fica em Geral. O ícone de presente abre a área de convites.'),
    make('p', 'Se a conta for elegível e o código ainda tiver usos, resgate em até 48 horas após criar a conta. A oferta prevê 1 bilhão de tokens para você e para quem fez a indicação.'),
    open, status);
  return section;
}
function route(focus = false) {
  const id = location.pathname.match(/^\/noticia-([a-f0-9]{16})\.html$/)?.[1];
  const wasArticle = home.hidden;
  home.hidden = !failed && Boolean(id && loaded);
  forgetCommunities(article);
  article.hidden = !id || !loaded || failed;
  if (!id) {
    article.replaceChildren();
    if (wasArticle) render();
    document.title = t('title');
    if (focus) (list.querySelector('[data-news-open="' + (lastCard || '') + '"]') || $('revista-title')).focus();
    return;
  }
  if (!loaded || failed) return;
  const original = items.find(entry => entry.id === id);
  const item = original ? displayRadarStory(original, locale) : null;
  const back = make('a', t('back'));
  back.href = carryLocale('./noticias.html');
  if (history.state?.radarList) back.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.back();
  });
  if (!item) {
    const title = make('h1', t('notFound'));
    title.tabIndex = -1;
    article.replaceChildren(back, title, make('p', t('returnRadar')));
    if (focus) title.focus();
    return;
  }
  lastCard = item.id;
  const title = articleText('h1', item.title, item);
  title.tabIndex = -1;
  const header = make('header', '', 'revista-artigo-cabecalho');
  const sharing = make('div', '', 'brava-community brava-share-header');
  const source = make('a', item.sources[0].name, 'revista-link-origem');
  source.href = item.sources[0].url;
  source.lang = 'pt-BR';
  const sourceRow = make('p', t('source') + ': ', 'revista-origem');
  source.setAttribute('aria-label', t('source') + ': ' + item.sources[0].name);
  sourceRow.append(source);
  const dek = typeof item.dek === 'string' && item.dek.trim()
    ? articleText('p', item.dek, item, 'revista-linha-fina') : null;
  bindArticleShare(sharing, item, t);
  header.append(tags(item), title);
  const notice = originalNotice(item, true);
  if (notice) header.append(notice);
  if (dek) header.append(dek);
  header.append(meta(item), sharing, sourceRow);
  article.replaceChildren(back, header, make('h2', t('happened')), articleText('p', item.summary, item),
    make('h2', t('matters')), articleText('p', item.importance, item), ...(item.museInvite ? [inviteCard(item.museInvite)].filter(Boolean) : []), make('h2', t('sources')), verifySources(item.sources), community(item, 2));
  document.title = item.title + ' · Radar BravaCode';
  if (focus) title.focus();
}
async function load() {
  retry.hidden = true;
  list.setAttribute('aria-busy', 'true');
  status.textContent = t('pending');
  try {
    const api = new URL('/api/noticias', location.href);
    if (isArchive) {
      api.searchParams.set('arquivo', '1');
      if (incomingUrl.searchParams.has('antes')) api.searchParams.set('antes', incomingUrl.searchParams.get('antes'));
    }
    const response = await fetch(api, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('edição indisponível');
    const data = await response.json();
    if (!Array.isArray(data.items)) throw new Error('edição inválida');
    const unique = new Map();
    for (const entry of data.items.map(safe).filter(Boolean)) {
      if (!unique.has(entry.id)) unique.set(entry.id, entry);
    }
    items = [...unique.values()];
    if (legacyArticle && !unique.has(legacyId)) {
      location.replace(carryLocale(legacyArticle));
      return;
    }
    if (legacyArticle) history.replaceState(history.state, '', carryLocale(legacyArticle));
    archiveCursor = isArchive && /^[a-f0-9]{16}$/.test(data.nextBefore ?? '') ? data.nextBefore : null;
    updateArchiveLinks();
    checked = Number.isFinite(Date.parse(data.checkedAt)) ? new Date(data.checkedAt) : null;
    loaded = true;
    failed = false;
    $('revista-filtros').hidden = false;
    render();
    route(Boolean(location.pathname.startsWith("/noticia-")));
  } catch {
    if (legacyArticle) {
      location.replace(carryLocale(legacyArticle));
      return;
    }
    failed = true;
    home.hidden = false;
    article.hidden = true;
    status.textContent = t('failed');
    retry.hidden = false;
  } finally { list.removeAttribute('aria-busy'); }
}
filter.addEventListener('change', () => { limit = 9; render(); updateArchiveLinks(); });
region.addEventListener('change', () => {
  const url = new URL(location.href);
  if (region.value !== 'all') url.searchParams.set('regiao', region.value);
  else url.searchParams.delete('regiao');
  history.replaceState(history.state, '', url);
  limit = 9; render(); updateArchiveLinks();
});
more.addEventListener('click', () => {
  const previous = list.children.length;
  limit += 9; render();
  list.children[previous]?.querySelector('a')?.focus();
});
retry.addEventListener('click', load);
list.addEventListener('click', event => {
  const link = event.target.closest('a[data-news-open]');
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState({ radarList: true }, '', link.href);
  route(true);
});
window.addEventListener('popstate', () => route(true));
$('revista-title').tabIndex = -1;
for (const [key, country] of Object.entries(worldCountries)) {
  const group = document.createElement('optgroup');
  group.dataset.country = key;
  for (const id of ['', ...Object.keys(country.regions)]) {
    const option = make('option');
    option.value = id ? key + '-' + id : key;
    option.dataset.worldCountry = key;
    if (id) option.dataset.worldRegion = id;
    group.append(option);
  }
  region.append(group);
}
const incomingTopic = incomingUrl.searchParams.get('tema');
if (Object.hasOwn(label, incomingTopic)) filter.value = incomingTopic;
const incomingRegion = incomingUrl.searchParams.get('regiao');
if (worldFilter(incomingRegion) || Object.hasOwn(brazilRegions, incomingRegion) || Object.hasOwn(geography, incomingRegion)) region.value = incomingRegion;
const selector = $('revista-idioma');
selector.value = locale;
$('idiomas').hidden = false;
$('revista-idiomas-ajuda').hidden = false;
selector.addEventListener('change', () => {
  const requested = selector.value;
  if (!saveRadarLocale(requested, browserStorage())) return;
  locale = requested;
  pinnedPortuguese = false;
  history.replaceState(history.state, '', carryLocale(location.href));
  applyLocale();
});
applyLocale();
const embedded = $('revista-dados');
if (embedded) {
  items = [JSON.parse(embedded.textContent)];
  loaded = true;
  route();
} else {
  load();
}
