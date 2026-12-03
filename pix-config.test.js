import test from 'node:test';
import assert from 'node:assert/strict';
import { publicPixConfig } from './pix-config.js';
import { bindPixQRCode } from './apoio-pix.js';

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

test('um PNG íntegro e autorizado fica disponível em data URL sem terceiros', async () => {
  const { renderPixQRCode } = await import('./apoio-pix.js');
  const config = publicPixConfig({ ...FIXTURE_ENV, BRAVACODE_PIX_PUBLIC_QR_PNG_BASE64: PNG_FORMAT_FIXTURE });
  assert.equal(config.qrImage, true);
  assert.equal(config.qrImageSrc, 'data:image/png;base64,' + PNG_FORMAT_FIXTURE);
  assert.match(renderPixQRCode(config), /<img src="data:image\/png;base64,/);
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
