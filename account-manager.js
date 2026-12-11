import { initializeAccount, createStudentAccount, signInWithProvider, enabledOAuthProviders, exportOwnData, deleteOwnAccount, signInAccount, sendVerificationEmail, sendPasswordReset, updatePassword, signOutAccount, loadStudentProgress, saveStudentProgress, newsAccountReturnPath } from './account.js?v=noticias-sociais1';
import { lessons } from './data.js?v=0.4.0-pratica4';
import { courseLessons } from './courses.js?v=0.4.0-unidades1';
import { validProgress } from './logic.js?v=0.4.0-r6';
import { mergeStudentProgress } from './sync-utils.js?v=0.4.0-hands-on2';

const profile = document.querySelector('#profile-popover');
const newsReturn = newsAccountReturnPath(location.search);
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
let pendingEmail = '';
let recovering = new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery';
const ownerKey = 'bravacode.progress-owner';
const guest = 'guest';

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
function sameValue(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && sameValue(a[key], b[key]));
}

function activateWorkspace(nextOwner, {discardPrevious = false} = {}) {
  const previous = stored(ownerKey, null);
  if (previous === nextOwner) return;
  if (previous === null) {
    localStorage.setItem(ownerKey, JSON.stringify(nextOwner));
    return;
  }
  const workspaceKey = id => 'bravacode.workspace.' + id;
  if (discardPrevious) localStorage.removeItem(workspaceKey(previous));
  else localStorage.setItem(workspaceKey(previous), JSON.stringify(localSnapshot()));
  const restored = stored(workspaceKey(nextOwner), {completed_lessons: [], lesson_drafts: {}});
  for (const id of lessonIds) {
    for (const field of ['code', 'inputs', 'updatedAt']) localStorage.removeItem(storageKey(id, field));
    if (courseLessonIds.has(id)) localStorage.removeItem(practiceStorageKey(id));
  }
  localStorage.setItem(ownerKey, JSON.stringify(nextOwner));
  const snapshot = storeSnapshot(restored);
  localStorage.removeItem(workspaceKey(nextOwner));
  window.dispatchEvent(new CustomEvent('bravacode:progress-restored', {detail: {...snapshot, workspaceChanged: true}}));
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
      '<p>O login Supabase por e-mail e senha aguarda a configuração do projeto. Depois de ativado, a conta poderá sincronizar o curso e os rascunhos entre dispositivos.</p>' +
      '<p>Crie uma senha exclusiva do Lindoq no Radar; nunca use nem informe a senha da sua caixa de e-mail. Até conectar o serviço, limpar os dados deste navegador pode apagar seu progresso.</p>' +
      '<a href="README.md#ativar-conta-supabase">Ver como ativar a sincronização</a>';
  }
  if (initializationError) {
    return '<strong>Conta indisponível</strong><p class="account-error">' + escapeHtml(initializationError) +
      '</p><p>Verifique a conexão e a configuração pública do Supabase e recarregue esta página.</p>';
  }
  if (recovering && user) {
    return '<strong>Defina sua nova senha</strong><form id="account-reset-form" class="account-form">' +
      '<label for="account-new-password">Nova senha do Lindoq no Radar</label>' +
      '<input id="account-new-password" name="password" type="password" minlength="12" autocomplete="new-password" required>' +
      '<button type="submit">Salvar nova senha</button></form>' +
      '<p id="account-feedback" role="status" aria-live="polite">' + escapeHtml(message) + '</p>';
  }
  if (pendingEmail || (user && !user.emailVerified)) {
    return '<strong>Confirme seu e-mail</strong><p>Enviamos uma confirmação para ' + escapeHtml(pendingEmail || user?.email || 'seu endereço') +
      '. A sincronização começa após confirmar o endereço.</p><p>Use uma senha exclusiva do Lindoq no Radar; não reutilize a senha da sua caixa de e-mail.</p>' +
      '<p id="account-feedback" role="status" aria-live="polite">' + escapeHtml(message) + '</p>' +
      '<div class="account-actions"><button id="account-confirmed" type="button" class="secondary">Já confirmei, quero entrar</button>' +
      '<button id="account-resend-verification" type="button" class="secondary">Reenviar confirmação</button>' +
      '<button id="account-mode-signin" type="button" class="quiet-button">Voltar</button></div>';
  }
  if (user) {
    return '<strong>' + escapeHtml(user.email || 'Conta Lindoq no Radar') + '</strong>' +
      (newsReturn ? '<p><a href="' + newsReturn + '">Voltar para a notícia</a></p>' : '') +
      '<p>Seu progresso e rascunhos sincronizam nesta conta quando há conexão. Use uma senha exclusiva do Lindoq no Radar.</p>' +
      '<p id="account-feedback" role="status" aria-live="polite">' + escapeHtml(message || 'Conta conectada.') + '</p>' +
      '<div class="account-actions"><button id="account-sync-now" type="button" class="secondary">Sincronizar agora</button>' +
      '<button id="account-signout" type="button" class="quiet-button">Sair</button></div>' +
      '<button id="account-forgot-password" type="button" class="text-button">Enviar link para trocar senha</button>' +
      '<div class="account-actions"><button id="account-export" type="button" class="secondary">Baixar meus dados</button>' +
      '<button id="account-delete" type="button" class="quiet-button">Excluir minha conta</button></div>';
  }
  const signup = mode === 'signup';
  const providers = enabledOAuthProviders();
  return '<strong>' + (signup ? 'Criar conta Lindoq no Radar' : 'Entrar no Lindoq no Radar') + '</strong>' +
    '<p>Use seu e-mail e uma senha exclusiva do Lindoq no Radar. A senha da sua caixa de e-mail não é solicitada. Com o site hospedado e a sincronização ativa, você poderá continuar em outros dispositivos.</p>' +
    '<div class="account-mode-switch" role="group" aria-label="Acesso à conta">' +
    '<button id="account-mode-signin" type="button" class="quiet-button" aria-pressed="' + (!signup) + '">Entrar</button>' +
    '<button id="account-mode-signup" type="button" class="quiet-button" aria-pressed="' + signup + '">Criar conta</button></div>' +
    (providers.length ? '<div class="account-actions" aria-label="Outras formas de entrar">' +
      providers.map(provider => '<button id="account-oauth-' + provider + '" type="button" class="secondary">Continuar com ' + (provider === 'google' ? 'Google' : 'GitHub') + '</button>').join('') +
      '</div>' : '') +
    '<form id="account-form" class="account-form"><label for="account-email">E-mail</label>' +
    '<input id="account-email" name="email" type="email" autocomplete="email" required>' +
    (signup ? '<label for="account-display-name">Nome</label><input id="account-display-name" name="displayName" type="text" minlength="1" maxlength="120" autocomplete="name" required>' : '') +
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
  if (label) label.textContent = user ? 'Conta' : 'Perfil';
  if (dot) dot.dataset.letter = user ? ((user.email || 'B').charAt(0).toLocaleUpperCase('pt-BR')) : 'B';
  profile.innerHTML = markup();
}
function scheduleSync(delay = 900) {
  if (!user?.emailVerified || recovering || stored(ownerKey, null) !== user.uid) return;
  clearTimeout(timer);
  timer = setTimeout(() => { void synchronize(); }, delay);
}
async function synchronize() {
  if (!user?.emailVerified || recovering || stored(ownerKey, null) !== user.uid) return;
  if (syncPromise) { syncAgain = true; return syncPromise; }
  const userId = user.uid;
  syncPromise = (async () => {
    showMessage('Sincronizando progresso e rascunhos…');
    render();
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const remote = await loadStudentProgress(userId);
        if (user?.uid !== userId || stored(ownerKey, null) !== userId) return;
        const local = localSnapshot();
        const merged = mergeStudentProgress(local, remote || {}, lessonIds);
        const sameProgress = remote &&
          merged.completed_lessons.length === remote.completed_lessons.length &&
          merged.completed_lessons.every(id => remote.completed_lessons.includes(id));
        const sameDrafts = remote && sameValue(merged.lesson_drafts, remote.lesson_drafts);
        if (!(sameProgress && sameDrafts) && !await saveStudentProgress(userId, merged, remote)) continue;
        if (user?.uid !== userId || stored(ownerKey, null) !== userId) return;
        const current = localSnapshot();
        const next = mergeStudentProgress(current, merged, lessonIds);
        if (!sameValue(current, next)) {
          const savedLocal = storeSnapshot(next);
          window.dispatchEvent(new CustomEvent('bravacode:progress-restored', {detail: savedLocal}));
        }
        showMessage('Progresso e rascunhos sincronizados com sua conta.');
        return;
      }
      throw Error('O progresso mudou em outro dispositivo. Tente sincronizar novamente.');
    } catch (error) {
      console.warn('Falha ao sincronizar progresso Lindoq no Radar:', error);
      showMessage('Não foi possível sincronizar agora. Seu progresso continua salvo neste navegador; tente novamente quando houver conexão.', true);
    } finally {
      syncPromise = null;
      render();
      if (syncAgain) { syncAgain = false; scheduleSync(150); }
    }
  })();
  return syncPromise;
}
async function onAuthChange(nextUser, event) {
  const previousId = user?.uid;
  user = nextUser;
  if (event === 'PASSWORD_RECOVERY') {
    recovering = true;
    document.querySelector('#profile-menu').open = true;
  }
  if (event === 'SIGNED_OUT') recovering = false;
  if (user?.emailVerified && !recovering) {
    pendingEmail = '';
    try { activateWorkspace(user.uid); }
    catch { showMessage('O armazenamento local está indisponível.', true); }
  } else if (!user && !recovering && configured && stored(ownerKey, null)) {
    try { activateWorkspace(guest); }
    catch { showMessage('O armazenamento local está indisponível.', true); }
  }
  if (previousId !== user?.uid) message = user ? 'Conta conectada.' : '';
  render();
  if (user?.emailVerified && !recovering && user.uid !== previousId) await synchronize();
}

async function start() {
  const state = await initializeAccount(onAuthChange);
  configured = state.configured;
  initializationError = state.error || '';
  if (initializationError || !configured) { render(); return; }
  if (recovering && !state.user) {
    recovering = false;
    message = 'O link de recuperação expirou. Solicite outro no Perfil.';
  }
  if (recovering) document.querySelector('#profile-menu').open = true;
  await onAuthChange(state.user);
}
profile.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (['account-mode-signin', 'account-mode-signup', 'account-confirmed'].includes(button.id)) {
    const email = pendingEmail;
    pendingEmail = '';
    mode = button.id === 'account-mode-signup' ? 'signup' : 'signin';
    message = '';
    render();
    if (email) document.querySelector('#account-email').value = email;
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
    try { await sendVerificationEmail(pendingEmail || user?.email || ""); showMessage('Enviamos outra confirmação para seu e-mail.'); }
    catch (error) { showMessage(error.message || 'Não foi possível reenviar a confirmação.', true); }
    finally { button.disabled = false; }
  }
  if (button.id === 'account-sync-now') await synchronize();
  if (button.id === 'account-signout') {
    button.disabled = true;
    try { await signOutAccount(); }
    catch (error) { showMessage(error.message || 'Não foi possível encerrar a sessão.', true); }
    finally { button.disabled = false; }
  }
  if (button.id.startsWith('account-oauth-')) {
    const provider = button.id.slice('account-oauth-'.length);
    button.disabled = true;
    try { await signInWithProvider(provider); }
    catch (error) { showMessage(error.message || 'Não foi possível iniciar o login.', true); }
    finally { button.disabled = false; }
  }
  if (button.id === 'account-export') {
    button.disabled = true;
    try {
      const data = await exportOwnData();
      const file = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'bravacode-dados-pessoais.json';
      link.click();
      const downloadUrl = link.href;
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      showMessage('Seus dados foram exportados.');
    } catch (error) { showMessage(error.message || 'Não foi possível exportar seus dados.', true); }
    finally { button.disabled = false; }
  }
  if (button.id === 'account-delete') {
    if (!window.confirm('Excluir sua conta e os dados associados? Essa ação não pode ser desfeita.')) return;
    button.disabled = true;
    try {
      await deleteOwnAccount();
      user = null;
      try { activateWorkspace(guest, {discardPrevious: true}); }
      catch { showMessage('A conta foi excluída, mas o armazenamento local não pôde ser atualizado.', true); }
      message = 'Sua conta foi excluída.';
      render();
    } catch (error) { showMessage(error.message || 'Não foi possível excluir a conta.', true); }
    finally { button.disabled = false; }
  }
});
profile.addEventListener('submit', async (event) => {
  const form = event.target;
  if (form.id === 'account-reset-form') {
    event.preventDefault();
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      await updatePassword(form.elements.password.value);
      recovering = false;
      await onAuthChange(user);
      showMessage('Senha atualizada. Sua conta está pronta para uso.');
      await synchronize();
    } catch (error) { showMessage(error.message || 'Não foi possível atualizar sua senha.', true); }
    finally { submit.disabled = false; }
    return;
  }
  if (form.id !== 'account-form') return;
  event.preventDefault();
  const email = form.elements.email.value;
  const password = form.elements.password.value;
  const submit = form.querySelector('[type=submit]');
  if (mode === 'signup' && password.length < 12) { showMessage('Escolha uma senha exclusiva com pelo menos 12 caracteres.', true); return; }
  if (mode === 'signup' && !form.elements.displayName.value.trim()) { showMessage('Informe seu nome.', true); return; }
  submit.disabled = true;
  try {
    if (mode === 'signup') {
      await createStudentAccount(email, password, form.elements.displayName.value);
      pendingEmail = email;
      message = 'Confira o e-mail de confirmação para entrar e sincronizar o progresso.';
    } else {
      const signedIn = await signInAccount(email, password);
      await onAuthChange(signedIn);
    }
    render();
  } catch (error) {
    if (error.code === 'email_not_confirmed') {
      pendingEmail = email;
      message = 'Confirme sua caixa de entrada para entrar.';
      render();
    } else showMessage(error.message || 'Não foi possível concluir o acesso.', true);
  }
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
if (new URLSearchParams(location.search).get('conta') === '1') {
  const menu = document.querySelector('#profile-menu');
  if (menu) {
    menu.open = true;
    menu.querySelector('summary')?.focus();
  }
}
void start();


