import { localizationRevision } from './radar-acervo-revisao.js';
import { localizeRadarStory } from './radar-traducoes.js';
import reviewed from './radar-acervo-editorial.js';
import { normalizeRadarTranslations } from './radar-translation-schema.js';
import reviewedRevisions from './radar-acervo-revisoes.js';

export function displayRadarStory(original, locale) {
  const published = normalizeRadarTranslations(original.translations);
  if (published && Object.hasOwn(published, locale)) return { ...original, ...published[locale], lang: locale };
  const editorial = localizeRadarStory(original, locale);
  if (editorial.lang === locale) return editorial;
  const curated = Object.hasOwn(reviewed, original.id) ? reviewed[original.id] : null;
  if (curated && Object.hasOwn(curated, locale) && reviewedRevisions[original.id] === localizationRevision(original)) {
    const [title, dek, summary, importance] = curated[locale];
    return { ...original, lang: locale, title, dek, summary, importance };
  }
  return editorial;
}
