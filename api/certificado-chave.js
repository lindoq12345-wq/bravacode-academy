import { publicCertificateKey } from '../certificado-assinado.js';

export default function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    response.status(405).end();
    return;
  }
  response.status(200).json({ publicKey: publicCertificateKey(process.env) });
}
