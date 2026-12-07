import { runNewsCommunityRpc } from './account.js?v=noticias-sociais1';

import { articleShareUrl, shortSummary } from './news-links.js';
export { articleShareUrl } from './news-links.js';

function shareUrl(article) {
  const canonical = articleShareUrl(article.id);
  return ['en', 'zh-CN', 'ru'].includes(article.lang) ? canonical + '?idioma=' + article.lang : canonical;
}

export function articleSocialLinks(article) {
  const url = shareUrl(article);
  const summary = shortSummary(article, 245 - article.title.length);
  const text = summary ? article.title + '\n' + summary : article.title;
  return {
    whatsapp: 'https://wa.me/?' + new URLSearchParams({ text: text + '\n' + url }),
    facebook: 'https://www.facebook.com/sharer/sharer.php?' + new URLSearchParams({ u: url }),
    x: 'https://twitter.com/intent/tweet?' + new URLSearchParams({ text, url }),
    linkedin: 'https://www.linkedin.com/sharing/share-offsite/?' + new URLSearchParams({ url }),
  };
}
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeZone: 'America/Sao_Paulo' });
const paths = {
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  comment: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5A8.48 8.48 0 0 1 21 11v.5z"/>',
  share: '<path d="M22 2 7 17m15-15-7 20-4-9-9-4 20-7Z"/>',
};
const icon = name => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + paths[name] + '</svg>';

const socialNetworks = [
  ['facebook', 'Facebook', 'f'], ['x', 'X', '𝕏'],
  ['whatsapp', 'WhatsApp', '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 17.5 4 21l3.8-1A8.7 8.7 0 1 0 5 17.5Z"/><path d="M9 8c-2 2 3 7 5 7l1.7-1.5-2.5-1.4-1 1a6 6 0 0 1-2.4-2.4l1-1L9.8 7Z"/></svg>'],
  ['linkedin', 'LinkedIn', 'in'],
];

function sharingMarkup(id, url, header = false) {
  const links = socialNetworks.map(([key, name, mark]) =>
    `<a data-social="${key}" target="_blank" rel="noopener noreferrer"${header ? ` aria-label="${name}" title="${name}"><span aria-hidden="true">${mark}</span>` : '>' + name}</a>`).join('');
  return `<div id="${id('brava-social-panel')}" data-community="brava-social-panel" class="brava-social-panel" role="group" aria-label="Opções para compartilhar"${header ? '' : ' hidden'}>
    <div class="brava-community-bar">${links}
      <button data-community="brava-share-apps" type="button" hidden>Mais apps</button>
      <button data-community="brava-share-copy" type="button">Copiar link</button>
    </div>
    ${header ? '' : '<p>Para enviar pelo Instagram, use “Mais apps” se o Instagram aparecer, ou copie o link e cole em uma mensagem.</p>'}
  </div>
  ${statusMarkup(id)}
  <div id="${id('brava-community-link-wrap')}" data-community="brava-community-link-wrap" class="brava-community-link" hidden>
    <label for="${id('brava-community-link')}">Link desta notícia</label>
    <input id="${id('brava-community-link')}" data-community="brava-community-link" type="url" value="${url}" readonly>
  </div>
  `;
}

export function bindArticleShare(root, article, t) {
  const url = shareUrl(article);
  const id = name => name + '-cabecalho-' + article.id;
  root.innerHTML = sharingMarkup(id, url, true);
  if (t) {
    root.querySelector('[data-community="brava-social-panel"]').setAttribute('aria-label', t('shareOptions'));
    root.querySelector('[data-community="brava-share-apps"]').textContent = t('shareApps');
    root.querySelector('[data-community="brava-share-copy"]').textContent = t('shareCopy');
    root.querySelector('[data-community="brava-community-link-wrap"] label').textContent = t('shareLink');
  }
  bindSharing(root, article, t);
}

function statusMarkup(id) {
  return `<p id="${id('brava-community-status')}" data-community="brava-community-status" class="brava-community-status" role="status" aria-atomic="true"></p>`;
}

export function communityMarkup(articleId, instance, heading = 4) {
  const url = articleShareUrl(articleId);
  if (!/^\d+$/.test(instance)) throw new TypeError('Instância inválida.');
  const id = name => name + '-' + instance + '-' + articleId;
  const headingTag = heading === 2 ? 'h2' : 'h4';
  const loginPath = '/?conta=1&amp;noticia=' + articleId + '#inicio';
  return `<div class="brava-community-bar" role="group" aria-label="Interagir com esta notícia">
    <button id="${id('brava-community-like')}" data-community="brava-community-like" type="button" aria-pressed="false">${icon('heart')}<span>Curtir</span></button>
    <button id="${id('brava-community-comments')}" data-community="brava-community-comments" type="button" aria-expanded="false" aria-controls="${id('brava-comment-panel')}">${icon('comment')}<span>Comentar</span></button>
    ${heading === 2 ? '' : `<button id="${id('brava-community-share')}" data-community="brava-community-share" type="button" aria-expanded="false" aria-controls="${id('brava-social-panel')}">${icon('share')}<span>Compartilhar</span></button>`}
    <span id="${id('brava-community-count')}" data-community="brava-community-count" class="brava-community-count" hidden></span>
  </div>
  ${heading === 2 ? statusMarkup(id) : sharingMarkup(id, url)}
  <p id="${id('brava-community-login')}" data-community="brava-community-login" hidden><a href="${loginPath}">Entre na conta para curtir</a></p>
  <section id="${id('brava-comment-panel')}" data-community="brava-comment-panel" class="brava-community-panel" aria-labelledby="${id('brava-comment-title')}" hidden>
    <${headingTag} id="${id('brava-comment-title')}" data-community="brava-comment-title">Comentários da comunidade</${headingTag}>
    <p id="${id('brava-comment-guidance')}" data-community="brava-comment-guidance">Os comentários aprovados ficam visíveis para todos, sem nome ou e-mail da sua conta. Evite incluir dados pessoais no texto.</p>
    <p id="${id('brava-comment-loading')}" data-community="brava-comment-loading" class="brava-community-status" role="status" aria-atomic="true"></p>
    <ul id="${id('brava-comment-list')}" data-community="brava-comment-list" class="brava-comment-list" hidden></ul>
    <p id="${id('brava-comment-guest')}" data-community="brava-comment-guest">Entre e confirme seu e-mail para comentar. <a href="${loginPath}">Abrir minha conta</a></p>
    <form id="${id('brava-comment-form')}" data-community="brava-comment-form" hidden>
      <label for="${id('brava-comment-body')}">Seu comentário</label>
      <textarea id="${id('brava-comment-body')}" data-community="brava-comment-body" name="comment" maxlength="500" rows="3" aria-describedby="${id('brava-comment-guidance')}" required></textarea>
      <button id="${id('brava-comment-submit')}" data-community="brava-comment-submit" type="submit">Enviar para moderação</button>
    </form>
    <p id="${id('brava-comment-status')}" data-community="brava-comment-status" class="brava-community-status" role="status" aria-atomic="true"></p>
  </section>`;
}

export function normalizeCommunityStatus(value) {
  if (!Number.isSafeInteger(value?.like_count) || value.like_count < 0 || typeof value.liked !== 'boolean') {
    throw new TypeError('Resposta de curtidas inválida.');
  }
  return { count: value.like_count, liked: value.liked };
}

export function normalizeCommunityComments(value) {
  if (!Array.isArray(value)) throw new TypeError('Resposta de comentários inválida.');
  return value.slice(0, 20).filter(item => typeof item?.body === 'string'
    && item.body.trim() && item.body.length <= 1000 && typeof item.created_at === 'string'
    && Number.isFinite(Date.parse(item.created_at)))
    .map(item => ({ body: item.body, createdAt: item.created_at }));
}

export function commentErrorMessage(error) {
  switch (error?.message) {
    case 'BRAVA_NEWS_COMMENT_RATE_LIMIT':
      return 'Envie no máximo um comentário por minuto e aguarde a aprovação dos comentários pendentes.';
    case 'BRAVA_NEWS_INVALID_COMMENT':
      return 'Escreva um comentário de até 500 caracteres.';
    case 'BRAVA_NEWS_VERIFIED_LOGIN_REQUIRED':
      return 'Entre e confirme seu e-mail para comentar.';
    default:
      return 'Não foi possível enviar o comentário. Tente novamente.';
  }
}

export async function shareCommunityPage(browser, article) {
  const url = shareUrl(article);
  const text = shortSummary(article);
  const shareData = { title: article.title, ...(text ? { text } : {}), url };
  if (typeof browser?.share === 'function') {
    try {
      await browser.share(shareData);
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    if (typeof browser?.clipboard?.writeText === 'function') {
      await browser.clipboard.writeText(url);
      return 'copied';
    }
  } catch { /* Keep an explicitly selectable text field. */ }
  return 'manual';
}

function bindSharing(root, article, t) {
  const field = id => root.querySelector('[data-community="' + id + '"]');
  const share = field('brava-community-share');
  const status = field('brava-community-status'), linkWrap = field('brava-community-link-wrap');
  const socialPanel = field('brava-social-panel'), shareApps = field('brava-share-apps');
  field('brava-community-link').value = shareUrl(article);
  for (const [network, url] of Object.entries(articleSocialLinks(article))) {
    socialPanel.querySelector('[data-social="' + network + '"]').href = url;
  }
  shareApps.hidden = typeof navigator.share !== 'function';
  share?.addEventListener('click', () => {
    socialPanel.hidden = !socialPanel.hidden;
    share.setAttribute('aria-expanded', String(!socialPanel.hidden));
    linkWrap.hidden = true;
    status.textContent = '';
  });
  async function shareWith(browser) {
    linkWrap.hidden = true;
    const result = await shareCommunityPage(browser, article);
    if (!root.isConnected || result === 'cancelled') return;
    if (result === 'shared') status.textContent = t ? t('shareDone') : 'Compartilhamento concluído.';
    else if (result === 'copied') status.textContent = t ? t('shareCopied') : 'Link copiado.';
    else {
      linkWrap.hidden = false;
      const input = field('brava-community-link');
      input.focus();
      input.select();
      status.textContent = t ? t('shareManual') : 'Copie o link selecionado para compartilhar.';
    }
  }
  shareApps.addEventListener('click', () => void shareWith(navigator));
  field('brava-share-copy').addEventListener('click', () => void shareWith({ clipboard: navigator.clipboard }));
}

let nextInstance = 0;
export function bindNewsCommunity(root, article, heading) {
  if (!root) return null;
  root.dataset.newsCommunity = article.id;
  root.innerHTML = communityMarkup(article.id, String(++nextInstance), heading);
  const rpc = (name, args = {}) => runNewsCommunityRpc(name, { p_article_id: article.id, ...args });
  const field = id => root.querySelector('[data-community="' + id + '"]');
  const like = field('brava-community-like'), comments = field('brava-community-comments');
  const count = field('brava-community-count'), status = field('brava-community-status');
  if (heading !== 2) bindSharing(root, article);
  const panel = field('brava-comment-panel'), loading = field('brava-comment-loading');
  const list = field('brava-comment-list'), guest = field('brava-comment-guest');
  const form = field('brava-comment-form'), body = field('brava-comment-body');
  const submit = field('brava-comment-submit'), commentStatus = field('brava-comment-status');
  let access = { ready: false, canWrite: false }, generation = 0, liked = false;
  let statusReady = false, loadingStatus = false, writingLike = false, writingComment = false, commentRequest = 0;
  const likeGuest = field('brava-community-login');
  let visible = false, seen = false;
  const active = version => root.isConnected && generation === version;
  const available = () => access.ready && access.available;
  function paintControls() {
    like.setAttribute('aria-disabled', String(loadingStatus || writingLike));
    like.setAttribute('aria-pressed', String(liked));
    form.hidden = !available() || !access.canWrite;
    guest.hidden = !available() || access.canWrite;
    submit.disabled = writingComment;
  }
  function displayStatus(value) {
    const normalized = normalizeCommunityStatus(value);
    liked = normalized.liked;
    count.textContent = normalized.count === 1 ? '1 curtida' : `${normalized.count} curtidas`;
    count.hidden = false;
  }
  async function loadComments() {
    const version = generation, request = ++commentRequest;
    list.hidden = true;
    list.replaceChildren();
    if (!available()) {
      loading.textContent = access.ready ? 'Comentários indisponíveis neste momento.' : 'Carregando comentários…';
      return;
    }
    loading.textContent = 'Carregando comentários…';
    try {
      const rows = normalizeCommunityComments(await rpc('brava_news_comments'));
      if (!active(version) || request !== commentRequest || panel.hidden) return;
      for (const row of rows) {
        const li = document.createElement('li');
        const p = document.createElement('p');
        const date = document.createElement('time');
        p.textContent = row.body;
        date.dateTime = new Date(row.createdAt).toISOString();
        date.textContent = dateFormat.format(new Date(row.createdAt));
        li.append(p, date);
        list.append(li);
      }
      list.hidden = rows.length === 0;
      loading.textContent = rows.length ? '' : 'Ainda não há comentários publicados.';
    } catch {
      if (active(version) && request === commentRequest && !panel.hidden) loading.textContent = 'Não foi possível carregar os comentários. Feche e abra os comentários para tentar novamente.';
    }
  }
  async function refresh(nextAccess) {
    if (nextAccess !== access) {
      access = nextAccess;
      body.value = '';
      commentStatus.textContent = '';
      writingComment = false;
      writingLike = false;
      likeGuest.hidden = true;
    }
    const version = ++generation;
    statusReady = false;
    loadingStatus = available() && visible;
    if (status.textContent === 'Curtidas indisponíveis neste momento.') status.textContent = '';
    count.hidden = true;
    liked = false;
    paintControls();
    if (!panel.hidden) void loadComments();
    if (!available() || !visible) return;
    try {
      const value = await rpc('brava_news_status');
      if (!active(version)) return;
      displayStatus(value);
      statusReady = true;
      if (status.textContent === 'Carregando curtidas…') status.textContent = '';
    } catch {
      if (active(version)) count.hidden = true;
    } finally {
      if (active(version)) {
        loadingStatus = false;
        paintControls();
      }
    }
  }

  like.addEventListener('click', async () => {
    if (loadingStatus || writingLike) return;
    if (!available()) {
      status.textContent = access.ready ? 'Curtidas indisponíveis neste momento.' : 'Carregando curtidas…';
      return;
    }
    if (!access.canWrite) { status.textContent = 'Entre e confirme seu e-mail para curtir.'; likeGuest.hidden = false; return; }
    if (!statusReady) {
      visible = true;
      await refresh(access);
      if (!statusReady || !access.canWrite) { status.textContent = 'Curtidas indisponíveis neste momento.'; return; }
    }
    const version = generation;
    writingLike = true;
    paintControls();
    try {
      const value = await rpc('brava_news_set_like', { p_liked: !liked });
      if (!active(version)) return;
      displayStatus(value);
      status.textContent = liked ? 'Você curtiu esta notícia.' : 'Curtida removida.';
    } catch (error) {
      if (active(version)) {
        switch (error?.message) {
          case 'BRAVA_NEWS_VERIFIED_LOGIN_REQUIRED':
            status.textContent = 'Entre e confirme seu e-mail para curtir.';
            likeGuest.hidden = false;
            break;
          case 'BRAVA_NEWS_LIKE_LIMIT':
            status.textContent = 'Você chegou ao limite de notícias curtidas. Remova uma curtida para continuar.';
            break;
          default: status.textContent = 'Não foi possível alterar a curtida. Tente novamente.';
        }
      }
    } finally {
      if (active(version)) { writingLike = false; paintControls(); }
    }
  });
  comments.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    comments.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) void loadComments();
    else commentRequest++;
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!available() || !access.canWrite || writingComment) return;
    const value = body.value.trim();
    if (!value || value.length > 500) {
      commentStatus.textContent = 'Escreva um comentário de até 500 caracteres.';
      body.focus();
      return;
    }
    const version = generation;
    writingComment = true;
    paintControls();
    commentStatus.textContent = 'Enviando comentário…';
    try {
      await rpc('brava_news_add_comment', { p_body: value });
      if (!active(version)) return;
      body.value = '';
      commentStatus.textContent = 'Comentário enviado para moderação. Ele fica público somente após aprovação.';
    } catch (error) {
      if (active(version)) commentStatus.textContent = commentErrorMessage(error);
    } finally {
      if (active(version)) { writingComment = false; paintControls(); }
    }
  });
  paintControls();
  return {
    setAccount(nextAccess) { if (nextAccess !== access) void refresh(nextAccess); },
    show() {
      visible = true;
      if (!seen || (!statusReady && !loadingStatus)) {
        seen = true;
        if (!writingLike && !writingComment) void refresh(access);
      }
    },
    hide() { visible = false; },
  };
}
