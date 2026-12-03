export const VAGAS_CACHE_CONTROL = 'public, max-age=60';
export const BOARDS = Object.freeze([
  { id: 'gitlab', company: 'GitLab' },
  { id: 'alpaca', company: 'Alpaca' },
  { id: 'caylent', company: 'Caylent' },
  { id: 'nortal', company: 'Nortal' },
].map(Object.freeze));

const BR_LATAM = /\b(?:brazil|brasil|latam|latin america|américa latina)\b/iu;
const USA = /\b(?:united states(?: of america)?|usa)\b|(?:^|[\s,(;/–-])(?:u\.s\.(?:a\.)?|us)(?=$|[\s),;/–-])/i;
const TECH = /\b(?:engineer(?:ing)?|developer|programmer|devops|sre|cloud|cyber(?:security)?|software|full[ -]?stack|front[ -]?end|back[ -]?end|data (?:analyst|scientist|engineer)|machine learning|quality assurance|qa|systems architect|solutions architect|platform|site reliability|technical support|security analyst|open source|technical writer)\b/i;
const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';

export function classifyLocation(location) {
  const regions = [];
  if (BR_LATAM.test(location)) regions.push('br-latam');
  if (USA.test(location)) regions.push('usa');
  return regions.length ? regions : ['unknown'];
}

function officialJobUrl(value, board) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !['job-boards.greenhouse.io', 'boards.greenhouse.io'].includes(url.hostname) ||
      !new RegExp('^/' + board.id + '/jobs/\\d+/?$').test(url.pathname)) return null;
    return url.origin + url.pathname;
  } catch { return null; }
}

function normalizeJob(raw, board) {
  if (!raw || typeof raw !== 'object') return null;
  const title = text(raw.title, 160);
  const url = officialJobUrl(raw.absolute_url, board);
  if (!title || !TECH.test(title) || !url) return null;
  const location = text(raw.location?.name, 160) || 'Localização não informada';
  const stamp = Date.parse(raw.updated_at);
  return {
    title, company: board.company, source: board.id, url, location,
    regions: classifyLocation(location),
    updatedAt: Number.isFinite(stamp) ? new Date(stamp).toISOString() : null,
  };
}

async function getBoard(board, fetchImpl, timeoutMs) {
  const source = { id: board.id, company: board.company, url: 'https://job-boards.greenhouse.io/' + board.id };
  try {
    const res = await fetchImpl('https://boards-api.greenhouse.io/v1/boards/' + board.id + '/jobs', {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok || res.redirected || (res.url && res.url !== 'https://boards-api.greenhouse.io/v1/boards/' + board.id + '/jobs')) throw new Error('source unavailable');
    const data = await res.json();
    if (!Array.isArray(data.jobs)) throw new Error('invalid feed');
    const jobs = data.jobs.slice(0, 1000).map(raw => normalizeJob(raw, board)).filter(Boolean);
    return { source: { ...source, ok: true }, jobs };
  } catch {
    return { source: { ...source, ok: false }, jobs: [] };
  }
}

export async function fetchVagas({ fetchImpl = fetch, timeoutMs = 10000 } = {}) {
  const results = await Promise.all(BOARDS.map(board => getBoard(board, fetchImpl, timeoutMs)));
  const unique = new Map();
  for (const job of results.flatMap(result => result.jobs)) if (!unique.has(job.url)) unique.set(job.url, job);
  const jobs = [...unique.values()].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '') || a.title.localeCompare(b.title));
  return { jobs, sources: results.map(result => result.source), checkedAt: new Date().toISOString() };
}
