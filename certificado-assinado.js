const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const alphabet = /^[A-Za-z0-9_-]+$/;
const signedContext = 'bravacode-certificado-v1.';
const fields = ['v', 'id', 'recipient', 'course', 'issuedAt'];
export const maxCertificateTokenLength = 1800;

export function toBase64Url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(value) {
  if (typeof value !== 'string' || !alphabet.test(value)) throw new TypeError('Base64url inválido');
  const bytes = Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), character => character.charCodeAt(0));
  if (toBase64Url(bytes) !== value) throw new TypeError('Base64url inválido');
  return bytes;
}

export function publicCertificateKey(env) {
  const publicKey = env.BRAVA_CERTIFICATE_PUBLIC_KEY?.trim();
  if (!publicKey || publicKey.length !== 43) return null;
  try {
    return fromBase64Url(publicKey).length === 32 ? publicKey : null;
  } catch {
    return null;
  }
}

function shortLabel(value, length) {
  return typeof value === 'string' && value.length > 0 && value.length <= length &&
    value.trim() === value && !/[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(value);
}

export function isCertificateRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record) ||
      Object.keys(record).length !== fields.length || fields.some(field => !Object.hasOwn(record, field)) ||
      record.v !== 1 || typeof record.id !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(record.id) ||
      !shortLabel(record.recipient, 100) || !shortLabel(record.course, 140) ||
      typeof record.issuedAt !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(record.issuedAt)) return false;
  const date = new Date(record.issuedAt);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === record.issuedAt;
}

export function prepareCertificate(record) {
  if (!isCertificateRecord(record)) throw new TypeError('Dados do certificado inválidos');
  const payload = toBase64Url(encoder.encode(JSON.stringify(record)));
  return { payload, message: encoder.encode(signedContext + payload) };
}

export function readCertificateToken(token) {
  if (typeof token !== 'string' || token.length > maxCertificateTokenLength ||
      !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{86}$/.test(token)) return null;
  try {
    const [payload, encodedSignature] = token.split('.');
    const signature = fromBase64Url(encodedSignature);
    const record = JSON.parse(decoder.decode(fromBase64Url(payload)));
    if (signature.length !== 64 || !isCertificateRecord(record)) return null;
    return { record, signature, message: encoder.encode(signedContext + payload) };
  } catch {
    return null;
  }
}

export async function verifyCertificate(token, publicKey, crypto = globalThis.crypto) {
  const parsed = readCertificateToken(token);
  if (!parsed) return { status: 'invalid' };
  if (!crypto?.subtle || !publicCertificateKey({ BRAVA_CERTIFICATE_PUBLIC_KEY: publicKey })) {
    return { status: 'unavailable' };
  }
  try {
    const key = await crypto.subtle.importKey('raw', fromBase64Url(publicKey.trim()), 'Ed25519', false, ['verify']);
    const valid = await crypto.subtle.verify('Ed25519', key, parsed.signature, parsed.message);
    return valid ? { status: 'valid', record: parsed.record } : { status: 'invalid' };
  } catch {
    return { status: 'unavailable' };
  }
}
