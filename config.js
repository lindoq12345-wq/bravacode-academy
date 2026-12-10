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
    if (!response.ok) return null;
    const settings = normalizePixSettings(await response.json());
    if (settings?.qrImage && !settings.qrImageSrc) settings.qrImageSrc = "./pix-qr.png";
    return settings;
  } catch {
    return null;
  }
}
