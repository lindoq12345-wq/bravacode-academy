// Estes valores são destinados à exibição pública. Nunca configure credenciais bancárias aqui.
export function publicPixConfig(env) {
  const key = (env.BRAVACODE_PIX_PUBLIC_KEY || '').trim();
  const recipient = (env.BRAVACODE_PIX_PUBLIC_RECIPIENT || '').trim();
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(key)) return null;
  if (!recipient || recipient.length > 120 || /[\u0000-\u001f\u007f]/u.test(recipient)) return null;
  return { key, recipient, qrImage: false };
}
