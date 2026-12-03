import { bindTheme } from './theme.js?v=2';

const $ = (id) => document.getElementById(id);
const home = $('revista-home'), article = $('revista-artigo'), list = $('revista-lista');
const status = $('revista-status'), filter = $('revista-filtro'), more = $('revista-mais');
const partial = $('revista-parcial'), retry = $('revista-tentar'), theme = $('revista-tema');
const label = { ia: 'Inteligência artificial', dev: 'Desenvolvimento', tech: 'Tecnologia' };
const context = {
  ia: 'Antes de testar uma novidade de IA, confira quem tem acesso, o que já está disponível e quais dados a ferramenta recebe. Para comparar resultados, use uma tarefa que você conheça bem.',
  dev: 'Ao ler uma atualização de ferramenta, verifique a versão afetada e se a mudança já saiu da prévia. Experimente em um projeto de teste antes de adotar no código que você usa no dia a dia.',
  tech: 'Ao avaliar uma novidade de tecnologia, separe o anúncio do que já pode ser usado. Confira no original a data, o mercado atendido e o que mudou na prática.',
};
const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'medium' });
const time = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
const dateKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
const allowedHosts = new Set(['tecnoblog.net','www.tecnoblog.net','openai.com','www.openai.com','github.blog','blog.github.com']);
let items = [], checked, limit = 9, loaded = false, failed = false, lastCard;

const applyTheme = bindTheme(current => {
  const next = current === 'dark' ? 'Claro' : 'Escuro';
  $('revista-tema-label').textContent = next;
  theme.setAttribute('aria-label', 'Ativar tema ' + next.toLowerCase());
}, { defaultTheme: 'light' });
theme.addEventListener('click', applyTheme);
theme.hidden = false;

function make(tag, value, cls) {
  const e = document.createElement(tag);
  if (value) e.textContent = value;
  if (cls) e.className = cls;
  return e;
}
function safe(value) {
  try {
    if (!value || !/^[a-f0-9]{16}$/.test(value.id) || typeof value.title !== 'string' ||
        typeof value.source !== 'string' || !Object.hasOwn(label, value.category) ||
        !Number.isFinite(Date.parse(value.publishedAt))) return null;
    const url = new URL(value.url);
    if (url.protocol !== 'https:' || !allowedHosts.has(url.hostname) || url.username || url.password || url.port) return null;
    return { ...value, url: url.href, lang: value.lang === 'en' ? 'en' : 'pt-BR' };
  } catch { return null; }
}
function meta(item) {
  const row = make('p', item.source + ' · ', 'revista-meta');
  const stamp = make('time', date.format(new Date(item.publishedAt)));
  stamp.dateTime = item.publishedAt;
  row.append(stamp, item.lang === 'en' ? ' · Original em inglês' : '');
  return row;
}
function card(item) {
  const el = make('article', '', 'revista-card');
  el.dataset.topic = item.category;
  const heading = make('h3', item.title);
  heading.lang = item.lang;
  const open = make('a', 'Ler ficha da notícia →');
  open.href = '#noticia-' + item.id;
  open.dataset.newsOpen = item.id;
  open.setAttribute('aria-label', 'Ler ficha: ' + item.title);
  el.append(make('span', label[item.category], 'revista-category'), heading, meta(item), open);
  return el;
}
function render() {
  if (!loaded) return;
  const filtered = items.filter(item => filter.value === 'all' || filter.value === item.category);
  list.replaceChildren(...filtered.slice(0,limit).map(card));
  more.hidden = filtered.length <= limit;
  const today = filtered.filter(item => dateKey.format(new Date(item.publishedAt)) === dateKey.format(new Date())).length;
  status.textContent = (filtered.length ? `${filtered.length} manchetes recentes · ${today} de hoje.` : 'Nenhuma manchete recente neste tema.') +
    (checked ? ' Consulta em ' + time.format(checked) + ' (horário de Brasília).' : '');
}
function route(focus = false) {
  const id = location.hash.match(/^#noticia-([a-f0-9]{16})$/)?.[1];
  home.hidden = !failed && Boolean(id && loaded);
  article.hidden = !id || !loaded || failed;
  if (!id) {
    document.title = 'Radar BravaCode · Tecnologia e IA';
    if (focus) (list.querySelector('[data-news-open="' + (lastCard || '') + '"]') || $('revista-title')).focus();
    return;
  }
  if (!loaded || failed) return;
  const item = items.find(entry => entry.id === id);
  const back = make('a','← Voltar às notícias');
  back.href = '#';
  if (!item) {
    const title = make('h1', 'Notícia fora da edição atual');
    title.tabIndex = -1;
    article.replaceChildren(back, title, make('p', 'Esta ficha saiu da janela de manchetes recentes. Veja as fontes ou volte à edição atual.'));
    if (focus) title.focus();
    return;
  }
  lastCard = item.id;
  const title = make('h1', item.title);
  title.lang = item.lang;
  title.tabIndex = -1;
  const source = make('a', 'Ler no site de origem ↗', 'carreira-button');
  source.href = item.url;
  article.replaceChildren(back, make('p',label[item.category],'revista-category'), title, meta(item),
    make('h2','Como avaliar essa notícia'),
    make('p', context[item.category]),
    make('p', 'Esta é uma ficha de curadoria da BravaCode. Leia a publicação original para ver os detalhes.'),
    source);
  document.title = item.title + ' · Radar BravaCode';
  if (focus) title.focus();
}
async function load() {
  retry.hidden = true;
  partial.hidden = true;
  list.setAttribute('aria-busy', 'true');
  status.textContent = 'Consultando as fontes de notícias…';
  try {
    const response = await fetch('/api/noticias', { signal: AbortSignal.timeout(16000) });
    if (!response.ok) throw new Error('feed indisponível');
    const data = await response.json();
    if (!Array.isArray(data.items) || !Array.isArray(data.sources)) throw new Error('feed inválido');
    items = data.items.map(safe).filter(Boolean);
    checked = Number.isFinite(Date.parse(data.checkedAt)) ? new Date(data.checkedAt) : null;
    const missing = data.sources.filter(source => source && !source.ok && typeof source.name === 'string').map(source => source.name);
    if (missing.length) {
      partial.textContent = 'Consulta parcial. Fontes indisponíveis: ' + missing.join(', ') + '.';
      partial.hidden = false;
    }
    loaded = true;
    failed = false;
    $('revista-filtros').hidden = false;
    render();
    route(Boolean(location.hash));
  } catch {
    failed = true;
    home.hidden = false;
    article.hidden = true;
    status.textContent = 'Não foi possível carregar as manchetes agora. Tente novamente ou consulte as fontes abaixo.';
    retry.hidden = false;
  } finally { list.removeAttribute('aria-busy'); }
}
filter.addEventListener('change', () => { limit = 9; render(); });
more.addEventListener('click', () => {
  const previous = list.children.length;
  limit += 9; render();
  list.children[previous]?.querySelector('a')?.focus();
});
retry.addEventListener('click', load);
window.addEventListener('hashchange', () => route(true));
$('revista-title').tabIndex = -1;
load();
