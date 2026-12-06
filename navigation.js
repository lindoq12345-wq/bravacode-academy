export function bindNavigation(doc, view) {
  const toggle = doc.querySelector('#nav-toggle');
  const nav = doc.querySelector('#primary-nav');
  const profile = doc.querySelector('#profile-menu');
  const help = doc.querySelector('#assistant-open');
  const main = doc.querySelector('#main');
  const installStatus = doc.querySelector('#install-status');
  const compact = view.matchMedia('(max-width: 72rem)');

  function showMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.hidden = compact.matches && !open;
    if (open) nav.scrollLeft = 0;
    else if (installStatus) installStatus.hidden = true;
  }

  function updateLayout() {
    const focus = doc.activeElement;
    toggle.hidden = !compact.matches;
    showMenu(false);
    if (compact.matches && nav.contains(focus)) toggle.focus();
    else if (!compact.matches && focus === toggle) nav.querySelector('a').focus();
  }

  toggle.addEventListener('click', () => {
    if (profile) profile.open = false;
    showMenu(nav.hidden);
  });

  doc.addEventListener('click', event => {
    if (toggle.contains(event.target)) return;
    if (nav.contains(event.target)) {
      const route = event.target.closest('a[href]');
      if (!route && !help?.contains(event.target)) return;
      if (route?.hasAttribute('data-route') && route.hash === view.location.hash) main.focus();
    }
    showMenu(false);
  });

  nav.addEventListener('focusin', event => {
    if (compact.matches) {
      event.target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant', container: 'nearest' });
    }
  });
  doc.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) showMenu(false);
  });
  doc.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (compact.matches && !nav.hidden) {
      showMenu(false);
      toggle.focus();
    } else if (profile?.open && profile.contains(doc.activeElement)) {
      profile.open = false;
      profile.querySelector('summary').focus();
    }
  });
  doc.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    main.focus();
    main.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  view.addEventListener('hashchange', () => showMenu(false));
  compact.addEventListener('change', updateLayout);
  updateLayout();
  toggle.closest("header").dataset.navReady = "true";
  return { focusHelp: () => (nav.hidden ? toggle : help ?? nav.querySelector("a")).focus() };
}
