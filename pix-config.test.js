import test from 'node:test';
import assert from 'node:assert/strict';
import { publicPixConfig } from './pix-config.js';
import { readFileSync } from 'node:fs';
import { bindPixQRCode, normalizePixPayload, renderPixQRCode } from './apoio-pix.js';

const fixture = JSON.parse(readFileSync(new URL('./tests/pix-fixture.json', import.meta.url), 'utf8'));

test('publica só a chave aleatória e o nome autorizados', () => {
  const key = '12345678-1234-4321-abcd-123456789abc';
  assert.deepEqual(publicPixConfig({
    BRAVACODE_PIX_PUBLIC_KEY: ' ' + key,
    BRAVACODE_PIX_PUBLIC_RECIPIENT: ' Recebedor de exemplo ',
    UNRELATED_SECRET: 'never exposed',
  }), { key, recipient: 'Recebedor de exemplo', qrImage: false });
});

test('sem chave aleatória e nome válidos, o Pix fica desativado', () => {
  assert.equal(publicPixConfig({}), null);
  assert.equal(publicPixConfig({ BRAVACODE_PIX_PUBLIC_KEY: 'exemplo@example.test', BRAVACODE_PIX_PUBLIC_RECIPIENT: 'Nome' }), null);
  assert.equal(publicPixConfig({ BRAVACODE_PIX_PUBLIC_KEY: '12345678-1234-4321-abcd-123456789abc', BRAVACODE_PIX_PUBLIC_RECIPIENT: 'A\nB' }), null);
});

// This 128×128 white PNG is an image-format fixture; it contains no Pix QR Code.
const PNG_FORMAT_FIXTURE = 'iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAAAAADmVT4XAAAAW0lEQVR42u3OMQEAAAgDoGn/zhpjDyRgLl0bAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQGBsgfEoQH/AB+i6QAAAABJRU5ErkJggg==';
const FIXTURE_ENV = {
  BRAVACODE_PIX_PUBLIC_KEY: '12345678-1234-4321-abcd-123456789abc',
  BRAVACODE_PIX_PUBLIC_RECIPIENT: 'Apenas teste',
};

test('publica o Pix Copia e Cola exato quando a imagem codifica o Pix estático da chave autorizada', () => {
  const config = publicPixConfig({ ...FIXTURE_ENV, BRAVACODE_PIX_PUBLIC_QR_PNG_BASE64: fixture.qrImageSrc.split(',')[1] });
  assert.deepEqual(config, { ...fixture, recipient: FIXTURE_ENV.BRAVACODE_PIX_PUBLIC_RECIPIENT });
  assert.match(renderPixQRCode(config), /<img src="data:image\/png;base64,/);
  assert.equal(normalizePixPayload(fixture.pixPayload, fixture.key), fixture.pixPayload);
  assert.equal(normalizePixPayload(fixture.pixPayload.slice(0, -4) + '0000', fixture.key), null);
});

test('rejeita Pix com valor fixo mesmo com CRC correto', () => {
  const base = fixture.pixPayload.slice(0, -4).replace('5303986', '530398654041.00');
  let crc = 0xffff;
  for (const char of Buffer.from(base)) {
    crc ^= char << 8;
    for (let bit = 0; bit < 8; bit++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
  }
  assert.equal(normalizePixPayload(base + crc.toString(16).toUpperCase().padStart(4, '0'), fixture.key), null);
});

test('não publica PNG sem QR nem QR de outra chave', () => {
  for (const [key, png] of [
    [FIXTURE_ENV.BRAVACODE_PIX_PUBLIC_KEY, PNG_FORMAT_FIXTURE],
    ['00000000-0000-4000-8000-000000000001', fixture.qrImageSrc.split(',')[1]],
  ]) {
    assert.deepEqual(publicPixConfig({ ...FIXTURE_ENV, BRAVACODE_PIX_PUBLIC_KEY: key,
      BRAVACODE_PIX_PUBLIC_QR_PNG_BASE64: png }), { key, recipient: FIXTURE_ENV.BRAVACODE_PIX_PUBLIC_RECIPIENT, qrImage: false });
  }
});

test('QR inválido não é exibido e não desativa a chave manual', async () => {
  const { normalizePixQrSrc, renderPixQRCode } = await import('./apoio-pix.js');
  const polluted = ['iVBORw0KGgo=', PNG_FORMAT_FIXTURE.slice(0, -8) + 'AAAAAA==', 'A'.repeat(32772), 'https://example.test/pix.png', 'data:image/svg+xml;base64,AAAA'];
  for (const value of polluted) {
    const result = publicPixConfig({ ...FIXTURE_ENV, BRAVACODE_PIX_PUBLIC_QR_PNG_BASE64: value });
    assert.deepEqual(result, { key: FIXTURE_ENV.BRAVACODE_PIX_PUBLIC_KEY, recipient: FIXTURE_ENV.BRAVACODE_PIX_PUBLIC_RECIPIENT, qrImage: false });
    assert.equal(normalizePixQrSrc('data:image/png;base64,' + value), null);
  }
  assert.equal(renderPixQRCode({ qrImage: true, qrImageSrc: 'data:image/png;base64," onerror="alert(1)' }), '');
});

test('falha de imagem remove só o QR e preserva o acesso à chave', () => {
  let onError, removed = false;
  const fig = { remove() { removed = true; } };
  const image = {
    complete: false,
    get naturalWidth() { return 0; },
    closest() { return fig; },
    addEventListener(event, handler, options) {
      assert.equal(event, 'error');
      assert.equal(options.once, true);
      onError = handler;
    },
  };
  bindPixQRCode({ querySelector: () => image });
  assert.equal(removed, false);
  onError();
  assert.equal(removed, true);
});
