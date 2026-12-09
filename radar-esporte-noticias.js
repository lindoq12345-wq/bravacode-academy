import { worldCountries, worldLocation } from './news-geography.js';
import { articlePath } from './news-links.js';
import { radarLocale } from './radar-idiomas.js?v=acervo1';
import { displayRadarStory } from './radar-acervo.js';

const list = document.getElementById('sports-news-list');
const editions = document.getElementById('sports-news-editions');
const status = document.getElementById('sports-news-status');
const filters = document.getElementById('sports-news-filters');
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeZone: 'America/Sao_Paulo' });
const interval = 5 * 60_000;
function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}
const locale = radarLocale(new URL(location.href).searchParams.get('idioma'), browserStorage());
let pending = false, last = 0, items = null, active = 'all', edition = 'esportes', unavailable = false;

function make(tag, text, css) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (css) element.className = css;
  return element;
}

function place(item) {
  if (item.region === 'brasil') return 'Brasil';
  if (item.region !== 'mundo') return '';
  const location = worldLocation(item.country, item.worldRegion);
  if (!location) return 'Mundo';
  const country = worldCountries[location.country];
  return location.worldRegion ? country.name + ' / ' + country.regions[location.worldRegion] : country.name;
}

function card(original) {
  const item = displayRadarStory(original, locale);
  const li = make('li', '', 'sports-live-card sports-news-card');
  const meta = make('p', '', 'sports-match-meta');
  const stamp = make('time', date.format(new Date(item.publishedAt)));
  stamp.dateTime = item.publishedAt;
  const area = place(item);
  if (area) meta.append(area + ' · ');
  meta.append(stamp);
  const heading = make('h3');
  const link = make('a', item.title);
  heading.lang = item.lang;
  link.href = articlePath(item.id) + (item.lang !== 'pt-BR' ? '?idioma=' + encodeURIComponent(item.lang) : '');
  heading.append(link);
  li.append(meta, heading);
  if (typeof item.dek === 'string' && item.dek.trim()) {
    const summary = make('p', item.dek.trim());
    summary.lang = item.lang;
    li.append(summary);
  }
  if (edition === 'all' && typeof item.summary === 'string' && item.summary.trim()) {
    const details = make('details');
    details.append(make('summary', 'Ler sem sair'), make('p', item.summary.trim()));
    li.append(details);
  }
  if (edition === 'all') {
    link.target = '_blank';
    link.rel = 'noopener';
    link.title = 'Abrir matéria completa em nova aba';
  }
  return li;
}

function matches(item) {
  if (active === 'all') return true;
  if (active === 'brasil' || active === 'mundo') return item.region === active;
  return item.region === 'mundo' && worldLocation(item.country, item.worldRegion)?.country === active;
}

function render() {
  if (!items) return;
  const featured = items.filter(item => (edition === 'all' || item.category === 'esportes') && matches(item)).slice(0, 6);
  list.replaceChildren(...featured.map(card));
  const area = filters.querySelector('[aria-pressed="true"]').textContent;
  if (edition === 'all') {
    status.textContent = !featured.length ? 'Nenhuma notícia para este filtro.' : unavailable ? 'Mostrando a última edição disponível.' : 'Leia o resumo aqui sem parar a Rádio ou a TV.';
    return;
  }
  status.textContent = !featured.length
    ? active === 'all' ? 'Nenhuma notícia de esporte na edição atual.' : 'Nenhuma notícia de esporte para ' + area + ' na edição atual.'
    : unavailable ? 'Exibindo notícias da última consulta. Não foi possível atualizar.' :
      active === 'all' ? 'As matérias mais recentes da editoria de esportes.' : 'Notícias de esporte: ' + area + '.';
}

async function refresh() {
  if (pending || document.hidden || Date.now() - last < interval) return;
  last = Date.now();
  pending = true;
  try {
    const response = await fetch('./api/noticias', { signal: AbortSignal.timeout(12_000) });
    if (!response.ok) throw new Error('Edição indisponível');
    const feed = await response.json();
    if (!Array.isArray(feed?.items)) throw new Error('Edição inválida');
    const unique = new Map();
    for (const item of feed.items) {
      if (!/^[a-f0-9]{16}$/.test(item?.id ?? '') ||
          typeof item.title !== 'string' || !item.title.trim() || !Number.isFinite(Date.parse(item.publishedAt))) continue;
      if (!unique.has(item.id)) unique.set(item.id, item);
    }
    items = [...unique.values()].sort((a,b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    unavailable = false;
    render();
  } catch {
    unavailable = true;
    if (items) render();
    else status.textContent = 'Não foi possível carregar as notícias agora. Consulte o Radar Brava.';
  } finally { pending = false; }
}

if (list && status && filters) {
  filters.hidden = false;
  if (editions) {
    editions.hidden = false;
    editions.addEventListener('click', event => {
      const button = event.target.closest('button[data-radar-edition]');
      if (!button || button.dataset.radarEdition === edition) return;
      edition = button.dataset.radarEdition;
      for (const option of editions.querySelectorAll('button')) option.setAttribute('aria-pressed', String(option === button));
      render();
    });
  }
  filters.addEventListener('click', event => {
    const pressed = event.target.closest('button[data-sports-region]');
    if (!pressed || pressed.dataset.sportsRegion === active) return;
    active = pressed.dataset.sportsRegion;
    for (const button of filters.querySelectorAll('button[data-sports-region]')) {
      button.setAttribute('aria-pressed', String(button === pressed));
    }
    render();
  });
  status.textContent = 'Carregando as notícias do esporte…';
  void refresh();
  document.addEventListener('visibilitychange', () => void refresh());
  setInterval(() => void refresh(), interval);
}
