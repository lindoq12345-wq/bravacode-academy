import { initSwarmCursores } from "./swarm-cursores.js";
import { bindTheme } from "./theme.js";

// A trilha de certificação de IA não tem seletor de tema próprio.
// Aplique a escolha salva nas outras páginas mesmo com movimento reduzido.
if (document.getElementById("trilha-titulo")) bindTheme();
initSwarmCursores();
// Decorative entrances only. Content remains visible with JS disabled or motion reduced.
const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const targets = '.portal-masthead,.portal-hero,.portal-story,.home-intro,.home-course,.renew-card,.carreira-hero,.carreira-card,.revista-card,.study-panel,.study-page > h1';

if (motion.matches && 'IntersectionObserver' in window) {
  const main = document.querySelector('main');
  if (main) {
    const observed = new WeakSet();
    const arrivals = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        arrivals.unobserve(target);
        if (motion.matches) target.setAttribute('data-brava-arrival', '');
      }
    }, { threshold: 0.12 });

    function observe(node) {
      if (node.nodeType !== 1) return;
      const candidates = node.matches(targets) ? [node] : node.querySelectorAll(targets);
      for (const target of candidates) {
        if (observed.has(target)) continue;
        observed.add(target);
        arrivals.observe(target);
      }
    }
    observe(main);
    // The news feed and the learning routes insert cards after page load.
    new MutationObserver(records => {
      for (const { addedNodes } of records) {
        for (const node of addedNodes) observe(node);
      }
    }).observe(main, { childList: true, subtree: true });
  }
}
