// O formato de imagem é validado, não o conteúdo ou o titular do QR bancário.
const PNG_DATA_PREFIX = 'data:image/png;base64,';
const MAX_BASE64_LENGTH = 32768;
const PNG_SIGNATURE = '\x89PNG\r\n\x1a\n';
const PNG_SIZE_MIN = 128;
const PNG_SIZE_MAX = 2048;
const checksumTable = Uint32Array.from({ length: 256 }, (_, value) => {
  let checksum = value;
  for (let bit = 0; bit < 8; bit++) checksum = checksum & 1 ? 0xedb88320 ^ (checksum >>> 1) : checksum >>> 1;
  return checksum >>> 0;
});

function pngUint32(bytes, start) {
  return (
    bytes.charCodeAt(start) * 0x1000000 + (bytes.charCodeAt(start + 1) << 16) +
    (bytes.charCodeAt(start + 2) << 8) + bytes.charCodeAt(start + 3)
  );
}

function pngCRC(bytes, start, end) {
  let checksum = 0xffffffff;
  for (let i = start; i < end; i++) checksum = checksumTable[(checksum ^ bytes.charCodeAt(i)) & 0xff] ^ (checksum >>> 8);
  return (checksum ^ 0xffffffff) >>> 0;
}

function validPng(bytes) {
  if (!bytes.startsWith(PNG_SIGNATURE)) return false;
  let offset = PNG_SIGNATURE.length, imageData = false;
  while (offset + 12 <= bytes.length) {
    const length = pngUint32(bytes, offset);
    const type = bytes.slice(offset + 4, offset + 8);
    const end = offset + 8 + length;
    if (end + 4 > bytes.length || !/^[A-Za-z]{4}$/.test(type) || pngCRC(bytes, offset + 4, end) !== pngUint32(bytes, end)) return false;
    if (offset === PNG_SIGNATURE.length) {
      if (type !== 'IHDR' || length !== 13) return false;
      const width = pngUint32(bytes, offset + 8);
      const height = pngUint32(bytes, offset + 12);
      if (width < PNG_SIZE_MIN || height < PNG_SIZE_MIN || width > PNG_SIZE_MAX || height > PNG_SIZE_MAX) return false;
    } else if (type === 'IHDR') return false;
    if (type === 'acTL' || type === 'fcTL' || type === 'fdAT') return false; // Never display an animated QR.
    if (type === 'IDAT' && length) imageData = true;
    if (type === 'IEND') return length === 0 && imageData && end + 4 === bytes.length;
    offset = end + 4;
  }
  return false;
}

export function pixPngDataUrl(base64) {
  if (typeof base64 !== 'string') return null;
  const safe = base64.trim();
  if (!safe || safe.length > MAX_BASE64_LENGTH || safe.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(safe)) return null;
  try {
    const bytes = atob(safe);
    if (btoa(bytes) !== safe || !validPng(bytes)) return null;
    return PNG_DATA_PREFIX + safe;
  } catch {
    return null;
  }
}

export function normalizePixQrSrc(value) {
  if (typeof value !== 'string' || !value.startsWith(PNG_DATA_PREFIX)) return null;
  return pixPngDataUrl(value.slice(PNG_DATA_PREFIX.length));
}

export function renderPixQRCode(pix) {
  const src = pix?.qrImage === true ? (pix.qrImageSrc === './pix-qr.png' ? pix.qrImageSrc : normalizePixQrSrc(pix.qrImageSrc)) : null;
  if (!src) return '';
  return `<figure class="pix-qr"><img src="${src}" width="220" height="220" decoding="async" alt="QR Code Pix para apoio voluntário à BravaCode Academy"><figcaption>Escaneie com o aplicativo do seu banco. Confira se o recebedor e o valor são os esperados antes de confirmar. Se estiver neste mesmo celular, use a chave acima.</figcaption></figure>`;
}

export function bindPixQRCode(root) {
  const image = root.querySelector('.pix-qr img');
  if (!image) return;
  const hide = () => { image.closest('.pix-qr')?.remove(); };
  image.addEventListener('error', hide, { once: true });
  if (image.complete && image.naturalWidth === 0) hide();
}
