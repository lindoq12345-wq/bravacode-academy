import { readCertificateToken, verifyCertificate } from './certificado-assinado.js';
import { bindTheme } from './theme.js';

const $ = id => document.getElementById(id);
const theme = $('certificado-tema');
theme.addEventListener('click', bindTheme(value => {
  theme.textContent = value === 'dark' ? 'Tema claro' : 'Tema escuro';
}));
theme.hidden = false;

const status = $('certificado-status');
const details = $('certificado-dados');
const unavailable = 'Não foi possível consultar a chave oficial. Tente novamente em um navegador atualizado ou mais tarde.';
let checkNumber = 0;

async function renderCertificate() {
  const check = ++checkNumber;
  details.hidden = true;
  for (const field of ['recipient', 'course', 'issuedAt', 'id']) $('certificado-' + field).textContent = '';
  const hash = location.hash.slice(1);
  if (!hash) {
    status.textContent = 'Abra o link completo de verificação enviado pela equipe da BravaCode Academy.';
    return;
  }
  const token = hash.startsWith('certificado=') ? hash.slice('certificado='.length) : '';
  if (!readCertificateToken(token)) {
    status.textContent = 'Link inválido ou incompleto. Solicite o link original à pessoa que compartilhou o certificado.';
    return;
  }
  status.textContent = 'Verificando assinatura…';
  try {
    const response = await fetch('/api/certificado-chave', { cache: 'no-store', credentials: 'same-origin' });
    if (!response.ok) throw new Error('Chave indisponível');
    const { publicKey } = await response.json();
    const result = await verifyCertificate(token, publicKey);
    if (check !== checkNumber) return;
    if (result.status !== 'valid') {
      status.textContent = result.status === 'invalid'
        ? 'Assinatura não confirmada. O link pode ter sido alterado ou não ter sido emitido pela BravaCode Academy.'
        : unavailable;
      return;
    }
    const record = result.record;
    const [year, month, day] = record.issuedAt.split('-');
    $('certificado-recipient').textContent = record.recipient;
    $('certificado-course').textContent = record.course;
    $('certificado-issuedAt').textContent = `${day}/${month}/${year}`;
    $('certificado-id').textContent = record.id;
    status.textContent = 'Assinatura válida. Certificado emitido pela BravaCode Academy.';
    details.hidden = false;
  } catch {
    if (check === checkNumber) status.textContent = unavailable;
  }
}

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  $('main').focus();
});
window.addEventListener('hashchange', renderCertificate);
renderCertificate();
