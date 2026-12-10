import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { normalizePixPayload, pixPngDataUrl } from './apoio-pix.js';

let previousQr, previousKey, previousPayload;
function payloadFromQr(src, key) {
  if (src === previousQr && key === previousKey) return previousPayload;
  let payload = null;
  try {
    const image = PNG.sync.read(Buffer.from(src.slice(src.indexOf(',') + 1), 'base64'));
    const qr = jsQR(new Uint8ClampedArray(image.data), image.width, image.height);
    payload = normalizePixPayload(qr?.data, key);
  } catch { /* Preserve manual-key access if this image is not a matching payment QR. */ }
  previousQr = src;
  previousKey = key;
  previousPayload = payload;
  return payload;
}

// Estes valores são destinados à exibição pública. Nunca configure credenciais bancárias aqui.
export function publicPixConfig(env) {
  const key = (env.BRAVACODE_PIX_PUBLIC_KEY || '').trim();
  const recipient = (env.BRAVACODE_PIX_PUBLIC_RECIPIENT || '').trim();
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(key)) return null;
  if (!recipient || recipient.length > 120 || /[\u0000-\u001f\u007f]/u.test(recipient)) return null;
  const qrImageSrc = pixPngDataUrl(env.BRAVACODE_PIX_PUBLIC_QR_PNG_BASE64);
  const pixPayload = qrImageSrc && payloadFromQr(qrImageSrc, key);
  return pixPayload ? { key, recipient, qrImage: true, qrImageSrc, pixPayload } : { key, recipient, qrImage: false };
}
