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
  tech: "RadarCode",
  ia: "Inteligência artificial",
  filosofia: "Filosofia",
};

export const CATEGORIES = ["politica", "economia", "esportes", "tech", "ia", "filosofia"];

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

// Maratonas e filmes completos da BravaTV — vídeos SOB DEMANDA (não ao
// vivo), todos conferidos em 22/12/2026: tocáveis e incorporáveis no
// YouTube (playable_in_embed). Fontes: canal oficial Museu Mazzaropi
// (Instituto Mazzaropi, filmes completos gratuitos e legais), canal
// FEATURE FILM (declara trabalhar só com filmes de domínio público) e
// canal oficial Turma da Mônica (maratonas gravadas). Sherlock Holmes
// (1954): série de domínio público nos EUA — os 39 episódios não tiveram
// o copyright renovado (fontes: hibingetv, PKs TVTimeMachine, Internet
// Archive). Nada de link externo: tudo toca na janela flutuante da
// BravaTV, sem abrir o YouTube. NÃO entraram aqui: Trilogia dos Dólares
// (sem ID oficial), Bud Spencer & Terence Hill (sem live nem embed),
// Chotoonz (o vídeo "24/7 LIVE" tem só 0:45, não é maratona), Pluto TV,
// Samsung TV Plus e Pokémon (só link externo, fora por decisão 22/12).
export const TV_ON_DEMAND_GROUP_LABELS = {
  filmes: "Filmes — Mazzaropi",
  faroeste: "Faroeste — domínio público",
  maratonas: "Maratonas — Turma da Mônica",
  series: "Séries — Sherlock Holmes (1954)",
};
export const TV_ON_DEMAND_GROUP_ORDER = ["filmes", "faroeste", "maratonas", "series"];
export const TV_ON_DEMAND = [
  { group: "filmes", videoId: "Z6zwCGPIP-k", title: "O Lamparina", detail: "Mazzaropi · 1964 · 1h23 · filme completo", source: "Museu Mazzaropi" },
  { group: "filmes", videoId: "mLczK9zHgVw", title: "Betão Ronca Ferro", detail: "Mazzaropi · 1970 · 1h44 · filme completo", source: "Museu Mazzaropi" },
  { group: "filmes", videoId: "kZ53x1pQIjQ", title: "O Jeca Macumbeiro", detail: "Mazzaropi · 1974 · 1h31 · filme completo", source: "Museu Mazzaropi" },
  { group: "filmes", videoId: "_JujCd3j5wk", title: "Jecão... Um Fofoqueiro no Céu", detail: "Mazzaropi · 1h32 · filme completo", source: "Museu Mazzaropi" },
  { group: "filmes", videoId: "chjyJKuScZ0", title: "O Corintiano", detail: "Mazzaropi · 1966 · 1h37 · filme completo", source: "Museu Mazzaropi" },
  { group: "filmes", videoId: "TXxFzjcNxqs", title: "Jeca Contra o Capeta", detail: "Mazzaropi · 1975 · 1h38 · filme completo", source: "Museu Mazzaropi" },
  { group: "faroeste", videoId: "S1hzwXqMeoY", title: "Kansas Pacific (1953)", detail: "Faroeste · domínio público · 1h12 · filme completo · em inglês", source: "FEATURE FILM" },
  { group: "maratonas", videoId: "GXQKjoryQRI", title: "Super Maratona Cine Gibi 4, 5 e 6", detail: "Turma da Mônica · 3h35 · maratona gravada", source: "Turma da Mônica" },
  { group: "maratonas", videoId: "--YUflTyaJI", title: "Super Maratona Cine Gibi 1, 2 e 3", detail: "Turma da Mônica · 3h26 · maratona gravada", source: "Turma da Mônica" },
  { group: "series", videoId: "MtyNtdx6cdY", title: "Sherlock Holmes (1954) — The Case of the Reluctant Carpenter", detail: "Série de domínio público · episódio completo · 27 min · em inglês", source: "FEATURE FILM" },
  { group: "series", videoId: "mKGDHhQAC4I", title: "Sherlock Holmes (1954) — The Case of the Deadly Prophecy", detail: "Série de domínio público · episódio completo · 27 min · em inglês", source: "FEATURE FILM" },
];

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
  { href: "./atendeai-demo.html", label: "AtendeAI", desc: "Atendente automático de demonstração" },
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
