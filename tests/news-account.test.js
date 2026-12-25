import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isNewsAuthCallback } from '../news-account.js';

const root = 'https://example.org/';
const url = part => new URL(part, root);
test('retornos de autenticação não confundem curso, filosofia e notícia com login', () => {
  for (const hash of ['#inicio', '#filosofia', '#python-01', '#modulo-1', '#noticia-0123456789abcdef']) {
    assert.equal(isNewsAuthCallback(url(hash)), false, hash);
  }
  for (const redirect of ['?code=ficticio', '#access_token=ficticio', '#type=recovery', '#error_description=ficticio']) {
    assert.equal(isNewsAuthCallback(url(redirect)), true, redirect);
  }
});
test('conta exclusiva do Radar é publicada sem dependências de aulas ou sincronização do curso', () => {
  const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
  const account = read('news-account.js');
  assert.match(account, /noticias-sociais1/);
  assert.match(account, /Esta conta não libera cursos ou laboratórios de assinantes/);
  assert.doesNotMatch(account, /account-manager|courses\.js|data\.js|python-lab\.js|loadStudentProgress|saveStudentProgress/);
  assert.match(read('build.mjs'), /"news-account\.js"/);
  assert.match(read('service-worker.js'), /"\.\/news-account\.js\?v=contanoticias1"/);
});
