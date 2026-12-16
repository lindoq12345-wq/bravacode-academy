import { normalizePixPayload, normalizePixQrSrc } from "./apoio-pix.js?v=pix-menu1";

// Use a URL do projeto e a chave pública publishable para o navegador.
export const supabaseConfig = {
  url: '',
  publishableKey: '',
  oauthProviders: { google: false, github: false },
};

export async function loadSupabaseConfig() {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  const response = await fetch(new URL("./api/supabase-config", import.meta.url), { cache: "no-store" });
  if (response.status === 404) return;
  if (!response.ok) throw new Error("Não foi possível carregar a configuração pública do Supabase.");
  const value = await response.json();
  if (typeof value.url !== "string" || typeof value.publishableKey !== "string") {
    throw new Error("A configuração pública do Supabase está incompleta.");
  }
  supabaseConfig.url = value.url;
  supabaseConfig.publishableKey = value.publishableKey;
  supabaseConfig.oauthProviders = {
    google: value.oauthProviders?.google === true,
    github: value.oauthProviders?.github === true,
  };
}

export const pixSuggestedAmounts = [10, 20, 50];

export function normalizePixSettings(value) {
  if (typeof value?.key !== "string" || typeof value?.recipient !== "string") return null;
  const key = value.key.trim(), recipient = value.recipient.trim();
  if (!key || key.length > 77 || !recipient || recipient.length > 120) return null;
  const qrImageSrc = value.qrImage === true ? normalizePixQrSrc(value.qrImageSrc) : null;
  const pixPayload = qrImageSrc && normalizePixPayload(value.pixPayload, key);
  return qrImageSrc ? { key, recipient, qrImage: true, qrImageSrc, ...(pixPayload ? { pixPayload } : {}) } : { key, recipient, qrImage: value.qrImage === true };
}

// QR Pix estático do recebedor, versionado no repositório. A imagem é o QR
// emitido pelo banco do recebedor e o payload é o Pix Copia e Cola exato
// desse QR; ambos são validados por normalizePixSettings antes de exibir.
// Estes valores são destinados à exibição pública (chave de recebimento e
// nome do recebedor); nunca configure credenciais bancárias aqui. A
// configuração publicada (/api/pix-config) e a local (pix.local.json) têm
// prioridade sobre este fallback.
const STATIC_PIX_KEY = "8fd8edc3-0600-42d0-8784-f9e7f4b139df";
const STATIC_PIX_RECIPIENT = "LINDOMAR AMARILDO QUINTAO";
const STATIC_PIX_PAYLOAD =
  "00020126580014BR.GOV.BCB.PIX01368fd8edc3-0600-42d0-8784-f9e7f4b139df5204000053039865802BR5925LINDOMAR AMARILDO QUINTAO6009SAO PAULO622605221P4ZHvzcePCb8wWMVdQEtQ63049022";
const STATIC_PIX_QR_IMAGE =
  "data:image/png;base64," +
  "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";

function staticPixSettings() {
  return normalizePixSettings({
    key: STATIC_PIX_KEY,
    recipient: STATIC_PIX_RECIPIENT,
    qrImage: true,
    qrImageSrc: STATIC_PIX_QR_IMAGE,
    pixPayload: STATIC_PIX_PAYLOAD,
  });
}

export async function loadPixSettings() {
  try {
    const published = await fetch(new URL("./api/pix-config", import.meta.url), { cache: "no-store" });
    if (published.ok) {
      const config = normalizePixSettings(await published.json());
      if (config) return config;
    }
  } catch { /* Mantém a alternativa de desenvolvimento local. */ }
  try {
    const response = await fetch(new URL("./pix.local.json", import.meta.url), { cache: "no-store" });
    if (response.ok) {
      const settings = normalizePixSettings(await response.json());
      if (settings?.qrImage && !settings.qrImageSrc) settings.qrImageSrc = "./pix-qr.png";
      return settings;
    }
  } catch { /* Sem configuração local; usa o QR estático do repositório. */ }
  return staticPixSettings();
}
