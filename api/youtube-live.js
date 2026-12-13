// BravaTV: verifica quais canais estão ao vivo no YouTube.
//
// Método econômico da YouTube Data API v3 (2 unidades de cota por canal
// por ciclo, em vez de 100 do search.list):
//   1. playlistItems da lista de uploads do canal (1 unidade)
//   2. videos com liveStreamingDetails dos 5 vídeos mais recentes (1 unidade)
// Um vídeo está ao vivo quando liveStreamingDetails tem actualStartTime
// e ainda não tem actualEndTime. Um canal pode ter mais de uma live ao
// mesmo tempo: todas são devolvidas em `lives`, e os campos simples
// (videoId, title, live, viewers) descrevem a primeira delas.
//
// A chave da API fica SOMENTE na variável de ambiente YOUTUBE_API_KEY
// (Vercel) e nunca chega ao navegador. Sem a chave, a função responde 503
// e a página mostra o catálogo com um aviso amigável.

export const LIVE_CACHE_MS = 5 * 60 * 1000;
export const YOUTUBE_API = "https://www.googleapis.com/youtube/v3";

// Canais gratuitos de esportes, notícias e FAST TV. Os IDs foram conferidos
// em 2026-12-09 com yt-dlp (@handle -> channel_id); o handle é a fonte da
// verdade se um ID parecer errado.
export const BRAVA_TV_CHANNELS = Object.freeze([
  { id: "UCs-6sCz2LJm1PrWQN4ErsPw", handle: "TNTSportsBR", name: "TNT Sports Brasil", category: "esportes" },
  // ge tv: o handle canônico é @getv.
  { id: "UCgCKagVhzGnZcuP9bSMgMCg", handle: "getv", name: "ge tv", category: "esportes" },
  // GOAT: o handle canônico é @goatbr.
  { id: "UCF1GPnfUJwl7nm6NLB_iggg", handle: "goatbr", name: "GOAT", category: "esportes" },
  { id: "UCvdwhh_fDyWccR42-rReZLw", handle: "CNNBrasil", name: "CNN Brasil", category: "noticias" },
  { id: "UCP391YRAjSOdM_bwievgaZA", handle: "JovemPanNews", name: "Jovem Pan News", category: "noticias" },
  { id: "UCuiLR4p6wQ3xLEm15pEn1Xw", handle: "recordnews", name: "Record News", category: "noticias" },
  { id: "UC376n347Ob5Lwzq2WGzF1AA", handle: "SBTNews", name: "SBT News", category: "noticias" },
  { id: "UCSv9d0kQegylHWpP83jWSQg", handle: "tvbrasil", name: "TV Brasil", category: "noticias" },
  // BandNews TV: o handle canônico é @BandNews.
  { id: "UCz_jIYbW-ULxvA7V6VpncMA", handle: "BandNews", name: "BandNews TV", category: "noticias" },
  // Sinal linear usado pela página oficial https://sbt.com.br/ao-vivo.
  { id: "UCR3TOnFWDeAlT-Ho6LueDmg", handle: "sbt", name: "SBT ao vivo", category: "fast", preferredVideoId: "R0ZJ4uevOd4" },
  { id: "UCd7VVhgnd2eCv9JEghvR_1w", handle: "redetv", name: "RedeTV", category: "fast" },
  { id: "UCjOJvvYe6tyEHY21OD33h8A", handle: "tvcultura", name: "TV Cultura", category: "fast" },
  { id: "UC2xQ98KO_xFimN0G3qwxBaw", handle: "PlutoTVBrasil", name: "Pluto TV Brasil", category: "fast" },
  // O yt-dlp informa o nome do canal como "Super Cinema" no handle @netmovies.
  { id: "UCetITyXUBHTTv0P8UJET7tQ", handle: "netmovies", name: "Super Cinema", category: "fast" },
]);

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// Valida o parâmetro ?ids= da verificação de incorporação: até 50 IDs de
// vídeo válidos, sem repetição. Entrada inválida vira lista vazia.
export function parseVideoIdsParam(value) {
  if (typeof value !== "string") return [];
  const ids = value.split(",").map((id) => id.trim()).filter((id) => VIDEO_ID.test(id));
  return [...new Set(ids)].slice(0, 50);
}

// A lista de uploads de um canal é "UU" + o ID do canal sem o prefixo "UC"
// usando os 22 caracteres após o prefixo UC.
export function uploadsPlaylistId(channelId) {
  if (typeof channelId !== "string" || !/^UC[A-Za-z0-9_-]{22}$/.test(channelId)) return null;
  return `UU${channelId.slice(2)}`;
}

function thumbnail(snippet) {
  const thumbs = snippet?.thumbnails || {};
  return thumbs.medium?.url || thumbs.high?.url || thumbs.default?.url || null;
}

// Classifica um item de videos.list. Retorna null quando o vídeo não é uma
// transmissão ao vivo nem uma próxima transmissão agendada.
export function parseLiveStatus(video) {
  const details = video?.liveStreamingDetails;
  if (!details || typeof details !== "object") return null;
  if (details.actualEndTime) return null;
  const id = video.id;
  if (typeof id !== "string" || !VIDEO_ID.test(id)) return null;
  const embeddable = video.status?.embeddable === true;
  const base = {
    videoId: id,
    title: video.snippet?.title || "",
    thumbnail: thumbnail(video.snippet),
    embeddable,
  };
  if (details.actualStartTime) {
    return { ...base, live: true, upcoming: false, viewers: Number(details.concurrentViewers || 0) || 0, scheduledStartTime: null };
  }
  if (details.scheduledStartTime) {
    return { ...base, live: false, upcoming: true, viewers: 0, scheduledStartTime: details.scheduledStartTime };
  }
  return null;
}

// Prefere a transmissão ao vivo; sem ela, usa a próxima agendada.
export function pickLiveVideo(videos) {
  if (!Array.isArray(videos)) return null;
  let upcoming = null;
  for (const video of videos) {
    const parsed = parseLiveStatus(video);
    if (!parsed) continue;
    if (parsed.live) return parsed;
    if (!upcoming) upcoming = parsed;
  }
  return upcoming;
}

// Todas as transmissões ao vivo simultâneas, na ordem dos vídeos mais
// recentes. Um canal pode ter mais de uma live ao mesmo tempo (ex.: ge tv
// com o jogo e o vôlei); a página mostra todas, não só a primeira.
export function pickLiveVideos(videos) {
  if (!Array.isArray(videos)) return [];
  const lives = [];
  for (const video of videos) {
    const parsed = parseLiveStatus(video);
    if (parsed?.live) lives.push(parsed);
  }
  return lives;
}

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    const error = new Error(`YouTube API respondeu ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function checkChannel(channel, apiKey) {
  const playlistId = uploadsPlaylistId(channel.id);
  if (!playlistId) return { ...channel, live: false, upcoming: false, lives: [], error: "invalid_channel_id" };
  const recent = await fetchJson(
    `${YOUTUBE_API}/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=5&key=${encodeURIComponent(apiKey)}`,
  );
  const ids = (recent.items || [])
    .map((item) => item?.snippet?.resourceId?.videoId)
    .filter((id) => typeof id === "string" && VIDEO_ID.test(id));
  if (VIDEO_ID.test(channel.preferredVideoId) && !ids.includes(channel.preferredVideoId)) ids.unshift(channel.preferredVideoId);
  if (ids.length === 0) return { ...channel, live: false, upcoming: false, lives: [] };
  const videos = await fetchJson(
    `${YOUTUBE_API}/videos?part=liveStreamingDetails,snippet,status&id=${ids.join(",")}&key=${encodeURIComponent(apiKey)}`,
  );
  const owned = (videos.items || []).filter((video) =>
    video.id !== channel.preferredVideoId || video.snippet?.channelId === channel.id,
  );
  const lives = pickLiveVideos(owned);
  const preferred = lives.find((live) => live.videoId === channel.preferredVideoId && live.embeddable);
  if (preferred) lives.unshift(...lives.splice(lives.indexOf(preferred), 1));
  const found = preferred || (channel.preferredVideoId && lives.find((live) => live.embeddable)) || pickLiveVideo(owned);
  if (!found) return { ...channel, live: false, upcoming: false, lives: [] };
  return { ...channel, ...found, lives, error: null };
}

let cache = { at: 0, data: null };

export function clearLiveCache() {
  cache = { at: 0, data: null };
}

// Estilo cru do Node (writeHead/end), como api/noticia.js e api/radio-radar.js:
// funciona tanto na Vercel quanto no dev-server local.
function send(response, status, body, cacheControl, head = false) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": cacheControl,
    "X-Content-Type-Options": "nosniff",
  });
  response.end(head ? undefined : JSON.stringify(body));
}

export default async function handler(request, response) {
  const head = request.method === "HEAD";
  if (request.method !== "GET" && !head) {
    response.writeHead(405, { Allow: "GET", "Cache-Control": "no-store" }).end();
    return;
  }
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    send(response, 503, {
      error: "youtube_api_key_missing",
      message: "Verificação ao vivo pendente: falta configurar a chave da API do YouTube (YOUTUBE_API_KEY).",
      videos: [],
      channels: BRAVA_TV_CHANNELS.map((channel) => ({ ...channel, live: null, upcoming: false, lives: [] })),
    }, "no-store", head);
    return;
  }
  // Verificação direta (?ids=): devolve estado ao vivo e incorporação por
  // vídeo (1 unidade de cota por chamada, até 50 IDs). A janela flutuante
  // usa isso para mostrar "não permite incorporação" em vez de abrir o
  // YouTube. Fica antes do cache de canais, que tem outro formato.
  const idsParam = new URL(request.url || "", "http://localhost").searchParams.get("ids");
  if (idsParam !== null) {
    const ids = parseVideoIdsParam(idsParam);
    if (ids.length === 0) {
      send(response, 400, {
        error: "invalid_ids",
        message: "Informe até 50 IDs de vídeo válidos em ?ids=.",
        videos: [],
      }, "no-store", head);
      return;
    }
    try {
      const videos = await fetchJson(
        `${YOUTUBE_API}/videos?part=status,snippet,liveStreamingDetails&id=${ids.join(",")}&key=${encodeURIComponent(apiKey)}`,
      );
      send(response, 200, {
        videos: (videos.items || []).map((video) => {
          const details = video.liveStreamingDetails;
          const parsed = parseLiveStatus(video);
          return {
            videoId: video.id,
            title: video.snippet?.title || "",
            embeddable: video.status?.embeddable === true,
            live: parsed?.live === true,
            upcoming: parsed?.upcoming === true,
            ended: Boolean(details?.actualEndTime),
            scheduledStartTime: parsed?.scheduledStartTime ?? null,
          };
        }),
      }, "public, max-age=10, s-maxage=15", head);
    } catch {
      send(response, 502, {
        error: "youtube_api_error",
        message: "Não foi possível falar com a API do YouTube agora.",
        videos: [],
      }, "no-store", head);
    }
    return;
  }
  const now = Date.now();
  if (cache.data && now - cache.at < LIVE_CACHE_MS) {
    send(response, 200, { ...cache.data, cached: true }, "public, max-age=60, s-maxage=300", head);
    return;
  }
  const settled = await Promise.all(BRAVA_TV_CHANNELS.map(async (channel) => {
    try {
      return await checkChannel(channel, apiKey);
    } catch {
      return { ...channel, live: false, upcoming: false, error: "unavailable" };
    }
  }));
  const failed = settled.filter((channel) => channel.error === "unavailable");
  if (failed.length === BRAVA_TV_CHANNELS.length) {
    send(response, 502, {
      error: "youtube_api_error",
      message: "Não foi possível falar com a API do YouTube agora. Tente atualizar a página.",
      channels: settled,
    }, "no-store", head);
    return;
  }
  const data = { updatedAt: new Date(now).toISOString(), cached: false, channels: settled };
  cache = { at: now, data };
  send(response, 200, data, "public, max-age=60, s-maxage=300", head);
}
