import test from 'node:test';
import assert from 'node:assert/strict';
import { publicPixConfig } from './pix-config.js';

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
