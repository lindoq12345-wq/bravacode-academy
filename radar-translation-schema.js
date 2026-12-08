const languageCodes = new Set(['en', 'zh-CN', 'ru']);
export function normalizeRadarTranslations(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const result = {};
  const good = (text, limit) => typeof text === 'string' && text.trim().length > 0 && text.trim().length <= limit;
  for (const [locale, fields] of Object.entries(raw)) {
    if (!languageCodes.has(locale) || !fields || typeof fields !== 'object' ||
      !good(fields.title, 210) || !good(fields.summary, 1900) || !good(fields.importance, 1400)) continue;
    result[locale] = {
      title: fields.title.trim(),
      dek: good(fields.dek, 400) ? fields.dek.trim() : '',
      summary: fields.summary.trim(),
      importance: fields.importance.trim(),
    };
  }
  return Object.keys(result).length ? result : null;
}
