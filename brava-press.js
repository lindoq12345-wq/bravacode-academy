// Some touch browsers apply :active only on release. Mirror the press visually,
// without canceling a gesture or replacing the button's native action.
const control = [
  'button', 'input:is([type="button"],[type="submit"],[type="reset"],[type="image"])',
  '[role="button"]', 'details>summary',
  ':is(.academy-header,.revista-header,.sports-header,.carreira-header) nav a[href]',
  '.study-header>a:not(.brand)',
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
