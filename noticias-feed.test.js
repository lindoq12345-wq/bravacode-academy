import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchNews, fetchArchive, publishedArticle } from './noticias-feed.js';
import { createHash } from 'node:crypto';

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

test('destaque editorial temporário não vira última hora e não apaga links anteriores', () => {
  const afterPublication = Date.parse('2026-12-04T02:30:00Z');
  const data = fetchNews({ now: afterPublication });
  const publicId = (id) => createHash('sha256').update(id).digest('hex').slice(0, 16);
  const featured = data.items[0];
  assert.equal(featured.id, publicId('muse-meta-brasil-chatgpt-dot-plus-2026'));
  assert.equal(featured.region, 'brasil');
  assert.equal(featured.featured, true);
  assert.equal(featured.breaking, false);
  for (const oldId of [
    'transicao-criptografia-pos-quantica-2026',
    'camara-credito-bioeconomia-plp-150',
    'ai2-agente-pesquisa-dr-tulu-2',
    'olaf-cooperacao-alfandegas-dublin',
    'flamengo-ultima-rodada-brasileirao-2026',
    'banco-central-ata-comef-novembro-2026',
  ]) assert.ok(data.items.some(item => item.id === publicId(oldId)), oldId);
  const expired = fetchNews({ now: Date.parse('2026-12-06T03:00:00Z') }).items.find(item => item.id === featured.id);
  assert.equal(expired.featured, false);
  assert.equal(expired.breaking, false);
});

test('só expõe convite do Muse com seis caracteres alfanuméricos e deixa demais notícias intactas', () => {
  assert.equal(fetchNews({ now, items: [{ ...story, museInvite: 'ZX98RT' }] }).items[0].museInvite, 'ZX98RT');
  for (const value of [undefined, 'ABCDEF0', 'ABC<>D', 'abc123', { code: 'ZX98RT' }]) {
    assert.equal('museInvite' in fetchNews({ now, items: [{ ...story, museInvite: value }] }).items[0], false);
  }
});

test('mantém país e região compatíveis sem alterar a divisão Brasil/Mundo', () => {
  const get = (changes) => fetchNews({ now, items: [{ ...story, ...changes }] }).items[0];
  assert.equal(get({ country: 'china', worldRegion: 'leste' }).worldRegion, 'leste');
  assert.equal(get({ country: 'russia', worldRegion: 'caucaso-norte' }).country, 'russia');
  assert.equal(get({ country: 'eua', worldRegion: 'meio-oeste' }).worldRegion, 'meio-oeste');
  assert.equal(get({ country: 'russia', worldRegion: 'meio-oeste' }).worldRegion, undefined);
  assert.equal(get({ country: 'russia', worldRegion: ['urais'] }).worldRegion, undefined);
  assert.equal(get({ country: '__proto__', worldRegion: 'nordeste' }).country, undefined);
  assert.equal(get({ worldRegion: 'leste' }).worldRegion, undefined);
  const brazil = get({ region: 'brasil', brazilRegion: 'nordeste', country: 'eua', worldRegion: 'sul' });
  assert.equal(brazil.brazilRegion, 'nordeste');
  assert.equal(brazil.country, undefined);
});

test('o arquivo percorre mais de 100 registros sem alterar o feed nem as URLs', () => {
  const items = Array.from({ length: 112 }, (_, i) => ({
    ...story, id: `pauta-teste-${i}`,
    publishedAt: new Date(now - i * 60000).toISOString().replace(".000Z", "Z"),
  }));
  const expectedPublic = items.map(item => createHash('sha256').update(item.id).digest('hex').slice(0, 16));
  assert.equal(fetchNews({ items, now }).items.length, 100);
  const archive = [];
  let before = null;
  for (let i = 0; i < 4; i++) {
    const page = fetchArchive({ items, now, before });
    archive.push(...page.items.map(item => item.id));
    before = page.nextBefore;
  }
  assert.equal(before, null);
  assert.deepEqual(archive, expectedPublic);
  assert.equal(fetchArchive({ items, now, before: 'https://x.test' }), null);
  assert.equal(fetchArchive({ items, now, before: '0000000000000000' }), null);
  const realArticle = fetchArchive({ now: Date.parse('2026-12-11T00:00:00Z') }).items.at(0);
  assert.equal(publishedArticle(realArticle.id, Date.parse('2026-12-11T00:00:00Z')).id, realArticle.id);
});

test('entretenimento é uma editoria válida: cinema, filmes e séries vão para ela, não para tech', () => {
  const publicId = (id) => createHash('sha256').update(id).digest('hex').slice(0, 16);
  const depois = Date.parse('2026-12-15T00:00:00Z');
  const novo = fetchNews({ now, items: [{ ...story, id: 'estreia-cinema-teste', category: 'entretenimento' }] }).items[0];
  assert.equal(novo.category, 'entretenimento');
  const ids = [
    'vingadores-doutor-destino-estreia-17-dezembro-2026-12-14',
    'vingadores-doutor-destino-finalizado-estreia-2026-12-14',
    'injustice-3-anunciado-lancamento-abril-2027-2026-12-14',
    'sbt-praca-e-nossa-fim-39-anos-carlos-alberto-2026-12-13',
    'marvel-vingadores-guerras-secretas-17-dezembro-2027-2026-12-13',
    'netflix-sorrentino-everybodys-right-serie-2026',
    'absolute-batman-serie-animada-snyder-2026-12-12',
    'james-gunn-homem-do-amanha-cenas-adicionais-2026-12-12',
    'radar-entretenimento-ms-marvel-vingadores-doutor-destino-2026-12-11',
    'radar-entretenimento-injustice-3-anunciado-game-awards-2026-12-11',
  ];
  for (const id of ids) {
    const item = publishedArticle(publicId(id), depois);
    assert.ok(item, id);
    assert.equal(item.category, 'entretenimento');
  }
  const cinema = /cinema|filme|série|netflix|marvel|vingador|batman|homem do amanhã/i;
  const todos = [];
  let before = null;
  for (let i = 0; i < 8; i++) {
    const page = fetchArchive({ now: depois, before });
    todos.push(...page.items);
    before = page.nextBefore;
    if (!before) break;
  }
  assert.equal(todos.length, 198);
  const foraDoLugar = todos.filter((item) => cinema.test(item.title) && item.category === 'tech');
  assert.deepEqual(foraDoLugar.map((item) => item.title), []);
});
