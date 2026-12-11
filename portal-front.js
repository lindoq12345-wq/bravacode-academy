import { articlePath } from './news-links.js';
const topics = Object.freeze({
  all: 'Todas as notícias',
  ia: 'Inteligência artificial',
  politica: 'Política',
  economia: 'Economia',
  esportes: 'Esportes',
  tech: 'Tecnologia',
  filosofia: 'Filosofia',
});
const dateLong = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'America/Sao_Paulo' });
const dateShort = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'America/Sao_Paulo' });
const clock = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
const editionClock = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit',
  hourCycle: 'h23', timeZone: 'America/Sao_Paulo',
});
const refreshInterval = 60_000;
const breakingWindow = 6 * 3600_000;
function editionDay(instant) {
  const parts = Object.fromEntries(editionClock.formatToParts(instant).map(part => [part.type, part.value]));
  return Date.UTC(+parts.year, +parts.month - 1, +parts.day - (+parts.hour < 7 ? 1 : 0));
}
function isUrgent(item, now) {
  const age = now - Date.parse(item.publishedAt);
  return item.breaking === true && age >= 0 && age < breakingWindow;
}
export function rankCover(items, now = Date.now()) {
  return items.map(item => {
    const published = Date.parse(item.publishedAt);
    return { item, published, day: editionDay(published), urgent: isUrgent(item, now) };
  }).sort((a, b) => Number(b.urgent) - Number(a.urgent) ||
    b.day - a.day ||
    Number(b.item.lang === 'pt-BR') - Number(a.item.lang === 'pt-BR') ||
    Number(b.item.featured === true) - Number(a.item.featured === true) ||
    b.published - a.published)
    .map(entry => entry.item);
}
const field = (root, selector) => root.querySelector(selector);
let snapshot = null;
let request = null;

export function frontMarkup() {
  return `<section class="portal-front" id="portal-front" lang="pt-BR" dir="ltr" aria-labelledby="portal-title">
    <div class="portal-edition"><p><span aria-hidden="true"></span> LINDOQ NO RADAR</p><time id="portal-edition-date"></time></div>
    <div class="portal-masthead">
      <div class="home-floats" aria-hidden="true"><span class="home-float">&lt;/&gt;</span><span class="home-float">print()</span><span class="home-float">{ }</span><span class="home-float">def</span><span class="home-float">=&gt;</span><span class="home-float">AI</span></div>
      <div><h1 id="portal-title">Notícias do Brasil e do mundo</h1><p>Notícias com fontes e cobertura regional. No Radar do Esporte, confira placares, agenda de jogos e tabelas.</p></div>
      <div class="portal-ctas"><a class="portal-archive portal-archive--accent" href="./noticias.html">Ver todas as notícias <span aria-hidden="true">›</span></a><a class="portal-archive portal-archive--accent" href="./radar-esporte.html">Radar do Esporte <span aria-hidden="true">›</span></a><a class="portal-archive" href="./noticias.html#regioes">Brasil por região</a><a class="portal-archive radar-whatsapp" href="https://whatsapp.com/channel/0029Vb9PLQ67oQhaq3gmED41" target="_blank" rel="noopener noreferrer">Canal WhatsApp</a></div>
    </div>
    <fieldset class="portal-topics portal-topics-pending" id="portal-topics" disabled>
      <legend class="sr-only">Filtrar manchetes por tema</legend>
      ${Object.entries(topics).map(([id, name]) => `<button type="button" data-news-topic="${id}" aria-pressed="${id === 'all'}">${name}</button>`).join('')}
    </fieldset>
    <div id="portal-content" aria-busy="true">
      <div class="portal-stage portal-initial" aria-hidden="true">
        <div class="portal-hero"><div class="portal-illustration radar-display portal-radar-backdrop" aria-hidden="true"><div class="radar-dial"></div></div><div class="portal-hero-copy"><span class="portal-placeholder"></span><span class="portal-placeholder"></span></div></div>
      </div>
    </div>
    <p id="portal-status" class="portal-status" role="status" aria-live="polite">Carregando a edição do Lindoq no Radar…</p>
    <button type="button" id="portal-retry" class="portal-archive" hidden>Atualizar manchetes</button>
    <p class="portal-status"><a href="#cursos">Ver catálogo de cursos</a></p>
  </section>`;
}
function el(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}
function normalize(value) {
  if (!value || typeof value.id !== 'string' || !/^[a-f0-9]{16}$/.test(value.id) ||
      typeof value.title !== 'string' || !value.title.trim() || typeof value.source !== 'string' ||
      value.category === 'all' || !Object.hasOwn(topics, value.category) || !Number.isFinite(Date.parse(value.publishedAt))) return null;
  return { ...value, lang: value.lang === 'en' ? 'en' : 'pt-BR' };
}
function stamp(item) {
  const row = el('p', 'portal-meta', `${item.source} · `);
  const time = el('time', '', dateShort.format(new Date(item.publishedAt)));
  time.dateTime = item.publishedAt;
  row.append(time, item.lang === 'en' ? ' · Em inglês' : '');
  return row;
}
function radarBackdrop() {
  const art = el('div', 'portal-illustration radar-display portal-radar-backdrop');
  art.setAttribute('aria-hidden', 'true');
  art.append(el('div', 'radar-dial'));
  return art;
}
function story(item, lead = false) {
  const container = el('article', lead ? 'portal-hero' : 'portal-story');
  container.dataset.topic = item.category;
  if (lead) container.append(radarBackdrop());
  const copy = el('div', lead ? 'portal-hero-copy' : 'portal-story-copy');
  const heading = el(lead ? 'h2' : 'h3');
  const link = el('a', '', item.title);
  link.href = articlePath(item.id);
  link.lang = item.lang;
  heading.append(link);
  if (isUrgent(item, Date.now())) copy.append(el('strong', 'portal-breaking', 'Última hora'));
  else if (item.featured === true) copy.append(el('strong', 'portal-breaking', 'Destaque'));
  copy.append(el('p', 'portal-kicker', topics[item.category]), heading, stamp(item));
  container.append(copy);
  return container;
}
const scenes = [
  ['tecnologia', 'Tecnologia', item => ['ia', 'tech'].includes(item.category)],
  ['brasil', 'Brasil', item => item.region === 'brasil' && item.category !== 'esportes'],
  ['esportes', 'Esportes', item => item.category === 'esportes'],
];
function coverStories(items, lead) {
  // Keep the editorial lead first. If it already represents a scene, reuse it there.
  const leadScene = scenes.find(([, , includes]) => includes(lead));
  const result = [{ id: leadScene?.[0] || 'agora', label: leadScene?.[1] || 'Agora', item: lead }];
  const used = new Set([lead.id]);
  for (const [id, label, includes] of scenes) {
    if (id === leadScene?.[0]) continue;
    const matches = items.filter(item => !used.has(item.id) && includes(item));
    const item = matches.find(item => item.lang === 'pt-BR') || matches[0];
    if (item) {
      result.push({ id, label, item });
      used.add(item.id);
    }
  }
  return result;
}
function coverReel(items, lead, previousScene) {
  const slides = coverStories(items, lead);
  const card = story(lead, true);
  if (slides.length < 2) return card;
  card.dataset.coverReel = '';
  card.setAttribute('aria-label', 'Manchetes em destaque');
  const controls = el('div', 'portal-reel-controls');
  const menu = el('div', 'portal-reel-scenes');
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Escolher tema em destaque');
  const announcer = el('span', 'sr-only');
  announcer.setAttribute('role', 'status');
  const buttons = slides.map(scene => {
    const button = el('button', 'portal-reel-tab', scene.label);
    button.type = 'button';
    menu.append(button);
    return button;
  });
  const hint = el('p', 'portal-reel-hint', 'Deslize ou escolha um tema');
  controls.append(menu, hint, announcer);
  card.append(controls);
  let current = 0;
  function apply(index, announce = true) {
    current = (index + slides.length) % slides.length;
    const slide = slides[current];
    const old = card.querySelector('.portal-hero-copy');
    const copy = story(slide.item, true).querySelector('.portal-hero-copy');
    const summary = typeof slide.item.dek === 'string' ? slide.item.dek.trim() : '';
    if (summary) {
      const words = summary.length > 210 ? summary.slice(0, 208).replace(/\s+\S*$/u, '') + '…' : summary;
      const note = el('p', 'portal-reel-summary', words);
      note.lang = slide.item.lang;
      copy.insertBefore(note, copy.querySelector('.portal-meta'));
    }
    old.replaceWith(copy);
    card.dataset.scene = slide.id;
    card.dataset.topic = slide.item.category;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
    if (announce) {
      card.dataset.manualScene = slide.id;
      copy.classList.add('portal-reel-enter');
      announcer.textContent = slide.label + ': ' + slide.item.title;
    }
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => {
    if (index !== current) apply(index);
  }));
  menu.addEventListener('keydown', event => {
    if (!buttons.includes(event.target) || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = buttons.indexOf(event.target);
    apply(event.key === 'Home' ? 0 : event.key === 'End' ? slides.length - 1 : index + (event.key === 'ArrowRight' ? 1 : -1));
    buttons[current].focus();
  });
  let start = null;
  let suppress = false;
  card.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && event.isPrimary && !event.target.closest('.portal-reel-controls')) {
      start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  });
  card.addEventListener('pointercancel', () => { start = null; });
  card.addEventListener('pointerup', event => {
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
    suppress = true;
    if (card.contains(document.activeElement) && !menu.contains(document.activeElement)) {
      buttons[current].focus({ preventScroll: true });
    }
    apply(current + (dx < 0 ? 1 : -1));
    window.setTimeout(() => { suppress = false; }, 350);
  });
  card.addEventListener('click', event => {
    if (suppress && event.detail && event.target.closest('a')) event.preventDefault();
  }, { capture: true });
  const restored = slides.findIndex(scene => scene.id === previousScene);
  if (restored >= 0) card.dataset.manualScene = previousScene;
  apply(Math.max(0, restored), false);
  return card;
}
function fetchFront(force = false) {
  if (!force && snapshot && Date.now() - snapshot.received < refreshInterval) return Promise.resolve(snapshot);
  if (request) return request;
  request = (async () => {
    const response = await fetch('./api/noticias', { cache: 'no-cache', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('notícias indisponíveis');
    const data = await response.json();
    if (!Array.isArray(data.items) || !Array.isArray(data.sources)) throw new Error('notícias inválidas');
    snapshot = {
      items: data.items.map(normalize).filter(Boolean),
      checked: Number.isFinite(Date.parse(data.checkedAt)) ? new Date(data.checkedAt) : null,
      received: Date.now(),
    };
    return snapshot;
  })().finally(() => { request = null; });
  return request;
}
const utilityDesks = ['vagas', 'em-alta', 'tecnologia', 'entretenimento', 'auto'];
const knownDesk = [
  ['vagas', /^Vagas e concursos[: ·]/i],
  ['em-alta', /^Em alta(?: nas redes)?[: ·]/i],
  ['entretenimento', /^Radar Entretenimento[: ·]/i],
  ['auto', /^Radar Auto[: ·]/i],
  ['tecnologia', /^Tecnologia de consumo[: ·]/i],
];
export function pickUtilityHighlights(items, now = Date.now()) {
  const highlights = new Map();
  for (const item of items) {
    if (typeof item?.title !== 'string' || !item.title.trim() || !/^[a-f0-9]{16}$/.test(item.id)) continue;
    const time = Date.parse(item.publishedAt);
    if (!Number.isFinite(time) || time > now || now - time >= 7 * 86400000) continue;
    if (item.cardUntil != null && !(Date.parse(item.cardUntil) > now)) continue;
    const desk = utilityDesks.includes(item.desk) ? item.desk :
      knownDesk.find(([, pattern]) => pattern.test(item.title))?.[0] ??
      (['tech', 'ia'].includes(item.category) ? 'tecnologia' : null);
    if (!desk || (desk === 'vagas' && !item.cardUntil)) continue;
    const priority = Number(item.desk === desk);
    const previous = highlights.get(desk);
    if (!previous || time > previous.time || (priority > previous.priority && desk === 'tecnologia' && now - time < 86400000)) {
      if (previous?.priority > priority && desk === 'tecnologia' && now - previous.time < 86400000) continue;
      highlights.set(desk, { item, time, priority });
    }
  }
  return new Map([...highlights].map(([desk, entry]) => [desk, entry.item]));
}
export function renderUtilityHighlights(container, items = snapshot?.items ?? []) {
  const highlights = pickUtilityHighlights(items);
  for (const card of container?.querySelectorAll('[data-utility-desk]') ?? []) {
    const headline = card.querySelector('[data-utility-feature]');
    const fallback = card.querySelector('[data-utility-default]');
    const item = highlights.get(card.dataset.utilityDesk);
    if (item) {
      headline.href = articlePath(item.id);
      headline.textContent = item.title;
    } else {
      headline.removeAttribute('href');
      headline.textContent = '';
    }
    headline.hidden = !item;
    fallback.hidden = Boolean(item);
  }
}

export function bindFront(root) {
  if (!root) return;
  const content = field(root, '#portal-content'), status = field(root, '#portal-status');
  const menu = field(root, '#portal-topics'), retry = field(root, '#portal-retry');
  const edition = field(root, '#portal-edition-date');

  const reserve = () => { menu.hidden = false; menu.disabled = true; menu.classList.add('portal-topics-pending'); };
  reserve();
  let active = 'all', feed, loadInFlight = false, renderKey, updateAfterFocus = false;
  function render(quiet = false) {
    const now = Date.now();
    const items = rankCover(feed.items.filter(item => active === 'all' || item.category === active), now);
    const nextKey = JSON.stringify([active, feed.checked, items.map(item => [
      item.id, item.title, item.dek, item.source, item.publishedAt, item.lang, item.category, item.region,
      item.featured === true, isUrgent(item, now),
    ])]);
    if (nextKey === renderKey) return;
    if (quiet && content.contains(document.activeElement)) {
      updateAfterFocus = true;
      return;
    }
    updateAfterFocus = false;
    renderKey = nextKey;
    const previousScene = quiet ? content.querySelector('[data-cover-reel]')?.dataset.manualScene : undefined;
    const lead = items[0];
    if (!lead) {
      content.replaceChildren(el('p', 'portal-empty', 'Sem manchetes recentes neste tema. Explore os outros filtros ou abra o Radar.'));
      status.textContent = 'Nenhuma manchete exibida.';
      return;
    }
    const candidates = items.filter(item => item.id !== lead.id);
    const rest = candidates.slice(0,4);
    if (active === 'all' && rest.length === 4 && rest.every(item => item.source === lead.source)) {
      const another = candidates.find(item => item.source !== lead.source &&
        Date.parse(lead.publishedAt) - Date.parse(item.publishedAt) < 48 * 3600_000);
      if (another) rest[3] = another;
    }
    const stage = el('div', 'portal-stage');
    stage.append(active === 'all' ? coverReel(items, lead, previousScene) : story(lead, true));
    if (rest.length) {
      const latest = el('section', 'portal-latest');
      latest.setAttribute('aria-labelledby','portal-latest-heading');
      const latestHeading = el('h2','', 'Mais manchetes');
      latestHeading.id = 'portal-latest-heading';
      latest.append(radarBackdrop(), latestHeading, ...rest.map(item => story(item)));
      stage.append(latest);
    }
    content.replaceChildren(stage);
    status.textContent = `${rest.length + 1} manchetes na capa` +
      (feed.checked ? ' · Edição publicada às ' + clock.format(feed.checked) + ' (Brasília)' : '') + '.';
  }
  async function load({ quiet = false, force = false } = {}) {
    if (loadInFlight) return;
    loadInFlight = true;
    if (!quiet) {
      retry.hidden = true;
      content.setAttribute('aria-busy','true');
      if (!feed) status.textContent = 'Carregando a edição do Lindoq no Radar…';
    }
    try {
      const refreshed = await fetchFront(force);
      if (quiet && feed?.checked && (!refreshed.checked || refreshed.checked < feed.checked)) return;
      feed = refreshed;
      if (!root.isConnected) return;
      renderUtilityHighlights(root.parentElement, feed.items);
      if (feed.checked) {
        edition.textContent = dateLong.format(feed.checked);
        edition.dateTime = feed.checked.toISOString();
      }
      menu.disabled = !feed.items.length;
      if (feed.items.length) menu.classList.remove('portal-topics-pending');
      retry.hidden = true;
      render(quiet);
    } catch {
      if (!root.isConnected) return;
      if (feed?.items.length) {
        retry.hidden = false;
        return;
      }
      const alternate = el('section','portal-empty');
      alternate.append(el('h2','', 'O Radar continua disponível.'));
      alternate.append(el('p','', 'Não conseguimos carregar a edição agora. Abra o blog ou tente novamente; os cursos continuam abaixo.'));
      const link = el('a','portal-archive','Abrir o Radar');
      link.href = './noticias.html';
      alternate.append(link);
      content.replaceChildren(alternate);
      status.textContent = 'Manchetes indisponíveis neste momento.';
      retry.hidden = false;
    } finally {
      loadInFlight = false;
      content.setAttribute('aria-busy','false');
    }
  }
  menu.addEventListener('click', event => {
    const button = event.target.closest('button[data-news-topic]');
    if (!button || !feed || !Object.hasOwn(topics, button.dataset.newsTopic)) return;
    active = button.dataset.newsTopic;
    for (const control of menu.querySelectorAll('button')) control.setAttribute('aria-pressed', String(control === button));
    render();
  });
  retry.addEventListener('click', () => void load({ force: true }));
  content.addEventListener('focusout', () => {
    queueMicrotask(() => {
      if (updateAfterFocus && !content.contains(document.activeElement)) render(true);
    });
  });
  const refresh = (force = false) => {
    if (!root.isConnected) {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      return;
    }
    if (!document.hidden) void load({ quiet: true, force });
  };
  const onVisibility = () => refresh();
  const timer = window.setInterval(() => refresh(true), refreshInterval);
  document.addEventListener('visibilitychange', onVisibility);
  void load();
}
