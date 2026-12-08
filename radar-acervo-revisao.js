// Fingerprint of the public original text, used only to discard stale translations.
export function localizationRevision(article) {
  const input = JSON.stringify([article.title, article.dek ?? '', article.summary, article.importance]);
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash = Math.imul(hash ^ input.charCodeAt(index), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
