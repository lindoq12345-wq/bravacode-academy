import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankCover } from '../portal-front.js';

const item = (id, publishedAt, extra = {}) => ({ id, publishedAt, lang: 'pt-BR', ...extra });
const ranked = (items, now) => rankCover(items, Date.parse(now)).map(entry => entry.id);

test('capa prefere a edição nova das 7h de Brasília ao destaque de ontem', () => {
  assert.deepEqual(ranked([
    item('xiaomi', '2026-12-08T20:00:00Z', { featured: true }),
    item('antes', '2026-12-09T09:59:59Z'),
    item('edicao', '2026-12-09T10:00:00Z'),
  ], '2026-12-09T10:15:00Z'), ['edicao', 'xiaomi', 'antes']);
});

test('preserva a edição anterior sem promover notícia de outra faixa automaticamente', () => {
  assert.deepEqual(ranked([
    item('destaque', '2026-12-08T20:00:00Z', { featured: true }),
    item('antes', '2026-12-09T09:59:59Z'),
  ], '2026-12-09T10:15:00Z'), ['destaque', 'antes']);
});

test('última hora válida segue prioritária, mas caduca em seis horas', () => {
  const choices = [
    item('edicao', '2026-12-09T10:00:00Z'),
    item('urgente', '2026-12-09T09:55:00Z', { breaking: true }),
  ];
  assert.deepEqual(ranked(choices, '2026-12-09T10:05:00Z'), ['urgente', 'edicao']);
  assert.deepEqual(ranked(choices, '2026-12-09T15:55:00Z'), ['edicao', 'urgente']);
});
