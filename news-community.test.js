import assert from 'node:assert/strict';
import test from 'node:test';
import { newsAccountReturnPath, withNewsCommunityExport } from './account.js';
import { commentErrorMessage, communityMarkup, articleShareUrl, articleSocialLinks, normalizeCommunityComments, normalizeCommunityStatus, shareCommunityPage } from './news-community.js';

const story = { id: '0123456789abcdef', title: 'Manchete da BravaCode' };
const other = { id: 'abcdef0123456789', title: 'Outra manchete' };
const storyUrl = articleShareUrl(story.id);

test('a barra da comunidade expõe três controles de teclado e não insere uma contagem falsa', () => {
  const html = communityMarkup(story.id, 1);
  for (const label of ['Curtir', 'Comentar', 'Compartilhar']) assert.match(html, new RegExp('<span>' + label + '</span>'));
  assert.match(html, /aria-pressed="false"/);
  assert.match(html, /aria-expanded="false" aria-controls="brava-comment-panel-1-0123456789abcdef"/);
  assert.match(html, /data-community="brava-community-count"[^>]+hidden><\/span>/);
  assert.match(html, /data-community="brava-comment-panel"[^>]+hidden>/);
  assert.match(html, /maxlength="500"/);
});

test('IDs e relações acessíveis não colidem entre matérias ou representações da mesma matéria', () => {
  const variants = [communityMarkup(story.id, 1), communityMarkup(story.id, 2, 2), communityMarkup(other.id, 3)];
  assert.match(variants[1], /<h2[^>]+>Comentários/);
  const ids = variants.flatMap(html => [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]));
  assert.equal(ids.length, new Set(ids).size);
  for (const html of variants) {
    for (const [, target] of html.matchAll(/ (?:for|aria-controls|aria-labelledby|aria-describedby)="([^"]+)"/g)) {
      assert.ok(html.includes('id="' + target + '"'));
    }
  }
  assert.throws(() => articleShareUrl('incorrect'), /inválido/);
  assert.throws(() => communityMarkup(story.id, 'bad'), /inválida/);
  assert.notEqual(articleShareUrl(story.id), articleShareUrl(other.id));
});

test('o login lembra a matéria pedida sem permitir redirecionar para fora do Radar', () => {
  const html = communityMarkup(story.id, 1);
  assert.match(html, /href="\/\?conta=1&amp;noticia=0123456789abcdef#inicio"/);
  assert.equal(newsAccountReturnPath('?conta=1&noticia=' + story.id), '/noticias.html#noticia-' + story.id);
  for (const query of ['?noticia=' + story.id, '?conta=1&noticia=//externo.test', '?conta=1&noticia=%22']) {
    assert.equal(newsAccountReturnPath(query), '');
  }
});

test('valida estado de curtida e só lê os campos públicos de comentários', () => {
  assert.deepEqual(normalizeCommunityStatus({ like_count: 0, liked: false }), { count: 0, liked: false });
  for (const state of [null, { like_count: -1, liked: false }, { like_count: '1', liked: false }, { like_count: 1, liked: 'false' }]) {
    assert.throws(() => normalizeCommunityStatus(state), /inválida/);
  }
  const body = '<svg onload=alert(1)>';
  const createdAt = '2026-12-03T10:00:00Z';
  assert.deepEqual(normalizeCommunityComments([
    { body, created_at: createdAt, email: 'não deve ser lido', user_id: 'privado' },
    { body: 4, created_at: createdAt },
    { body: 'passagem sem data', created_at: 'data inválida' },
  ]), [{ body, createdAt }]);
  assert.throws(() => normalizeCommunityComments(null), /inválida/);
});

test('compartilha URL canônica, sem parâmetros privados, e respeita o cancelamento', async () => {
  const received = [];
  assert.equal(await shareCommunityPage({
    share: async payload => received.push(payload),
    clipboard: { writeText: () => assert.fail('não copiar após sucesso do compartilhamento') },
  }, story), 'shared');
  assert.deepEqual(received, [{ title: story.title, url: 'https://bravacode-academy.vercel.app/noticias.html#noticia-0123456789abcdef' }]);
  assert.equal(await shareCommunityPage({
    share: async () => { throw Object.assign(new Error(), { name: 'AbortError' }); },
    clipboard: { writeText: () => assert.fail('não copiar após cancelamento') },
  }, story), 'cancelled');
});

test('compartilhamento usa transferência para clipboard e depois cópia manual', async () => {
  const copied = [];
  assert.equal(await shareCommunityPage({
    share: async () => { throw new Error('Share not allowed'); },
    clipboard: { writeText: async value => copied.push(value) },
  }, story), 'copied');
  assert.deepEqual(copied, [storyUrl]);
  assert.equal(await shareCommunityPage({
    clipboard: { writeText: async () => { throw new Error('Clipboard denied'); } },
  }, story), 'manual');
  assert.equal(await shareCommunityPage({}, story), 'manual');
});

test('exportação da conta preserva dados existentes e só tolera ausência da função nova', () => {
  const old = { profile: { name: 'teste' }, student_progress: null, exported_at: '2026-12-03' };
  const own = { likes: [story.id], comments: [] };
  assert.deepEqual(withNewsCommunityExport(old, { data: own, error: null }), { ...old, news_engagement: own });
  assert.equal(withNewsCommunityExport(old, { error: { code: 'PGRST202', message: 'Could not find the function public.brava_news_export_own() in the schema cache' } }), old);
  assert.equal(withNewsCommunityExport(old, { error: { code: '42883', message: 'function public.brava_news_export_own() does not exist' } }), old);
  const error = { code: '42883', message: 'missing moderation helper' };
  assert.throws(() => withNewsCommunityExport(old, { error }), candidate => candidate === error);
});


test('orienta sobre moderação e limites sem revelar erros internos', () => {
  assert.match(commentErrorMessage(Error('BRAVA_NEWS_COMMENT_RATE_LIMIT')), /um comentário por minuto/);
  assert.match(commentErrorMessage(Error('BRAVA_NEWS_VERIFIED_LOGIN_REQUIRED')), /confirme seu e-mail/);
  assert.match(commentErrorMessage(Error('BRAVA_NEWS_INVALID_COMMENT')), /500 caracteres/);
  assert.doesNotMatch(commentErrorMessage(Error('private field not found')), /private field/);
});

test('atalhos sociais preservam a notícia e codificam título e parâmetros', () => {
  const title = 'Ação & café? #IA "hoje"';
  const links = articleSocialLinks({ ...story, title });
  const whatsapp = new URL(links.whatsapp);
  assert.equal(whatsapp.origin, 'https://wa.me');
  assert.equal(whatsapp.pathname, '/');
  assert.equal(whatsapp.searchParams.get('text'), title + '\n' + storyUrl);
  const facebook = new URL(links.facebook);
  assert.equal(facebook.hostname, 'www.facebook.com');
  const landing = new URL(facebook.searchParams.get('u'));
  assert.equal(landing.pathname, '/noticias.html');
  assert.equal(landing.searchParams.get('noticia'), story.id);
  const x = new URL(links.x);
  assert.equal(x.pathname, '/intent/tweet');
  assert.equal(x.searchParams.get('text'), title);
  assert.equal(x.searchParams.get('url'), storyUrl);
  const linkedin = new URL(links.linkedin);
  assert.equal(linkedin.origin, 'https://www.linkedin.com');
  assert.equal(linkedin.pathname, '/sharing/share-offsite/');
  assert.equal(linkedin.searchParams.get('url'), landing.href);
  assert.notDeepEqual(links, articleSocialLinks(other));
});
