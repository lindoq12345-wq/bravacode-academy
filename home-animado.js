// Home animada: o fundo muda com a seção em foco e os cartões entram ao rolar.
// Tudo decorativo: sem JavaScript ou com movimento reduzido, o conteúdo fica
// intacto e o fundo padrão do tema continua valendo.
const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const backdrop = document.querySelector('.home-backdrop');

function temaDaSecao(section) {
  if (section.id === 'portal-front') return 'radar';
  if (section.id === 'cursos') return 'cursos';
  if (section.id === 'progresso') return 'progresso';
  if (section.id === 'apoio') return 'apoio';
  if (section.classList.contains('home-intro')) return 'academy';
  if (section.classList.contains('home-course')) return 'cursos';
  if (section.classList.contains('progress-panel')) return 'progresso';
  if (section.classList.contains('renew-support')) return 'apoio';
  if (section.classList.contains('practice-workbench')) return 'carreira';
  if (section.classList.contains('renew-section')) {
    if (section.querySelector('#ferramentas-title')) return 'ferramentas';
    if (section.querySelector('#faq-home-title')) return 'faq';
    if (section.querySelector('#trilhas-title')) return 'cursos';
    return 'trilhas';
  }
  return 'academy';
}

if (!document.documentElement.dataset.radarStyle && motion.matches && backdrop) {
  const camadas = [...backdrop.querySelectorAll('span')];
  let ativa = camadas.find((camada) => camada.classList.contains('is-on')) || camadas[0];
  let temaAtual = ativa.className.replace('tema-', '').replace(' is-on', '').trim() || 'radar';

  function aplicarTema(tema) {
    if (tema === temaAtual) return;
    temaAtual = tema;
    const proxima = camadas.find((camada) => camada !== ativa);
    if (!proxima) return;
    proxima.className = `tema-${tema}`;
    proxima.classList.add('is-on');
    ativa.classList.remove('is-on');
    ativa = proxima;
  }

  function secaoEmFoco() {
    const main = document.querySelector('main');
    if (!main) return 'radar';
    const secoes = [...main.querySelectorAll(':scope > section')];
    if (!secoes.length) return 'radar';
    const linha = window.innerHeight * 0.45;
    let escolhida = secoes[0];
    for (const secao of secoes) {
      if (secao.getBoundingClientRect().top <= linha) escolhida = secao;
    }
    return temaDaSecao(escolhida);
  }

  let agendado = false;
  function aoRolar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => {
      agendado = false;
      aplicarTema(secaoEmFoco());
    });
  }

  window.addEventListener('scroll', aoRolar, { passive: true });
  window.addEventListener('resize', aoRolar);
  window.addEventListener('hashchange', () => window.setTimeout(() => aplicarTema(secaoEmFoco()), 60));
  aplicarTema(secaoEmFoco());
}

if (!document.documentElement.dataset.radarStyle && motion.matches && 'IntersectionObserver' in window) {
  const main = document.querySelector('main');
  if (main) {
    // Ativa o estado inicial escondido do reveal (home-animado.css): só
    // com JS + movimento permitido, para o conteúdo nunca sumir sem JS.
    document.documentElement.dataset.bravaAnim = '';
    const alvos = '.catalog li, .renew-section, .progress-panel, .practice-workbench, #progresso, #apoio, #cursos';
    const observado = new WeakSet();
    const chegadas = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        chegadas.unobserve(target);
        if (motion.matches) target.setAttribute('data-brava-arrival', '');
      }
    }, { threshold: 0.12 });

    function observar(node) {
      if (node.nodeType !== 1) return;
      const candidatos = node.matches(alvos) ? [node] : node.querySelectorAll(alvos);
      for (const alvo of candidatos) {
        if (observado.has(alvo)) continue;
        observado.add(alvo);
        chegadas.observe(alvo);
      }
    }
    observar(main);
    // A rota inicial e as trocas de rota recriam as seções dentro de main.
    new MutationObserver((records) => {
      for (const { addedNodes } of records) {
        for (const node of addedNodes) observar(node);
      }
    }).observe(main, { childList: true, subtree: true });
  }
}
