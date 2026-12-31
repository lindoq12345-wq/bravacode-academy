// Dados estáticos compartilhados pelos componentes React do site.
// Fonte: conteúdo atual das páginas (bravatv.html, vagas-tech.html,
// noticias.html). Nada aqui muda URLs públicas, marcas nem rotas.

export const SITE_URL = "https://bravacode-academy.vercel.app/";
export const WHATSAPP_CHANNEL = "https://whatsapp.com/channel/0029Vb9PLQ67oQhaq3gmED41";
export const CONTACT_EMAIL = "bravacodeacademy@gmail.com";

export const CATEGORY_LABELS = {
  politica: "Política",
  economia: "Economia",
  esportes: "Esportes",
  entretenimento: "Entretenimento",
  tech: "RadarCode",
  ia: "Inteligência artificial",
  filosofia: "Filosofia",
};

export const CATEGORIES = ["politica", "economia", "esportes", "entretenimento", "tech", "ia", "filosofia"];

export const BRAZIL_REGIONS = ["norte", "nordeste", "centro-oeste", "sudeste", "sul"];
export const REGION_LABELS = {
  norte: "Norte",
  nordeste: "Nordeste",
  "centro-oeste": "Centro-Oeste",
  sudeste: "Sudeste",
  sul: "Sul",
  brasil: "Brasil",
  mundo: "Mundo",
};

// Canais da BravaTV — mesma lista da API de TV. O script
// bravatv.js continua lendo esses cartões do DOM; o React só os renderiza
// (SSR) com os mesmos data-attributes, sem mudar o comportamento.
export const TV_CHANNELS = [
  { id: "UCs-6sCz2LJm1PrWQN4ErsPw", handle: "TNTSportsBR", name: "TNT Sports Brasil", category: "esportes", title: "Futebol e esportes ao vivo" },
  { id: "UCgCKagVhzGnZcuP9bSMgMCg", handle: "getv", name: "ge tv", category: "esportes", title: "Futebol e esportes ao vivo" },
  { id: "UCF1GPnfUJwl7nm6NLB_iggg", handle: "goatbr", name: "GOAT", category: "esportes", title: "Futebol e esportes ao vivo" },
  { id: "UCvdwhh_fDyWccR42-rReZLw", handle: "CNNBrasil", name: "CNN Brasil", category: "noticias", title: "Notícias ao vivo" },
  { id: "UCP391YRAjSOdM_bwievgaZA", handle: "JovemPanNews", name: "Jovem Pan News", category: "noticias", title: "Notícias ao vivo" },
  { id: "UCuiLR4p6wQ3xLEm15pEn1Xw", handle: "recordnews", name: "Record News", category: "noticias", title: "Notícias ao vivo" },
  { id: "UC376n347Ob5Lwzq2WGzF1AA", handle: "SBTNews", name: "SBT News", category: "noticias", title: "Notícias ao vivo" },
  { id: "UCSv9d0kQegylHWpP83jWSQg", handle: "tvbrasil", name: "TV Brasil", category: "noticias", title: "Notícias e programação pública ao vivo" },
  { id: "UCz_jIYbW-ULxvA7V6VpncMA", handle: "BandNews", name: "BandNews TV", category: "noticias", title: "Notícias ao vivo" },
  { id: "UCR3TOnFWDeAlT-Ho6LueDmg", handle: "sbt", name: "SBT ao vivo", category: "fast", title: "Programação aberta ao vivo" },
  { id: "UCd7VVhgnd2eCv9JEghvR_1w", handle: "redetv", name: "RedeTV", category: "fast", title: "Programação aberta ao vivo" },
  { id: "UCjOJvvYe6tyEHY21OD33h8A", handle: "tvcultura", name: "TV Cultura", category: "fast", title: "Programação aberta ao vivo" },
  { id: "UC2xQ98KO_xFimN0G3qwxBaw", handle: "PlutoTVBrasil", name: "Pluto TV Brasil", category: "fast", title: "Programação aberta ao vivo" },
  { id: "UCetITyXUBHTTv0P8UJET7tQ", handle: "netmovies", name: "Super Cinema", category: "fast", title: "Programação aberta ao vivo" },
];

export const TV_CATEGORY_LABELS = { todos: "Todos", esportes: "Esportes", noticias: "Notícias", fast: "FAST TV" };

// Hub "canivete suíço" — mesmos destinos do menu atual.
export const HUB_LINKS = [
  { href: "./noticias.html", label: "Radar", desc: "Notícias do Brasil e do mundo" },
  { href: "./radar-esporte.html", label: "Radar do Esporte", desc: "Placares, agenda e tabelas" },
  { href: "./bravatv.html", label: "TV ao vivo", desc: "Canais gratuitos ao vivo" },
  { href: "./vagas-tech.html", label: "Vagas", desc: "Vagas de tecnologia" },
  { href: "./noticias.html#revista-feed-title", label: "Radar Entretenimento", desc: "Filmes, séries e cultura pop" },
  { href: "./noticias.html#revista-feed-title", label: "Radar Auto", desc: "Carros, elétricos e chineses" },
  { href: "./noticias.html#revista-feed-title", label: "Em alta", desc: "Assuntos em alta nas redes" },
  { href: "./#filosofia", label: "Filosofia", desc: "Pensamento do dia" },
  { href: "./vendas.html", label: "Curso", desc: "Curso Radar Code Academy — R$ 97 no lançamento" },
  { href: "./#apoio", label: "Apoie via Pix", desc: "Contribuição voluntária" },
];

export const VAGA_REGION_LABELS = {
  "br-latam": "Menciona Brasil/América Latina",
  usa: "Menciona EUA",
  unknown: "Outra localização ou não confirmada",
};

// Mesma allowlist do vagas-tech.js: só links oficiais do Greenhouse.
export function validateJobLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && ["job-boards.greenhouse.io", "boards.greenhouse.io"].includes(url.hostname) &&
      !url.username && !url.password && !url.port &&
      /^\/(?:gitlab|alpaca|caylent|nortal)\/jobs\/\d+\/?$/.test(url.pathname)) return url.href;
  } catch { /* Não cria links externos inválidos. */ }
  return null;
}

export function formatDatePtBr(iso) {
  try {
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(iso));
  } catch {
    return String(iso ?? "");
  }
}
