// O novo design editorial dispensa movimento decorativo e contadores animados.
if (!document.documentElement.dataset.radarStyle) {
// Professional home motion layer.
// Decorative only: content and controls remain usable without this module,
// and every effect is disabled when the visitor prefers reduced motion.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

document.documentElement.classList.add('js-redesign');

// Reading progress + compact sticky header.
const progress = document.createElement('div');
progress.className = 'pro-scroll-progress';
progress.setAttribute('aria-hidden', 'true');
document.body.prepend(progress);

const header = document.querySelector('.academy-header');
let scrollQueued = false;
function updateScrollState() {
  scrollQueued = false;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  progress.style.transform = `scaleX(${ratio})`;
  header?.classList.toggle('is-scrolled', window.scrollY > 24);
}
function queueScrollState() {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(updateScrollState);
}
window.addEventListener('scroll', queueScrollState, { passive: true });
window.addEventListener('resize', queueScrollState);
updateScrollState();

// Scroll reveals, including sections/cards inserted later by app.js and the
// Radar feed. Stagger is capped so long lists never feel sluggish.
const revealSelector = [
  '.portal-story',
  '.renew-card',
  '.utility-hub',
  '.utility-card',
  '.philosophy-block',
  '.home-course',
  '.progress-panel',
  '.practice-workbench',
  '.catalog-module',
  '#progresso',
  '#apoio',
].join(',');
const observed = new WeakSet();
let revealObserver;

function revealNow(element) {
  element.classList.add('is-revealed');
}

function prepareReveal(element, index = 0) {
  if (observed.has(element)) return;
  observed.add(element);
  element.dataset.reveal = '';
  element.style.setProperty('--reveal-delay', `${Math.min(index, 4) * 35}ms`);
  if (reducedMotion.matches || !revealObserver) revealNow(element);
  else revealObserver.observe(element);
}

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      revealObserver.unobserve(entry.target);
      revealNow(entry.target);
    }
  }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
}

function observeReveals(root) {
  if (!root || root.nodeType !== 1) return;
  const candidates = [];
  if (root.matches(revealSelector)) candidates.push(root);
  candidates.push(...root.querySelectorAll(revealSelector));
  candidates.forEach((element, index) => prepareReveal(element, index % 6));
}

const main = document.querySelector('main');
if (main) {
  observeReveals(main);
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) observeReveals(node);
    }
  }).observe(main, { childList: true, subtree: true });
}

// Animated counters for the hero/catalog facts (480h, modules, R$ 0).
const counted = new WeakSet();
function animateCounter(element) {
  if (counted.has(element)) return;
  counted.add(element);
  const original = element.textContent.trim();
  const match = original.match(/^(R\$\s*)?(\d+)(h)?$/);
  if (!match || reducedMotion.matches) return;
  const target = Number(match[2]);
  if (!Number.isFinite(target) || target === 0) return;
  const prefix = match[1] || '';
  const suffix = match[3] || '';
  const duration = 650;
  const start = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    element.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(frame);
    else element.textContent = original;
  }
  requestAnimationFrame(frame);
}

let counterObserver;
if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  counterObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      counterObserver.unobserve(entry.target);
      animateCounter(entry.target);
    }
  }, { threshold: 0.45 });
}
function observeCounters(root) {
  if (!root || root.nodeType !== 1) return;
  const counters = root.querySelectorAll('.home-facts strong, .catalog-facts strong');
  for (const counter of counters) {
    if (counterObserver) counterObserver.observe(counter);
    else animateCounter(counter);
  }
}
if (main) {
  observeCounters(main);
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) observeCounters(node);
    }
  }).observe(main, { childList: true, subtree: true });
}

// Subtle contained tilt on the hero visual and cards. Pointer-only; the
// transform stays on the card itself and never moves decoration over copy.
if (!reducedMotion.matches && finePointer.matches) {
  const tiltSelector = '.study-card, .renew-card';
  document.addEventListener('pointermove', (event) => {
    const card = event.target.closest?.(tiltSelector);
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--tilt-x', `${(-y * 3.2).toFixed(2)}deg`);
    card.style.setProperty('--tilt-y', `${(x * 4.2).toFixed(2)}deg`);
  }, { passive: true });
  document.addEventListener('pointerout', (event) => {
    const card = event.target.closest?.(tiltSelector);
    if (!card || card.contains(event.relatedTarget)) return;
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
  }, { passive: true });
}

// If the OS setting changes mid-session, reveal everything immediately.
reducedMotion.addEventListener?.('change', (event) => {
  if (!event.matches) return;
  document.querySelectorAll('[data-reveal]').forEach(revealNow);
});

}
