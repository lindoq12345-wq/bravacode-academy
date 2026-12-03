import { bindTheme } from './theme.js?v=1';

const select = id => document.getElementById(id);
const theme = select('vagas-theme');
theme.addEventListener('click', bindTheme(value => {
  theme.textContent = value === 'dark' ? 'Tema claro' : 'Tema escuro';
}));
theme.hidden = false;

const search = select('vagas-busca');
const region = select('vagas-regiao');
const list = select('vagas-lista');
const status = select('vagas-estado');
const partial = select('vagas-parcial');
const refresh = select('vagas-atualizar');
const more = select('vagas-mais');
select('vagas-filtros').hidden = false;

const STEP = 18;
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });
const time = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
const labels = { 'br-latam': 'Menciona Brasil/América Latina', usa: 'Menciona EUA', unknown: 'Outra localização ou não confirmada' };
const normalize = value => String(value ?? '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Mark}/gu, '');
let jobs = [];
let checkedAt;
let limit = STEP;
let loaded = false;

function node(tag, content, cls) {
  const el = document.createElement(tag);
  if (content) el.textContent = content;
  if (cls) el.className = cls;
  return el;
}

function validateLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && ['job-boards.greenhouse.io', 'boards.greenhouse.io'].includes(url.hostname) &&
      !url.username && !url.password && !url.port && /^\/(?:gitlab|alpaca|caylent|nortal)\/jobs\/\d+\/?$/.test(url.pathname)) return url.href;
  } catch { /* Não cria links externos inválidos. */ }
  return null;
}

function card(job) {
  const item = node('li', null, 'carreira-card');
  item.append(node('h3', job.title), node('p', job.company + ' · ' + job.location, 'career-job-meta'));
  const badges = node('p', null, 'career-job-meta');
  const regions = job.regions.filter(key => Object.hasOwn(labels, key));
  for (const key of regions) badges.append(node('span', labels[key], 'career-badge'));
  item.append(badges);
  if (Number.isFinite(Date.parse(job.updatedAt))) item.append(node('p', 'Atualizada pela fonte em ' + date.format(new Date(job.updatedAt)), 'career-job-meta'));
  const link = node('a', 'Ver anúncio oficial ↗');
  link.href = job.safeUrl;
  link.setAttribute('aria-label', 'Ver anúncio oficial: ' + job.title + ', ' + job.company);
  item.append(link);
  return item;
}

function render() {
  if (!loaded) return;
  const term = normalize(search.value).trim();
  const filtered = jobs.filter(job => (region.value === 'all' || (region.value === 'focus' ? job.regions.some(key => key === 'br-latam' || key === 'usa') : job.regions.includes(region.value))) &&
    (!term || normalize(job.title + ' ' + job.company + ' ' + job.location).includes(term)));
  const results = filtered.slice(0, limit);
  list.replaceChildren(...results.map(card));
  more.hidden = filtered.length <= limit;
  const count = filtered.length ? `${filtered.length} ${filtered.length === 1 ? 'vaga encontrada' : 'vagas encontradas'}; ${results.length} na lista.` : 'Nenhuma vaga encontrada com estes filtros.';
  status.textContent = count + (checkedAt ? ' Consulta em ' + time.format(checkedAt) + ' (horário de Brasília).' : '');
}

async function load() {
  refresh.disabled = true;
  more.hidden = true;
  list.setAttribute('aria-busy', 'true');
  partial.hidden = true;
  status.textContent = 'Consultando os portais oficiais…';
  loaded = false;
  jobs = [];
  list.replaceChildren();
  try {
    const response = await fetch('/api/vagas-tech', { signal: AbortSignal.timeout(16000) });
    if (!response.ok) throw new Error('feed unavailable');
    const data = await response.json();
    if (!Array.isArray(data.jobs) || !Array.isArray(data.sources)) throw new Error('invalid feed');
    jobs = data.jobs.flatMap(job => {
      if (!job || typeof job.title !== 'string' || typeof job.company !== 'string' || typeof job.location !== 'string' || !Array.isArray(job.regions)) return [];
      const safeUrl = validateLink(job.url);
      return safeUrl ? [{ ...job, safeUrl }] : [];
    });
    checkedAt = Number.isFinite(Date.parse(data.checkedAt)) ? new Date(data.checkedAt) : null;
    const unavailable = data.sources.filter(source => source && !source.ok && typeof source.company === 'string').map(source => source.company);
    if (unavailable.length) {
      partial.textContent = 'Algumas fontes estão indisponíveis: ' + unavailable.join(', ') + '. A lista mostra só as fontes que responderam.';
      partial.hidden = false;
    }
    limit = STEP;
    loaded = true;
    render();
  } catch {
    status.textContent = 'Não foi possível carregar as vagas agora. Tente atualizar ou consulte os links oficiais abaixo.';
  } finally {
    list.removeAttribute('aria-busy');
    refresh.disabled = false;
  }
}

function reset() { limit = STEP; render(); }
search.addEventListener('input', reset);
region.addEventListener('change', reset);
refresh.addEventListener('click', load);
more.addEventListener('click', () => {
  const nextIndex = list.children.length;
  limit += STEP;
  render();
  list.children[nextIndex]?.querySelector('a')?.focus();
});
load();
