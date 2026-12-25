import {
  initializeAccount, createStudentAccount, signInAccount, signInWithProvider,
  enabledOAuthProviders, sendVerificationEmail, sendPasswordReset, updatePassword,
  signOutAccount, exportOwnData, deleteOwnAccount, newsAccountReturnPath,
} from './account.js?v=noticias-sociais1';

const returnKey = 'radar-em-foco:retorno-noticia';
const safeReturn = value => /^\/noticias\.html#noticia-[a-f0-9]{16}$/.test(value || '') ? value : '';

// Reconhece somente o retorno do Auth; as outras âncoras mantêm o roteamento da vitrine.
export function isNewsAuthCallback(url) {
  const hash = new URLSearchParams(url.hash.slice(1));
  return url.searchParams.has('code') || hash.has('access_token') ||
    hash.has('error_description') || hash.get('type') === 'recovery';
}

export function mountNewsAccount(root, view = window) {
  const url = new URL(view.location.href);
  const explicitReturn = newsAccountReturnPath(url.search);
  let savedReturn = '';
  try {
    if (isNewsAuthCallback(url)) savedReturn = safeReturn(view.sessionStorage.getItem(returnKey));
    view.sessionStorage.removeItem(returnKey);
  } catch { /* O acesso à conta não depende do armazenamento auxiliar. */ }
  const returnPath = explicitReturn || savedReturn;
  let user = null, mode = 'signin', configured = false, initialized = false;
  let recovering = new URLSearchParams(url.hash.slice(1)).get('type') === 'recovery';
  let pendingEmail = '', failure = false;

  root.innerHTML = `<section class="news-account-card" aria-labelledby="news-account-title">
    <h1 id="news-account-title">Conta do Radar</h1>
    <p>Entre para curtir e comentar notícias. Esta conta não libera cursos ou laboratórios de assinantes.</p>
    <div id="news-account-body" aria-live="polite"><p>Verificando a conexão da conta…</p></div>
    <p id="account-feedback" role="status" aria-live="polite"></p>
    <p><a id="news-account-return" href="./noticias.html">Voltar às notícias</a> · <a href="./">Início do Radar</a></p>
  </section>`;
  const body = root.querySelector('#news-account-body');
  const feedback = root.querySelector('#account-feedback');
  const returnLink = root.querySelector('#news-account-return');
  if (returnPath) {
    returnLink.href = returnPath;
    returnLink.textContent = 'Voltar para a notícia';
  }

  function status(text, error = false) {
    if (!root.isConnected) return;
    feedback.textContent = text;
    feedback.classList.toggle('is-error', error);
    feedback.setAttribute('role', error ? 'alert' : 'status');
  }
  function rememberReturn() {
    if (returnPath) {
      try { view.sessionStorage.setItem(returnKey, returnPath); } catch { /* opcional */ }
    }
  }
  function render() {
    if (!root.isConnected || !initialized) return;
    if (!configured || failure) {
      body.innerHTML = '<p>A conta está indisponível agora. Você pode continuar lendo notícias gratuitamente e tentar novamente mais tarde.</p>';
      return;
    }
    if (recovering && user) {
      body.innerHTML = '<form id="news-account-recovery" class="account-form"><label for="account-new-password">Nova senha do Radar em Foco (mínimo 12 caracteres)</label><input id="account-new-password" name="password" type="password" autocomplete="new-password" minlength="12" required><button type="submit">Salvar nova senha</button></form>';
      return;
    }
    if (pendingEmail || (user && !user.emailVerified)) {
      body.innerHTML = '<h2>Confirme seu e-mail</h2><p>Abra a mensagem de confirmação antes de curtir ou comentar.</p><div class="account-actions"><button type="button" data-action="signin">Já confirmei, quero entrar</button><button type="button" data-action="resend">Reenviar confirmação</button></div>';
      return;
    }
    if (user?.emailVerified) {
      body.innerHTML = '<h2>Conta conectada</h2><p>Você pode voltar à notícia e participar da comunidade.</p><div class="account-actions"><button type="button" data-action="signout">Sair</button><button type="button" data-action="reset">Trocar senha por e-mail</button><button type="button" data-action="export">Baixar meus dados</button><button type="button" data-action="delete">Excluir minha conta</button></div>';
      return;
    }
    const signup = mode === 'signup';
    const providers = enabledOAuthProviders().filter(name => name === 'google' || name === 'github');
    body.innerHTML = `<h2>${signup ? 'Criar conta' : 'Entrar na conta'}</h2>
      <p>Use uma senha exclusiva do Radar. Nunca informe a senha da sua caixa de e-mail.</p>
      <div class="account-mode-switch" role="group" aria-label="Acesso à conta">
      <button type="button" data-action="signin" aria-pressed="${!signup}">Entrar</button>
      <button type="button" data-action="signup" aria-pressed="${signup}">Criar conta</button></div>
      ${providers.map(name => `<button type="button" data-action="oauth-${name}">Continuar com ${name === 'google' ? 'Google' : 'GitHub'}</button>`).join('')}
      <form id="news-account-form" class="account-form">
        <label for="account-email">E-mail</label><input id="account-email" name="email" type="email" autocomplete="email" required>
        ${signup ? '<label for="account-display-name">Nome</label><input id="account-display-name" name="displayName" maxlength="120" autocomplete="name" required>' : ''}
        <label for="account-password">Senha${signup ? ' (mínimo 12 caracteres)' : ''}</label>
        <input id="account-password" name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" ${signup ? 'minlength="12"' : ''} required>
        <button type="submit">${signup ? 'Criar conta' : 'Entrar'}</button>
      </form><button type="button" class="text-button" data-action="reset">Esqueci minha senha</button>`;
  }
  function onAuth(nextUser, event) {
    user = nextUser;
    if (event === 'PASSWORD_RECOVERY') recovering = true;
    if (event === 'SIGNED_OUT') recovering = false;
    if (user?.emailVerified) pendingEmail = '';
    render();
  }
  root.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]');
    if (!button || !root.contains(button) || button.disabled) return;
    const action = button.dataset.action;
    if (action === 'signin' || action === 'signup') {
      const email = pendingEmail;
      pendingEmail = ''; mode = action; render(); status('');
      const field = body.querySelector('#account-email');
      if (field && email) field.value = email;
      return;
    }
    button.disabled = true;
    try {
      if (action === 'reset' || action === 'resend') {
        const email = body.querySelector('#account-email')?.value || pendingEmail || user?.email;
        if (!email) { status('Informe seu e-mail primeiro.', true); return; }
        rememberReturn();
        if (action === 'reset') await sendPasswordReset(email);
        else await sendVerificationEmail(email);
        status(action === 'reset' ? 'Se houver uma conta, enviaremos um link para trocar a senha.' : 'Enviamos outra confirmação para seu e-mail.');
      } else if (action === 'signout') {
        await signOutAccount(); onAuth(null, 'SIGNED_OUT'); status('Sessão encerrada.');
      } else if (action.startsWith('oauth-')) {
        rememberReturn(); await signInWithProvider(action.slice(6));
      } else if (action === 'export') {
        const data = await exportOwnData();
        const objectUrl = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:'application/json'}));
        const link = document.createElement('a'); link.href = objectUrl; link.download = 'radar-dados-pessoais.json';
        link.click(); setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        status('Seus dados foram exportados.');
      } else if (action === 'delete' && view.confirm('Excluir sua conta e os dados associados? Não é possível desfazer.')) {
        await deleteOwnAccount(); onAuth(null, 'SIGNED_OUT'); status('Conta excluída.');
      }
    } catch { status('Não foi possível concluir esta operação. Tente novamente.', true); }
    finally { button.disabled = false; }
  });
  root.addEventListener('submit', async event => {
    const form = event.target;
    if (form.id !== 'news-account-form' && form.id !== 'news-account-recovery') return;
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled || !form.reportValidity()) return;
    button.disabled = true;
    try {
      const password = form.elements.password.value;
      if (form.id === 'news-account-recovery') {
        await updatePassword(password); recovering = false; render(); status('Senha atualizada.');
      } else if (mode === 'signup') {
        rememberReturn();
        const email = form.elements.email.value.trim();
        await createStudentAccount(email, password, form.elements.displayName.value);
        pendingEmail = email; render(); status('Confira o e-mail de confirmação.');
      } else {
        onAuth(await signInAccount(form.elements.email.value, password), 'SIGNED_IN');
        if (user?.emailVerified) status('Conta conectada.');
      }
    } catch (error) {
      if (error?.code === 'email_not_confirmed' && form.elements.email) {
        pendingEmail = form.elements.email.value; render(); status('Confirme seu e-mail para entrar.');
      } else status('Não foi possível concluir o acesso. Confira os dados e tente novamente.', true);
    } finally {
      if (form.elements.password) form.elements.password.value = '';
      button.disabled = false;
    }
  });
  void initializeAccount(onAuth).then(state => {
    configured = state.configured; failure = Boolean(state.error); initialized = true;
    user = state.user;
    if (recovering && !user) { recovering = false; status('O link de recuperação expirou. Solicite outro.', true); }
    render();
  }).catch(() => { initialized = true; failure = true; render(); });
}
