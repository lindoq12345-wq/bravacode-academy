import { initializeAccount, createStudentAccount, signInAccount, sendVerificationEmail, refreshAccountUser, sendPasswordReset, signOutAccount, loadStudentProgress, saveStudentProgress } from './account.js?v=0.4.0-hands-on2';
import { lessons } from './data.js?v=0.4.0-r6';
import { courseLessons } from './courses.js?v=0.4.0-hands-on2';
import { validProgress } from './logic.js?v=0.4.0-r6';
import { mergeStudentProgress } from './sync-utils.js?v=0.4.0-hands-on2';

const profile = document.querySelector('#profile-popover');
const lessonIds = [...lessons, ...courseLessons].map((lesson) => lesson.id);
const storageKey = (id, field) => 'bravacode.python.' + id + '.' + field;
const practiceStorageKey = (id) => 'bravacode.course.' + id + '.practice';
const courseLessonIds = new Set(courseLessons.map((lesson) => lesson.id));
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
let configured = false;
let user = null;
let initializationError = '';
let message = '';
let mode = 'signin';
let timer = null;
let syncPromise = null;
let syncAgain = false;

function stored(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function localSnapshot() {
  const drafts = {};
  for (const id of lessonIds) {
    const code = stored(storageKey(id, 'code'), undefined);
    const inputs = stored(storageKey(id, 'inputs'), undefined);
    const practice = courseLessonIds.has(id) ? stored(practiceStorageKey(id), undefined) : undefined;
    if (typeof code === 'string' || typeof inputs === 'string' || (practice && typeof practice === 'object' && !Array.isArray(practice))) {
      drafts[id] = {
        ...(typeof code === 'string' ? {code} : {}),
        ...(typeof inputs === 'string' ? {inputs} : {}),
        ...(practice && typeof practice === 'object' && !Array.isArray(practice) ? {practice} : {}),
        updated_at: practice?.updated_at || stored(storageKey(id, 'updatedAt'), '1970-01-01T00:00:00.000Z'),
      };
    }
  }
  return {
    completed_lessons: validProgress(stored('bravacode.progress', []), lessonIds),
    lesson_drafts: drafts,
  };
}
function storeSnapshot(snapshot) {
  const completed = validProgress(snapshot.completed_lessons, lessonIds);
  try { localStorage.setItem('bravacode.progress', JSON.stringify(completed)); } catch {}
  for (const [id, draft] of Object.entries(snapshot.lesson_drafts || {})) {
    if (!lessonIds.includes(id)) continue;
    try {
      if (typeof draft.code === 'string') localStorage.setItem(storageKey(id, 'code'), JSON.stringify(draft.code));
      if (typeof draft.inputs === 'string') localStorage.setItem(storageKey(id, 'inputs'), JSON.stringify(draft.inputs));
      if (courseLessonIds.has(id) && draft.practice && typeof draft.practice === 'object' && !Array.isArray(draft.practice)) localStorage.setItem(practiceStorageKey(id), JSON.stringify(draft.practice));
      if (draft.updated_at) localStorage.setItem(storageKey(id, 'updatedAt'), JSON.stringify(draft.updated_at));
    } catch {}
  }
  return {completed_lessons: completed, lesson_drafts: snapshot.lesson_drafts || {}};
}
function showMessage(text, isError = false) {
  message = text;
  const status = document.querySelector('#account-feedback');
  if (status) {
    status.textContent = text;
    status.classList.toggle('is-error', isError);
    status.setAttribute('role', isError ? 'alert' : 'status');
  }
}
function markup() {
  if (!configured) {
    return '<strong>Progresso neste navegador</strong>' +
      '<p>O login Firebase por e-mail e senha aguarda a configuração do projeto. Depois de ativado, a conta poderá sincronizar o curso e os rascunhos entre dispositivos.</p>' +
      '<p>Crie uma senha exclusiva da BravaCode; nunca use nem informe a senha da sua caixa de e-mail. Até conectar o serviço, limpar os dados deste navegador pode apagar seu progresso.</p>' +
      '<a href="README.md#ativar-conta-firebase">Ver como ativar a sincronização</a>';
  }
  if (initializationError) {
    return '<strong>Conta indisponível</strong><p class="account-error">' + escapeHtml(initializationError) +
      '</p><p>Verifique a conexão e a configuração pública do Firebase e recarregue esta página.</p>';
  }
  if (user && !user.emailVerified) {
    return '<strong>Confirme seu e-mail</strong><p>Enviamos uma confirmação para ' + escapeHtml(user.email || 'seu endereço') +
      '. A sincronização começa após confirmar o endereço.</p><p>Use uma senha exclusiva da BravaCode; não reutilize a senha da sua caixa de e-mail.</p>' +
      '<p id="account-feedback" role="status" aria-live="polite">' + escapeHtml(message) + '</p>' +
      '<div class="account-actions"><button id="account-refresh-verification" type="button" class="secondary">Já confirmei meu e-mail</button>' +
      '<button id="account-resend-verification" type="button" class="secondary">Reenviar confirmação</button>' +
      '<button id="account-signout" type="button" class="quiet-button">Sair</button></div>';
  }
  if (user) {
    return '<strong>' + escapeHtml(user.email || 'Conta BravaCode') + '</strong>' +
      '<p>Seu progresso e rascunhos sincronizam nesta conta quando há conexão. Use uma senha exclusiva da BravaCode.</p>' +
      '<p id="account-feedback" role="status" aria-live="polite">' + escapeHtml(message || 'Conta conectada.') + '</p>' +
      '<div class="account-actions"><button id="account-sync-now" type="button" class="secondary">Sincronizar agora</button>' +
      '<button id="account-signout" type="button" class="quiet-button">Sair</button></div>' +
      '<button id="account-forgot-password" type="button" class="text-button">Enviar link para trocar senha</button>';
  }
  const signup = mode === 'signup';
  return '<strong>' + (signup ? 'Criar conta BravaCode' : 'Entrar na BravaCode') + '</strong>' +
    '<p>Use seu e-mail e uma senha exclusiva da BravaCode. A senha da sua caixa de e-mail não é solicitada. Com o site hospedado e a sincronização ativa, você poderá continuar em outros dispositivos.</p>' +
    '<div class="account-mode-switch" role="group" aria-label="Acesso à conta">' +
    '<button id="account-mode-signin" type="button" class="quiet-button" aria-pressed="' + (!signup) + '">Entrar</button>' +
    '<button id="account-mode-signup" type="button" class="quiet-button" aria-pressed="' + signup + '">Criar conta</button></div>' +
    '<form id="account-form" class="account-form"><label for="account-email">E-mail</label>' +
    '<input id="account-email" name="email" type="email" autocomplete="email" required>' +
    '<label for="account-password">Senha ' + (signup ? '(mínimo 12 caracteres)' : '') + '</label>' +
    '<input id="account-password" name="password" type="password" autocomplete="' + (signup ? 'new-password' : 'current-password') + '"' +
    (signup ? ' minlength="12"' : '') + ' required>' +
    '<button class="button" type="submit">' + (signup ? 'Criar conta' : 'Entrar') + '</button></form>' +
    '<button id="account-forgot-password" type="button" class="text-button">Esqueci minha senha</button>' +
    '<p id="account-feedback" role="status" aria-live="polite">' + escapeHtml(message) + '</p>';
}
function render() {
  if (!profile) return;
  const label = document.querySelector('#profile-label');
  const dot = document.querySelector('#profile-dot');
  const summary = document.querySelector('#profile-menu summary');
  if (label) label.textContent = user ? 'Conta' : 'Perfil';
  if (dot) dot.textContent = user ? ((user.email || 'B').charAt(0).toLocaleUpperCase('pt-BR')) : 'B';
  if (summary) summary.setAttribute('aria-label', user ? 'Conta conectada: ' + user.email : 'Conta e sincronização');
  profile.innerHTML = markup();
}
function scheduleSync(delay = 900) {
  if (!user?.emailVerified) return;
  clearTimeout(timer);
  timer = setTimeout(() => { void synchronize(); }, delay);
}
async function synchronize() {
  if (!user?.emailVerified) return;
  if (syncPromise) { syncAgain = true; return syncPromise; }
  const userId = user.uid;
  syncPromise = (async () => {
    showMessage('Sincronizando progresso e rascunhos…');
    render();
    try {
      const before = localSnapshot();
      const remote = await loadStudentProgress(userId);
      const latest = localSnapshot();
      const local = mergeStudentProgress(before, latest, lessonIds);
      const merged = mergeStudentProgress(local, remote || {}, lessonIds);
      const savedLocal = storeSnapshot(merged);
      window.dispatchEvent(new CustomEvent('bravacode:progress-restored', {detail: savedLocal}));
      await saveStudentProgress(userId, savedLocal);
      showMessage('Progresso e rascunhos sincronizados com sua conta.');
    } catch (error) {
      console.warn('Falha ao sincronizar progresso BravaCode:', error);
      showMessage('Não foi possível sincronizar agora. Seu progresso continua salvo neste navegador; confira Firestore Rules e tente novamente.', true);
    } finally {
      syncPromise = null;
      render();
      if (syncAgain) { syncAgain = false; scheduleSync(150); }
    }
  })();
  return syncPromise;
}
async function onAuthChange(nextUser) {
  const previousId = user?.uid || null;
  const wasVerified = Boolean(user?.emailVerified);
  user = nextUser;
  initializationError = '';
  if (user) {
    message = user.emailVerified ? 'Conta conectada. Preparando sincronização.' : 'Confirme o e-mail para ativar a sincronização.';
    render();
    if (user.emailVerified && (user.uid !== previousId || !wasVerified)) await synchronize();
  } else {
    message = 'Sessão encerrada. O progresso continua salvo neste navegador.';
    render();
  }
}
async function start() {
  const state = await initializeAccount(onAuthChange);
  configured = state.configured;
  user = state.user;
  initializationError = state.error || '';
  if (initializationError) message = 'O acesso está indisponível. O progresso continua local neste navegador.';
  render();
  if (user?.emailVerified) await synchronize();
}
profile.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.id === 'account-mode-signin' || button.id === 'account-mode-signup') {
    mode = button.id === 'account-mode-signup' ? 'signup' : 'signin';
    message = '';
    render();
    return;
  }
  if (button.id === 'account-forgot-password') {
    const email = document.querySelector('#account-email')?.value || user?.email || '';
    if (!email) { showMessage('Informe seu e-mail primeiro.', true); return; }
    button.disabled = true;
    try {
      await sendPasswordReset(email);
      showMessage('Se esse endereço tiver uma conta, enviaremos instruções para redefinir a senha.');
    } catch (error) {
      showMessage(error.message || 'Não foi possível enviar as instruções.', true);
    } finally { button.disabled = false; }
  }
  if (button.id === 'account-resend-verification') {
    button.disabled = true;
    try { await sendVerificationEmail(); showMessage('Enviamos outra confirmação para seu e-mail.'); }
    catch (error) { showMessage(error.message || 'Não foi possível reenviar a confirmação.', true); }
    finally { button.disabled = false; }
  }
  if (button.id === 'account-refresh-verification') {
    button.disabled = true;
    try {
      const refreshedUser = await refreshAccountUser();
      await onAuthChange(refreshedUser);
      if (!refreshedUser?.emailVerified) showMessage('O e-mail ainda não aparece como confirmado. Abra a mensagem e tente novamente.', true);
    } catch (error) { showMessage(error.message || 'Não foi possível atualizar a confirmação.', true); }
    finally { button.disabled = false; }
  }
  if (button.id === 'account-sync-now') await synchronize();
  if (button.id === 'account-signout') {
    button.disabled = true;
    try { await signOutAccount(); }
    catch (error) { showMessage(error.message || 'Não foi possível encerrar a sessão.', true); }
    finally { button.disabled = false; }
  }
});
profile.addEventListener('submit', async (event) => {
  const form = event.target;
  if (form.id !== 'account-form') return;
  event.preventDefault();
  const email = form.elements.email.value;
  const password = form.elements.password.value;
  const submit = form.querySelector('[type=submit]');
  if (mode === 'signup' && password.length < 12) { showMessage('Escolha uma senha exclusiva com pelo menos 12 caracteres.', true); return; }
  submit.disabled = true;
  try {
    if (mode === 'signup') {
      const result = await createStudentAccount(email, password);
      message = result.verificationSent
        ? 'Conta criada. Confirme seu endereço de e-mail para sincronizar o progresso.'
        : 'Conta criada, mas não foi possível enviar a confirmação. Tente reenviá-la.';
      if (result.verificationError) console.warn('Firebase verification email:', result.verificationError);
    } else {
      await signInAccount(email, password);
      message = 'Acesso confirmado.';
    }
    render();
  } catch (error) { showMessage(error.message || 'Não foi possível concluir o acesso.', true); }
  finally { submit.disabled = false; }
});
window.addEventListener('bravacode:local-progress-changed', (event) => {
  if (user?.emailVerified) scheduleSync(event.detail?.urgent ? 0 : 900);
});
window.addEventListener('online', () => scheduleSync(0));
window.addEventListener('storage', (event) => {
  if (event.key === 'bravacode.progress' || event.key?.startsWith('bravacode.python.') || event.key?.startsWith('bravacode.course.')) scheduleSync(500);
});
render();
void start();


