const COUNTRIES = {
  brasil:"BR", argentina:"AR", chile:"CL", portugal:"PT", espanha:"ES", franca:"FR",
  alemanha:"DE", italia:"IT", "reino unido":"GB", "estados unidos":"US", eua:"US",
  canada:"CA", mexico:"MX", china:"CN", russia:"RU", japao:"JP", colombia:"CO",
  peru:"PE", uruguai:"UY", paraguai:"PY", angola:"AO", mocambique:"MZ",
};
const TYPES = {
  jazz:"jazz", "musica ambiente":"ambient", ambiente:"ambient", rock:"rock",
  sertanejo:"sertanejo", samba:"samba", mpb:"mpb", noticias:"news", classica:"classical",
};
const normalize = value => String(value ?? "").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim().replace(/\s+/g," ");

export function interpretRadioVoice(text, regions = []) {
  const words = normalize(text).replace(/[.!?,]+$/, "").replace(/^radio brava[, ]+/, "");
  if (/^(?:pare|para|parar|pause|pausar|pausa|desligar|desligue)(?: (?:a )?radio)?$/.test(words)) return {action:"stop"};
  if (/^(?:continue|continuar|retomar|retome)$/.test(words)) return {action:"resume"};
  if (/^(?:proxima|proxima radio|outra radio|trocar de radio)$/.test(words)) return {action:"next"};
  const request = words.replace(/^(?:tocar|toque|ouvir|quero ouvir|colocar|coloque|reproduzir|buscar|encontrar)\s+/,"");
  const station = request.replace(/^(?:(?:uma|a) )?radios?\s+(?:(?:de|do|da|dos|das)\s+)?/,"").trim();
  if (/^(?:qualquer radio|surpreenda-me|me surpreenda|musica|popular)$/.test(station)) return {action:"search",filters:{}};
  if (!station || ["tocar","ouvir","radio"].includes(station)) return {action:"unknown"};
  // A lista pode chegar da API depois da primeira fala. Mantém os atalhos
  // locais e trata nomes com sinais de pontuação como texto literal.
  const countries = new Map(Object.entries(COUNTRIES));
  for (const {code, name} of regions) {
    if (/^[A-Z]{2}$/.test(code) && name) countries.set(normalize(name),code);
  }
  if (countries.has(station)) return {action:"search",filters:{countrycode:countries.get(station)}};
  if (Object.hasOwn(TYPES,station)) return {action:"search",filters:{tag:TYPES[station]}};
  const match = /^(.*?) (?:de|do|da|dos|das) (.+)$/.exec(station);
  if (match && Object.hasOwn(TYPES,match[1]) && countries.has(match[2]))
    return {action:"search",filters:{tag:TYPES[match[1]],countrycode:countries.get(match[2])}};
  return {action:"search",filters:{name:request.slice(0,80)}};
}

export function safeStream(value) {
  try {
    const u = new URL(value);
    if (u.protocol === "https:" && !u.username && !u.password &&
        !u.port && u.hostname.includes(".") &&
        !/^(?:\d{1,3}\.){3}\d{1,3}$/.test(u.hostname) &&
        !/\.(?:local|localhost|internal|test|invalid|home|lan)\.?$/i.test(u.hostname) &&
        !/\.(?:m3u8?|pls)$/i.test(u.pathname)) return u.href;
  } catch { /* malformed public station URL */ }
  return null;
}
