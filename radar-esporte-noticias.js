import { articlePath } from './news-links.js';
const list = document.getElementById('sports-news-list');
const status = document.getElementById('sports-news-status');
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeZone: 'America/Sao_Paulo' });
const interval = 5 * 60_000;
let pending = false, last = 0;

function make(tag, text, css) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (css) element.className = css;
  return element;
}

function card(item) {
  const li = make('li', '', 'sports-live-card sports-news-card');
  const stamp = make('time', date.format(new Date(item.publishedAt)), 'sports-match-meta');
  stamp.dateTime = item.publishedAt;
  const heading = make('h3');
  const link = make('a', item.title);
  link.href = articlePath(item.id);
  heading.append(link);
  li.append(stamp, heading);
  if (typeof item.dek === 'string' && item.dek.trim()) li.append(make('p', item.dek.trim()));
  return li;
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
      if (item?.category !== 'esportes' || !/^[a-f0-9]{16}$/.test(item.id ?? '') ||
          typeof item.title !== 'string' || !item.title.trim() || !Number.isFinite(Date.parse(item.publishedAt))) continue;
      if (!unique.has(item.id)) unique.set(item.id, item);
    }
    const items = [...unique.values()].sort((a,b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0,6);
    list.replaceChildren(...items.map(card));
    status.textContent = items.length ? 'As matérias mais recentes da editoria de esportes.' : 'Nenhuma notícia de esporte na edição atual.';
  } catch {
    status.textContent = list.childElementCount
      ? 'Não foi possível atualizar. Veja abaixo as notícias da última consulta.'
      : 'Não foi possível carregar as notícias agora. Consulte o Radar Brava.';
  } finally { pending = false; }
}

if (list && status) {
  status.textContent = 'Carregando as notícias do esporte…';
  void refresh();
  document.addEventListener('visibilitychange', () => void refresh());
  setInterval(() => void refresh(), interval);
}
