export function bindTheme(onChange = () => {}, { defaultTheme } = {}) {
  const media = window.matchMedia('(prefers-color-scheme: light)');
  const key = 'bravacode.theme';
  let preferred;
  try {
    preferred = JSON.parse(localStorage.getItem(key));
  } catch { /* O tema também funciona com o armazenamento desativado. */ }

  function apply() {
    const system = defaultTheme || (media.matches ? 'light' : 'dark');
    const theme = preferred === 'light' || preferred === 'dark' ? preferred : system;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b0d1a' : '#f6f7ff');
    onChange(theme);
  }

  media.addEventListener('change', apply);
  apply();
  return () => {
    preferred = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(key, JSON.stringify(preferred));
    } catch { /* A escolha permanece ativa nesta página. */ }
    apply();
  };
}
