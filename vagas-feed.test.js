import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOARDS, classifyLocation, fetchVagas } from './vagas-feed.js';

test('classifica apenas locais explícitos e mantém duas regiões quando ambas aparecem', () => {
  assert.deepEqual(classifyLocation('Remote, United States; São Paulo, Brazil'), ['br-latam', 'usa']);
  assert.deepEqual(classifyLocation('Remote - LATAM'), ['br-latam']);
  assert.deepEqual(classifyLocation('Remote (USA)'), ['usa']);
  assert.deepEqual(classifyLocation('Remote, US'), ['usa']);
  assert.deepEqual(classifyLocation('Remote - U.S.'), ['usa']);
  assert.deepEqual(classifyLocation('Remote - Americas'), ['unknown']);
  assert.deepEqual(classifyLocation('Sydney, Australia'), ['unknown']);
});

test('consulta fontes fixas, retorna resultados parciais e descarta anúncios fora do escopo', async () => {
  const host = 'https://job-boards.greenhouse.io/gitlab/jobs/';
  const job = { title: 'Software Engineer', location: { name: 'Remote, United States' }, updated_at: '2026-10-02T20:00:00Z', absolute_url: host + '44?tracking=1', content: '<script>never return this</script>' };
  const seen = [];
  const result = await fetchVagas({ fetchImpl: async (url, options) => {
    seen.push(url);
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal instanceof AbortSignal);
    if (url.includes('/alpaca/')) return { ok: true, redirected: true, json: async () => ({ jobs: [] }) };
    if (url.includes('/caylent/')) return { ok: true, url, json: async () => ({ jobs: null }) };
    if (url.includes('/nortal/')) throw new Error('offline');
    return { ok: true, url, json: async () => ({ jobs: [job, job,
      { ...job, title: 'Marketing Coordinator', absolute_url: host + '45' },
      { ...job, absolute_url: 'https://other.example/gitlab/jobs/91' },
      { ...job, absolute_url: 'https://job-boards.greenhouse.io/alpaca/jobs/91' },
    ] }) };
  } });
  assert.deepEqual(seen, BOARDS.map(b => 'https://boards-api.greenhouse.io/v1/boards/' + b.id + '/jobs'));
  assert.equal(result.jobs.length, 1);
  assert.equal(result.jobs[0].url, host + '44');
  assert.equal(Object.hasOwn(result.jobs[0], 'content'), false);
  assert.deepEqual(result.sources.map(source => source.ok), [true, false, false, false]);
  assert.ok(Number.isFinite(Date.parse(result.checkedAt)));
});

test('falha total nunca retorna vagas fictícias', async () => {
  const result = await fetchVagas({ fetchImpl: async () => { throw new Error('offline'); } });
  assert.deepEqual(result.jobs, []);
  assert.equal(result.sources.every(source => !source.ok), true);
});
