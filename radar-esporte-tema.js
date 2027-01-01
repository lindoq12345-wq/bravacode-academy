import { bindTheme } from './theme.js?v=2';

const control = document.querySelector('#sports-theme');
const label = control.querySelector('.sports-theme-label');
const toggle = bindTheme(theme => {
  const next = theme === 'dark' ? 'claro' : 'escuro';
  label.textContent = theme === 'dark' ? 'Escuro' : 'Claro';
  control.setAttribute('aria-label', 'Ativar tema ' + next);
}, { defaultTheme: 'light' });
control.hidden = false;
control.addEventListener('click', toggle);
