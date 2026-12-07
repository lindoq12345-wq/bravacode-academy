import { articlePath } from './news-links.js';
import { worldCountries, worldFilter } from './news-geography.js';
import { bindNavigation } from './navigation.js?v=radar-nav1';
import { initializeAccount } from './account.js?v=noticias-sociais1';
import { bindArticleShare, bindNewsCommunity } from './news-community.js?v=previa1';
import { bindTheme } from './theme.js?v=2';

bindNavigation(document, window);

const $ = (id) => document.getElementById(id);
const home = $('revista-home'), article = $('revista-artigo'), list = $('revista-lista');
const status = $('revista-status'), filter = $('revista-filtro'), region = $('revista-regiao'), more = $('revista-mais');
const retry = $('revista-tentar'), theme = $('revista-tema');
const label = { politica: 'Política', economia: 'Economia', esportes: 'Esportes', tech: 'Tecnologia', ia: 'Inteligência artificial' };
const geography = { brasil: 'Brasil', mundo: 'Mundo' };
const brazilRegions = { norte: 'Norte', nordeste: 'Nordeste', 'centro-oeste': 'Centro-Oeste', sudeste: 'Sudeste', sul: 'Sul' };
const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'medium' });
const time = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
const sourceDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', dateStyle: 'medium' });
let items = [], checked, limit = 9, loaded = false, failed = false, lastCard;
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


const applyTheme = bindTheme(current => {
  const next = current === 'dark' ? 'Claro' : 'Escuro';
  $('revista-tema-label').textContent = next;
  theme.setAttribute('aria-label', 'Ativar tema ' + next.toLowerCase());
}, { defaultTheme: 'dark' });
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
  const row = make('p', 'Redação BravaCode · ', 'revista-meta');
  const stamp = make('time', date.format(new Date(item.publishedAt)));
  stamp.dateTime = item.publishedAt;
  row.append(stamp);
  return row;
}
function tags(item) {
  const row = make('p', '', 'revista-etiquetas');
  if (item.breaking) row.append(make('strong', 'Última hora', 'revista-urgente'));
  else if (item.featured === true) row.append(make('strong', 'Destaque', 'revista-urgente'));
  const where = item.region === 'mundo' ? worldFilter(item.country) : null;
  const country = where ? worldCountries[where.country] : null;
  const place = country ? [country.name, Object.hasOwn(country.regions, item.worldRegion) ? country.regions[item.worldRegion] : null].filter(Boolean).join(' / ') :
    (item.region === 'brasil' && Object.hasOwn(brazilRegions, item.brazilRegion) ? brazilRegions[item.brazilRegion] : geography[item.region]);
  row.append(make('span', `${label[item.category]} · ${place}`, 'revista-category'));
  return row;
}
function card(item) {
  const el = make('article', '', 'revista-card');
  el.dataset.topic = item.category;
  const heading = make('h3', item.title);
  const open = make('a', 'Ler notícia →');
  open.href = articlePath(item.id);
  open.dataset.newsOpen = item.id;
  open.setAttribute('aria-label', 'Ler notícia: ' + item.title);
  el.append(tags(item), heading, make('p', item.summary, 'revista-resumo'), meta(item), open, community(item));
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
  const place = brazilRegions[region.value];
  $('revista-feed-title').textContent = country ? 'Notícias ' + country.place + (world.worldRegion ? ' · ' + country.regions[world.worldRegion] : '') :
    (place ? 'Notícias do ' + place : region.value === 'mundo' ? 'Notícias do mundo' : 'Últimas notícias');
  renderWorldRegions(world);
  for (const a of document.querySelectorAll('[data-praca]')) {
    if (a.dataset.praca === region.value) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  forgetCommunities(list);
  list.replaceChildren(...filtered.slice(0, limit).map(card));
  more.hidden = filtered.length <= limit;
  status.textContent = (filtered.length ? `${filtered.length} ${filtered.length === 1 ? 'notícia' : 'notícias'}.` : 'Nenhuma notícia neste filtro.') +
    (checked ? ' Edição atualizada em ' + time.format(checked) + ' (horário de Brasília).' : '');
}
function renderWorldRegions(world) {
  const root = $('revista-mundo-regioes');
  if (root.dataset.country === (world?.country ?? '')) return;
  root.dataset.country = world?.country ?? '';
  root.hidden = !world;
  root.replaceChildren();
  if (!world) return;
  const country = worldCountries[world.country];
  root.append(make('p', 'Regiões ' + country.place));
  for (const [key, name] of Object.entries(country.regions)) {
    const a = make('a', name);
    a.dataset.praca = world.country + '-' + key;
    a.href = './noticias.html?regiao=' + a.dataset.praca + '#mundo';
    root.append(a);
  }
}
function verifySources(entries) {
  const list = make('ul', '', 'revista-verificacao');
  for (const entry of entries) {
    const row = make('li');
    const link = make('a', entry.name);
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
    document.title = 'Radar BravaCode | Notícias do Brasil e do mundo';
    if (focus) (list.querySelector('[data-news-open="' + (lastCard || '') + '"]') || $('revista-title')).focus();
    return;
  }
  if (!loaded || failed) return;
  const item = items.find(entry => entry.id === id);
  const back = make('a', '← Voltar às notícias');
  back.href = './noticias.html';
  if (history.state?.radarList) back.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.back();
  });
  if (!item) {
    const title = make('h1', 'Notícia fora da edição atual');
    title.tabIndex = -1;
    article.replaceChildren(back, title, make('p', 'Esta notícia não está na edição atual. Volte ao Radar para ler as notícias disponíveis.'));
    if (focus) title.focus();
    return;
  }
  lastCard = item.id;
  const title = make('h1', item.title);
  title.tabIndex = -1;
  const header = make('header', '', 'revista-artigo-cabecalho');
  const sharing = make('div', '', 'brava-community brava-share-header');
  const source = make('a', item.sources[0].name, 'revista-link-origem');
  source.href = item.sources[0].url;
  const sourceRow = make('p', 'Fonte principal: ', 'revista-origem');
  source.setAttribute('aria-label', 'Fonte principal: ' + item.sources[0].name);
  sourceRow.append(source);
  const dek = typeof item.dek === 'string' && item.dek.trim()
    ? make('p', item.dek, 'revista-linha-fina') : null;
  bindArticleShare(sharing, item);
  header.append(tags(item), title);
  if (dek) header.append(dek);
  header.append(meta(item), sharing, sourceRow);
  article.replaceChildren(back, header, make('h2', 'O que aconteceu'), make('p', item.summary),
    make('h2', 'Por que importa'), make('p', item.importance), ...(item.museInvite ? [inviteCard(item.museInvite)].filter(Boolean) : []), make('h2', 'Fontes para conferir'), verifySources(item.sources), community(item, 2));
  document.title = item.title + ' · Radar BravaCode';
  if (focus) title.focus();
}
async function load() {
  retry.hidden = true;
  list.setAttribute('aria-busy', 'true');
  status.textContent = 'Carregando a edição da BravaCode…';
  try {
    const response = await fetch('/api/noticias', { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('edição indisponível');
    const data = await response.json();
    if (!Array.isArray(data.items)) throw new Error('edição inválida');
    const unique = new Map();
    for (const entry of data.items.map(safe).filter(Boolean)) {
      if (!unique.has(entry.id)) unique.set(entry.id, entry);
    }
    items = [...unique.values()];
    checked = Number.isFinite(Date.parse(data.checkedAt)) ? new Date(data.checkedAt) : null;
    loaded = true;
    failed = false;
    $('revista-filtros').hidden = false;
    render();
    route(Boolean(location.pathname.startsWith("/noticia-")));
  } catch {
    failed = true;
    home.hidden = false;
    article.hidden = true;
    status.textContent = 'Não foi possível carregar a edição agora. Tente novamente.';
    retry.hidden = false;
  } finally { list.removeAttribute('aria-busy'); }
}
filter.addEventListener('change', () => { limit = 9; render(); });
region.addEventListener('change', () => {
  const url = new URL(location.href);
  if (region.value !== 'all') url.searchParams.set('regiao', region.value);
  else url.searchParams.delete('regiao');
  history.replaceState(history.state, '', url);
  limit = 9; render();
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
  group.label = country.name;
  for (const [value, name] of [[key, country.name + ' (todas as regiões)'], ...Object.entries(country.regions).map(([id, name]) => [key + '-' + id, name])]) {
    const option = make('option', name);
    option.value = value;
    group.append(option);
  }
  region.append(group);
}
const incomingUrl = new URL(location.href);
const incomingTopic = incomingUrl.searchParams.get('tema');
if (Object.hasOwn(label, incomingTopic)) filter.value = incomingTopic;
const incomingRegion = incomingUrl.searchParams.get('regiao');
if (worldFilter(incomingRegion) || Object.hasOwn(brazilRegions, incomingRegion) || Object.hasOwn(geography, incomingRegion)) region.value = incomingRegion;
const oldId = incomingUrl.hash.match(/^#noticia-([a-f0-9]{16})$/)?.[1] || incomingUrl.searchParams.get('noticia');
if (/^[a-f0-9]{16}$/.test(oldId ?? '')) history.replaceState(history.state, '', articlePath(oldId));
const embedded = $('revista-dados');
if (embedded) {
  items = [JSON.parse(embedded.textContent)];
  loaded = true;
  route();
} else {
  load();
}
