// Configuração pública do Firebase para o app Web. Não inclua credenciais de conta de serviço.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
};

export const pixSuggestedAmounts = [5, 10, 20, 50];

export function normalizePixSettings(value) {
  if (typeof value?.key !== "string" || typeof value?.recipient !== "string") return null;
  const key = value.key.trim(), recipient = value.recipient.trim();
  if (!key || key.length > 77 || !recipient || recipient.length > 120) return null;
  return { key, recipient, qrImage: value.qrImage === true };
}

export async function loadPixSettings() {
  try {
    const response = await fetch(new URL("./pix.local.json", import.meta.url), { cache: "no-store" });
    if (!response.ok) return null;
    return normalizePixSettings(await response.json());
  } catch {
    return null;
  }
}
