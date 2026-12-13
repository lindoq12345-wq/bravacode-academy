// Some touch browsers apply :active only on release. Mirror the press visually,
// without canceling a gesture or replacing the button's native action.
const control = [
  'button', 'input:is([type="button"],[type="submit"],[type="reset"],[type="image"])',
  '[role="button"]', 'details>summary',
  ':is(.academy-header,.revista-header,.sports-header,.carreira-header) nav a[href]',
  '.study-header>a:not(.brand),.study-header nav a[href]',
  'a:is(.button,.quiet-button,.text-button,.btn,.cta,.primary,.secondary,.carreira-button,.sports-button,.portal-archive,.radar-whatsapp,.radio-button,.renew-button,.revista-button,.action-button)',
].join(',');
let finger = null;
let timer = 0;
function clearPress() {
  window.clearTimeout(timer);
  finger?.node.removeAttribute('data-press-touch');
  finger = null;
}
document.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  clearPress();
  const node = event.target instanceof Element ? event.target.closest(control) : null;
  if (!node || node.closest(':disabled,[aria-disabled="true"],.is-disabled,[inert]')) return;
  node.setAttribute('data-press-touch', '');
  finger = { id:event.pointerId, node, x:event.clientX, y:event.clientY, began:performance.now() };
}, { passive:true });
document.addEventListener('pointermove', event => {
  if (finger?.id === event.pointerId &&
      Math.hypot(event.clientX-finger.x,event.clientY-finger.y)>12) clearPress();
}, { passive:true });
document.addEventListener('pointercancel', event => {
  if (finger?.id === event.pointerId) clearPress();
}, { passive:true });
document.addEventListener('pointerup', event => {
  if (finger?.id === event.pointerId) {
    timer = window.setTimeout(clearPress, Math.max(0,125-(performance.now()-finger.began)));
  }
}, { passive:true });
window.addEventListener('blur', clearPress);
window.addEventListener('pagehide', clearPress);

// Decorative icons are not labels. Keep their text out of textContent, ARIA names,
// translation keys and click handlers. Continue to use a control's existing icon
// where it already has one (particularly the compact live TV and radio controls).
const emojiControl = control + ', .brava-nav a[href], .revista-pracas a[href], a[data-portal-category], a.revista-chip, [role="tab"]';
const ownIcon = '[data-brava-own-icon],svg,img,.menu-glyph,.profile-avatar,.theme-icon,.material-icons';
const emojiOnly = /^(?:[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D\s▶⏸⏵⏩⏭♪➜→←×✕✖□▣−+…↗•]+)$/u;
const emojiStart = /^[\p{Extended_Pictographic}\p{Regional_Indicator}]/u;
const semanticIcons = [
  [/\b(buscar|pesquis\w*|search|find|filter|filtr\w*|lupa|procur\w*)\b/, '🔎'],
  [/\b(whatsapp|coment\w*|chat|fale|ajuda|help|assistente|faq)\b/, '💬'],
  [/\b(compartilh\w*|share|enviar|send)\b/, '📤'],
  [/\b(copi\w*|copy)\b/, '📋'],
  [/\b(curtir|like|favorit\w*)\b/, '💛'],
  [/\b(baix\w*|instal\w*|download|export\w*)\b/, '⬇️'],
  [/\b(curs\w*|estud\w*|aula\w*|course\w*|study|learn\w*)\b/, '📚'],
  [/\b(execut\w*|rodar|run|test\w*|simul\w*)\b/, '⚡'],
  [/\b(verific\w*|confirm\w*|valid\w*|verify)\b/, '✅'],
  [/\b(certific\w*|conqui\w*)\b/, '🏅'],
  [/\b(agenda|proxim\w*|eventos|calendar|upcoming)\b/, '📅'],
  [/\b(jogo\w*|placar|esport\w*|sport\w*|fifa|partida\w*|champions)\b/, '⚽'],
  [/\b(canal|video\w*|tv|watch|assistir|ao vivo|live)\b/, '📺'],
  [/\b(radio\w*|estac\w*)\b/, '📻'],
  [/\b(radar|notici\w*|manchet\w*|news|editoria\w*)\b/, '📰'],
  [/\b(brasil|regia\w*|mundo|world|idioma|ingles|english|language|internacional)\b/, '🌐'],
  [/\b(perfil|profile|conta|account|entrar|login)\b/, '👤'],
  [/\b(vaga\w*|estagio\w*|job\w*|carreira|career)\b/, '💼'],
  [/\b(progress\w*|tabel\w*|classific\w*|resultado\w*|stats)\b/, '📊'],
  [/\b(manual|guia|document\w*|referencia\w*)\b/, '📖'],
  [/\b(edit\w*|escrev\w*|respon\w*)\b/, '✏️'],
  [/\b(salv\w*|save)\b/, '💾'],
  [/\b(atualiz\w*|recar\w*|reinici\w*|retry|refresh|tentar)\b/, '🔄'],
  [/\b(cancel\w*|fechar|close|interromp\w*|parar)\b/, '✖️'],
  [/\b(voltar|anterior|back|previous)\b/, '↩️'],
  [/\b(expand\w*|mais|more|all|todas|todos)\b/, '➕'],
  [/\b(escuro|claro|theme|dark|light)\b/, '🌗'],
];
const actionIcons = [
  ['[data-player-play],[data-play],[data-tv-channel],[data-mini-play]', '▶️'],
  ['[data-agenda-mode],[data-ucl-mode]', '📅'],
  ['[data-sports-region],[data-praca],[data-radar-edition]', '🌐'],
  ['[data-more]', '➕'],
  ['header a[href$="#apoio"]', '💚'],
  ['[data-nav-tone="courses"]', '📚'],
  ['[data-nav-tone="radio"]', '📻'],
  ['[data-nav-tone="progress"]', '📊'],
  ['[data-nav-tone="career"]', '💼'],
  ['[data-i18n="help"],[data-radar-text="help"]', '💬'],
  ['[data-radar-text="english"]', '🌐'],
  ['[data-radar-text="jobs"]', '💼'],
  ['[data-radar-text="account"]', '👤'],
  ['[data-radar-text="fifaEvents"],a[href*="radar-esporte.html"]', '⚽'],
  ['a[href*="bravatv.html"]', '📺'],
  ['a[href*="noticias.html"]', '📰'],
  ['.bravatv-filters [data-filter]', '🎛️'],
];

function emojiTarget(node) {
  // Preserve layout and type-specific native interactions with inputs and media.
  if (node.matches('input, [data-no-auto-emoji], #copy-pix, [data-pix-amount]') ||
      node.closest('#apoio,[data-pix-dialog]')) return null;
  if (node.matches('.bravatv-card-main')) return node.querySelector('strong,.bravatv-card-name') || null;
  return node;
}

function decorate(node) {
  // O React é dono do que está dentro de #react-root: decorar ali (inserir
  // <span data-brava-emoji>) muda o DOM durante a hidratação e o React
  // acusa erro de hidratação (#418). Fora da raiz, nada muda.
  if (node.closest('#react-root')) return;
  const target = emojiTarget(node);
  if (!target) return;
  const existing = target.querySelector(':scope > [data-brava-emoji]');
  const raw = target.textContent.trim();
  if (!raw || target.querySelector(ownIcon) || emojiOnly.test(raw) || emojiStart.test(raw) || /^[▶⏸⏵⏩⏭♪]/u.test(raw)) {
    existing?.remove();
    return;
  }
  const normal = [node.getAttribute('aria-label'), node.getAttribute('data-radar-text'),
    node.getAttribute('data-i18n'), raw].filter(Boolean).join(' ').normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase();
  const icon = actionIcons.find(([selector]) => node.matches(selector))?.[1] ||
    semanticIcons.find(([rule]) => rule.test(normal))?.[1] ||
    (node.matches('summary') ? '📂' : node.matches('[aria-pressed], [role="tab"]') ? '🎛️' : '✨');
  if (existing) {
    if (existing.getAttribute('data-brava-emoji') !== icon) existing.setAttribute('data-brava-emoji', icon);
    return;
  }
  const badge = document.createElement('span');
  badge.setAttribute('aria-hidden', 'true');
  badge.setAttribute('data-brava-emoji', icon);
  target.prepend(badge);
}

const queue = new Set();
let frame = null;
function collect(node) {
  if (!(node instanceof Element) || node.matches('[data-brava-emoji]') || node.closest('#react-root')) return;
  const closest = node.closest(emojiControl);
  if (closest) queue.add(closest);
  node.querySelectorAll(emojiControl).forEach(item => { if (!item.closest('#react-root')) queue.add(item); });
}
function schedule() {
  if (frame !== null || !queue.size) return;
  frame = window.requestAnimationFrame(() => {
    frame = null;
    queue.forEach(node => { if (node.isConnected) decorate(node); });
    queue.clear();
  });
}
collect(document.body);
schedule();
new MutationObserver(changes => {
  for (const change of changes) {
    const target = change.target instanceof Element ? change.target : change.target.parentElement;
    const owner = target?.closest(emojiControl);
    if (owner) queue.add(owner);
    change.addedNodes.forEach(collect);
  }
  schedule();
}).observe(document.body, { childList: true, characterData: true, subtree: true });
