import React from "react";
import { radarText, radarCount, radarLocale, saveRadarLocale } from "../../radar-idiomas.js";
import { initializeAccount } from "../../account.js";

export { radarText, radarCount };

// Idiomas do Radar (mesma ordem de radar-idiomas.js).
export const RADAR_CODES = ["pt-BR", "en", "zh-CN", "ru"];

// ---------------------------------------------------------------------------
// Idioma: um único estado compartilhado entre o feed React, o leitor de
// matéria, o seletor estático (#revista-idioma) e o cromo da página.
// O SSR e a hidratação sempre começam em pt-BR; o idioma salvo/solicitado
// só é aplicado depois de montar (useEffect), para não quebrar a hidratação.
// ---------------------------------------------------------------------------
let currentLocale = "pt-BR";
let pinnedPortuguese = false;
const localeListeners = new Set();

function emitLocale() {
  for (const fn of localeListeners) fn(currentLocale);
}

export function getRadarLocale() {
  return currentLocale;
}

export function subscribeRadarLocale(fn) {
  localeListeners.add(fn);
  return () => localeListeners.delete(fn);
}

export function useRadarLocale() {
  return React.useSyncExternalStore(subscribeRadarLocale, getRadarLocale, () => "pt-BR");
}

// Lê ?idioma= e o idioma salvo, sem tocar no estado (uso no useEffect).
export function readRequestedLocale() {
  if (typeof window === "undefined") return "pt-BR";
  try {
    const requested = new URLSearchParams(window.location.search).get("idioma");
    return radarLocale(requested, window.localStorage);
  } catch {
    return "pt-BR";
  }
}

export function setRadarLocale(next, { persist = true } = {}) {
  if (!RADAR_CODES.includes(next) || next === currentLocale) return false;
  currentLocale = next;
  if (persist) {
    try {
      saveRadarLocale(next, window.localStorage);
    } catch { /* A página muda de idioma mesmo sem salvar. */ }
  }
  emitLocale();
  return true;
}

// Mesma regra do carryLocale do noticias.js vanilla: mantém ?idioma= quando
// o idioma não é pt-BR ou quando o português foi fixado explicitamente.
export function carryRadarLocale(path, locale = currentLocale) {
  if (typeof window === "undefined") return path;
  const url = new URL(path, window.location.href);
  if (locale !== "pt-BR" || pinnedPortuguese) url.searchParams.set("idioma", locale);
  else url.searchParams.delete("idioma");
  return url.pathname + url.search + url.hash;
}

export function markPinnedPortuguese(value) {
  pinnedPortuguese = value;
}

// ---------------------------------------------------------------------------
// Tradução da matéria: mesma regra de displayRadarStory para os itens do
// feed atual — usa a tradução embutida no item quando existe; sem ela,
// fica o original em pt-BR. (Verificado: nenhum item do feed depende das
// traduções curadas externas de radar-acervo-editorial.js.)
// ---------------------------------------------------------------------------
import { displayRadarStory } from "../../radar-acervo.js";

// Localização da matéria: EXATAMENTE a regra do vanilla (displayRadarStory):
// 1) traduções embutidas no item; 2) traduções editoriais do acervo;
// 3) traduções curadas (radar-acervo-editorial.js) com revisão conferida;
// 4) original em pt-BR. Só olhar item.translations quebrava as matérias
// do arquivo, cujas traduções vivem no acervo curado (ex.: edc5bb977e74e241
// só tem en/zh-CN/ru no acervo editorial, não no item).
export function localizeStory(item, locale) {
  if (!item) return item;
  return displayRadarStory(item, locale);
}

// Selo "Última hora": só vale com 2+ fontes e menos de 6h (regra do safe()
// do noticias.js). O SSR usa item.breaking; o cliente recalcula depois de
// montar, para não divergir da hidratação.
export function isBreakingNow(item) {
  if (item?.breaking !== true) return false;
  const sources = Array.isArray(item.sources) ? item.sources.length : 0;
  if (sources < 2) return false;
  const published = Date.parse(item.publishedAt);
  return Number.isFinite(published) && Date.now() - published < 6 * 3600_000;
}

// ---------------------------------------------------------------------------
// Conta (Supabase): o mesmo initializeAccount do vanilla; o estado é
// publicado para todos os blocos de comunidade da página.
// ---------------------------------------------------------------------------
const EMPTY_ACCOUNT = Object.freeze({ ready: false, available: false, canWrite: false });
let currentAccount = EMPTY_ACCOUNT;
let accountKey = "";
let accountStarted = false;
const accountListeners = new Set();

export function getRadarAccount() {
  return currentAccount;
}

export function subscribeRadarAccount(fn) {
  accountListeners.add(fn);
  return () => accountListeners.delete(fn);
}

export function useRadarAccount() {
  return React.useSyncExternalStore(subscribeRadarAccount, getRadarAccount, () => EMPTY_ACCOUNT);
}

function publishAccount(user, available) {
  const canWrite = available && Boolean(user?.emailVerified);
  const key = [available, canWrite, user?.uid].join(":");
  if (key === accountKey) return;
  accountKey = key;
  currentAccount = Object.freeze({ ready: true, available, canWrite });
  for (const fn of accountListeners) fn(currentAccount);
}

export function initRadarAccount() {
  if (accountStarted || typeof window === "undefined") return;
  accountStarted = true;
  void initializeAccount((user) => publishAccount(user, true))
    .then((state) => publishAccount(state.user, state.configured && !state.error))
    .catch(() => { /* Sem conta: a comunidade fica só leitura. */ });
}
