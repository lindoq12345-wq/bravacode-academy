export const academy = 'https://bravacode-academy.vercel.app';

const providers = [
  ['fcm.googleapis.com', /^\/(?:fcm\/send|wp)\/[\w:.-]+$/],
  ['updates.push.services.mozilla.com', /^\/wpush\/v[12]\/[\w.-]+$/],
  ['web.push.apple.com', /^\/[\w.-]+$/],
  ['notify.windows.com', /^\/$/],
];
export function validateSubscription(value) {
  if (typeof value?.endpoint !== 'string' || value.endpoint.length > 1800
    || !/^[A-Za-z0-9_-]{87}$/.test(value.keys?.p256dh ?? '') || !value.keys.p256dh.startsWith('B')
    || !/^[A-Za-z0-9_-]{22}$/.test(value.keys?.auth ?? '')) return null;
  let url;
  try { url = new URL(value.endpoint); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return null;
  if (!providers.some(([host, path]) => (url.hostname === host ||
      ((host === 'notify.windows.com' || host === 'web.push.apple.com') && url.hostname.endsWith('.'+host)))
      && path.test(url.pathname) && (host === 'notify.windows.com' ? /^\?token=[A-Za-z0-9%+=_/-]+$/.test(url.search) : !url.search))) return null;
  return { endpoint: url.href, keys: { p256dh: value.keys.p256dh, auth: value.keys.auth } };
}

export function newArticles(data, now = Date.now()) {
  const distinct = new Map();
  for (const item of Array.isArray(data?.items) ? data.items.slice(0,100) : []) {
    const date = Date.parse(item?.publishedAt);
    if (!/^[a-f0-9]{16}$/.test(item?.id ?? '') || typeof item.title !== 'string' || !item.title.trim()
      || !Number.isFinite(date) || date > now || date < now - 24*3600_000) continue;
    distinct.set(item.id, { id: item.id, title: item.title.trim().slice(0,180), date });
  }
  return [...distinct.values()].sort((a,b) => b.date-a.date || b.id.localeCompare(a.id));
}

export function pushPayload(articles, before) {
  const matched = articles.filter(item => item.date > Date.parse(before));
  if (!matched.length) return null;
  return { id: matched[0].id, title: matched[0].title, count: matched.length };
}
