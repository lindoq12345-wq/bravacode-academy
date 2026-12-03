import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign, webcrypto } from 'node:crypto';
import handler from './api/certificado-chave.js';
import { prepareCertificate, publicCertificateKey, verifyCertificate } from './certificado-assinado.js';

const record = { v: 1, id: '7e79a85c-9e44-44d6-b22a-4624a79ed5da', recipient: 'Pessoa Exemplo', course: 'Introdução à programação', issuedAt: '2026-12-03' };
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const rawKey = publicKey.export({ format: 'jwk' }).x;
const { payload, message } = prepareCertificate(record);
const signature = sign(null, message, privateKey).toString('base64url');
const token = payload + '.' + signature;

test('verifica a assinatura e devolve somente os dados autenticados', async () => {
  assert.deepEqual(await verifyCertificate(token, rawKey, webcrypto), { status: 'valid', record });
});
test('rejeita adulteração e assinatura feita com outra chave', async () => {
  const edited = prepareCertificate({ ...record, recipient: 'Outra pessoa' });
  assert.deepEqual(await verifyCertificate(edited.payload + '.' + signature, rawKey, webcrypto), { status: 'invalid' });
  const otherKey = generateKeyPairSync('ed25519').publicKey.export({ format: 'jwk' }).x;
  assert.deepEqual(await verifyCertificate(token, otherKey, webcrypto), { status: 'invalid' });
});
test('rejeita token malformado e não confirma sem chave pública', async () => {
  assert.deepEqual(await verifyCertificate(token + 'a', rawKey, webcrypto), { status: 'invalid' });
  assert.deepEqual(await verifyCertificate(token, null, webcrypto), { status: 'unavailable' });
  assert.equal(publicCertificateKey({ BRAVA_CERTIFICATE_PUBLIC_KEY: 'A'.repeat(42) + 'B' }), null);
});
test('bloqueia datas inválidas, controles de direção e campos adicionais', () => {
  for (const edit of [{ issuedAt: '2026-02-30' }, { recipient: 'Nome\u202e' }, { hidden: true }]) {
    assert.throws(() => prepareCertificate({ ...record, ...edit }), TypeError);
  }
});
test('API entrega apenas a chave pública validada, não aceita POST', () => {
  const key = 'BRAVA_CERTIFICATE_PUBLIC_KEY';
  const original = process.env[key];
  process.env[key] = rawKey;
  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
    end() {},
  };
  try {
    handler({ method: 'GET' }, response);
    assert.equal(response.code, 200);
    assert.equal(response.headers['Cache-Control'], 'no-store');
    assert.deepEqual(response.body, { publicKey: rawKey });
    handler({ method: 'POST' }, response);
    assert.equal(response.code, 405);
    assert.equal(response.headers.Allow, 'GET');
  } finally {
    if (original === undefined) delete process.env[key];
    else process.env[key] = original;
  }
});
