import { createPrivateKey, createPublicKey, randomUUID, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { prepareCertificate } from '../certificado-assinado.js';

const [operation, keyFile, origin] = process.argv.slice(2);

try {
  if (!keyFile || (operation !== 'chave-publica' && operation !== 'emitir')) {
    throw new Error('Uso: node scripts/emitir-certificado.mjs chave-publica <chave-privada.pem> OU emitir <chave-privada.pem> <https://site> < dados.json');
  }
  const privateKey = createPrivateKey(readFileSync(keyFile));
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new Error('Use uma chave privada Ed25519.');

  if (operation === 'chave-publica') {
    console.log(createPublicKey(privateKey).export({ format: 'jwk' }).x);
  } else {
    const url = new URL(origin);
    if (url.protocol !== 'https:' || url.username || url.password ||
        url.pathname !== '/' || url.search || url.hash) throw new Error('Informe a origem HTTPS do site.');
    const { consentConfirmed, completionReviewed, recipient, course, issuedAt } = JSON.parse(readFileSync(0, 'utf8'));
    if (consentConfirmed !== true || completionReviewed !== true) {
      throw new Error('Confirme o consentimento e a revisão das evidências antes da emissão.');
    }
    const record = { v: 1, id: randomUUID(), recipient, course, issuedAt: issuedAt ?? new Date().toISOString().slice(0, 10) };
    const { payload, message } = prepareCertificate(record);
    url.pathname = '/verificar.html';
    url.hash = 'certificado=' + payload + '.' + sign(null, message, privateKey).toString('base64url');
    console.log(url.href);
  }
} catch (error) {
  const message = error instanceof SyntaxError ? 'Não foi possível ler os dados JSON.' : error.message;
  console.error(message);
  process.exitCode = 1;
}
