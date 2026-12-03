import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchNews } from './noticias-feed.js';

const now = Date.parse('2026-12-03T15:00:00Z');
const story = {
  id: 'atualizacao-tech',
  title: 'Uma manchete da redação',
  summary: 'O texto original explica o acontecimento.',
  importance: 'Este contexto ajuda o leitor a avaliar o impacto.',
  category: 'tech',
  region: 'mundo',
  publishedAt: '2026-12-03T12:00:00Z',
  sources: [{ name: 'Primeira fonte', url: 'https://example.com/release', publishedAt: '2026-12-03' }],
};

test('publica a edição local sem RSS e conserva a data real da edição', () => {
  const data = fetchNews({ now, items: [story, story] });
  assert.equal(data.items.length, 1);
  assert.equal(data.checkedAt, '2026-12-03T12:00:00.000Z');
  assert.equal(data.items[0].summary, story.summary);
  assert.equal(data.items[0].region, 'mundo');
  assert.equal(data.items[0].sources[0].name, 'Primeira fonte');
  assert.match(data.items[0].id, /^[0-9a-f]{16}$/);
  assert.equal(fetchNews({ now, items: [] }).checkedAt, null);
});

test('exclui notícia futura, campos incompletos, editorias desconhecidas e links inseguros', () => {
  const items = [
    { ...story, title: '' },
    { ...story, publishedAt: '2026-12-03T15:01:00Z' },
    { ...story, category: 'opinioes' },
    { ...story, region: 'especulacao' },
    { ...story, sources: [] },
    { ...story, sources: [{ ...story.sources[0], url: 'http://example.com/fato' }] },
    { ...story, sources: [{ ...story.sources[0], url: 'https://example.com/' }] },
    { ...story, sources: [{ ...story.sources[0], publishedAt: '2026-12-99' }] },
  ];
  assert.equal(fetchNews({ now, items }).items.length, 0);
});

test('última hora exige duas fontes recentes de domínios distintos e deixa de aparecer após seis horas', () => {
  const urgent = { ...story, breaking: true };
  const corroborated = { ...urgent, sources: [...story.sources, { name: 'Outra fonte', url: 'https://example.net/nota', publishedAt: '2026-12-03' }] };
  assert.equal(fetchNews({ now, items: [urgent] }).items[0].breaking, false);
  assert.equal(fetchNews({ now, items: [{ ...urgent, sources: [...story.sources, { name: 'Mesma organização', url: 'https://news.example.com/release', publishedAt: '2026-12-03' }] }] }).items[0].breaking, false);
  assert.equal(fetchNews({ now, items: [corroborated] }).items[0].breaking, true);
  assert.equal(fetchNews({ now: now + 3 * 3600_000, items: [corroborated] }).items[0].breaking, false);
});
