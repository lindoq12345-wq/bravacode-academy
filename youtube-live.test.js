import test from "node:test";
import assert from "node:assert/strict";
import handler, { BRAVA_TV_CHANNELS, parseLiveStatus, parseVideoIdsParam, pickLiveVideo, uploadsPlaylistId } from "./api/youtube-live.js";

test("a lista de uploads é UU + o ID do canal sem o prefixo UC", () => {
  assert.equal(uploadsPlaylistId("UCZiYbVptd3PVPf4f6eR6UaQ"), "UUZiYbVptd3PVPf4f6eR6UaQ");
  assert.equal(uploadsPlaylistId("UCs-6sCz2LJm1PrWQN4ErsPw"), "UUs-6sCz2LJm1PrWQN4ErsPw");
  assert.equal(uploadsPlaylistId("UCcurto"), null);
  assert.equal(uploadsPlaylistId("UUZiYbVptd3PVPf4f6eR6UaQ"), null);
  assert.equal(uploadsPlaylistId(null), null);
});

test("identifica transmissão ao vivo, agendada, encerrada e vídeo comum", () => {
  const live = parseLiveStatus({
    id: "dQw4w9WgXcQ",
    status: { embeddable: true },
    snippet: { title: "Jogo ao vivo", thumbnails: { medium: { url: "https://i.ytimg.com/vi/x/mqdefault.jpg" } } },
    liveStreamingDetails: { actualLiveStartTime: "2026-12-09T20:00:00Z", concurrentViewers: "1234" },
  });
  assert.deepEqual(live, {
    videoId: "dQw4w9WgXcQ",
    title: "Jogo ao vivo",
    thumbnail: "https://i.ytimg.com/vi/x/mqdefault.jpg",
    embeddable: true,
    live: true,
    upcoming: false,
    viewers: 1234,
    scheduledStartTime: null,
  });

  const upcoming = parseLiveStatus({
    id: "dQw4w9WgXcQ",
    status: { embeddable: false },
    snippet: { title: "Jogo de amanhã", thumbnails: {} },
    liveStreamingDetails: { scheduledStartTime: "2026-12-10T20:00:00Z" },
  });
  assert.equal(upcoming.live, false);
  assert.equal(upcoming.upcoming, true);
  assert.equal(upcoming.embeddable, false);
  assert.equal(upcoming.scheduledStartTime, "2026-12-10T20:00:00Z");

  const ended = parseLiveStatus({
    id: "dQw4w9WgXcQ",
    snippet: { title: "Jogo de ontem" },
    liveStreamingDetails: { actualLiveStartTime: "2026-12-08T20:00:00Z", actualEndTime: "2026-12-08T22:00:00Z" },
  });
  assert.equal(ended, null);

  assert.equal(parseLiveStatus({ id: "dQw4w9WgXcQ", snippet: { title: "Vídeo comum" } }), null);
  assert.equal(parseLiveStatus({ id: "curto", liveStreamingDetails: { actualLiveStartTime: "2026-12-09T20:00:00Z" } }), null);
});

test("prefere a transmissão ao vivo e, sem ela, a próxima agendada", () => {
  const videos = [
    { id: "AAAAAAAAAAA", snippet: { title: "Agendado" }, liveStreamingDetails: { scheduledStartTime: "2026-12-10T20:00:00Z" } },
    { id: "BBBBBBBBBBB", snippet: { title: "Ao vivo" }, liveStreamingDetails: { actualLiveStartTime: "2026-12-09T20:00:00Z", concurrentViewers: "7" } },
    { id: "CCCCCCCCCCC", snippet: { title: "Comum" } },
  ];
  assert.equal(pickLiveVideo(videos).videoId, "BBBBBBBBBBB");
  assert.equal(pickLiveVideo(videos.slice(0, 1)).videoId, "AAAAAAAAAAA");
  assert.equal(pickLiveVideo(videos.slice(2)), null);
  assert.equal(pickLiveVideo(null), null);
});

test("o catálogo inicial tem IDs válidos, únicos e categorias conhecidas", () => {  assert.equal(BRAVA_TV_CHANNELS.length, 14);
  const ids = new Set();
  for (const channel of BRAVA_TV_CHANNELS) {
    assert.match(channel.id, /^UC[A-Za-z0-9_-]{22}$/, channel.name);
    assert.equal(ids.has(channel.id), false, channel.name);
    ids.add(channel.id);
    assert.ok(["esportes", "noticias", "fast"].includes(channel.category), channel.name);
    assert.match(channel.handle, /^[A-Za-z0-9_]+$/, channel.name);
    assert.equal(typeof channel.name, "string");
    assert.notEqual(channel.name.length, 0);
  }
});

test("o parâmetro ?ids= aceita até 50 IDs válidos, sem repetição", () => {
  assert.deepEqual(
    parseVideoIdsParam("dQw4w9WgXcQ,dQw4w9WgXcQ, curto ,AAAAAAAAAAA"),
    ["dQw4w9WgXcQ", "AAAAAAAAAAA"],
  );
  assert.deepEqual(parseVideoIdsParam(""), []);
  assert.deepEqual(parseVideoIdsParam(null), []);
  assert.deepEqual(parseVideoIdsParam(undefined), []);
  const sixty = Array.from({ length: 60 }, (_, i) => `AAAAAAAAA${String(i).padStart(2, "0")}`).join(",");
  assert.equal(parseVideoIdsParam(sixty).length, 50);
});

function callHandler(method, url) {
  return new Promise((resolve) => {
    const response = {
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      end(data) { resolve({ status: this.status, headers: this.headers, json: data ? JSON.parse(data) : null }); },
    };
    void handler({ method, url }, response);
  });
}

test("?ids= devolve incorporação e diferencia ao vivo de encerrado", async () => {
  const previousKey = process.env.YOUTUBE_API_KEY;
  const previousFetch = globalThis.fetch;
  process.env.YOUTUBE_API_KEY = "chave-de-teste";
  globalThis.fetch = async (url) => {
    assert.match(url, /\/videos\?part=status,snippet,liveStreamingDetails&id=dQw4w9WgXcQ,AAAAAAAAAAA&key=chave-de-teste/);
    return {
      ok: true,
      json: async () => ({ items: [
        { id: "dQw4w9WgXcQ", status: { embeddable: false }, snippet: { title: "Sem embed" }, liveStreamingDetails: { actualLiveStartTime: "2026-12-10T13:00Z", actualEndTime: "2026-12-10T14:00Z" } },
        { id: "AAAAAAAAAAA", status: { embeddable: true }, snippet: { title: "Com embed" }, liveStreamingDetails: { actualLiveStartTime: "2026-12-10T13:00Z" } },
      ] }),
    };
  };
  try {
    const body = await callHandler("GET", "/api/youtube-live?ids=dQw4w9WgXcQ,AAAAAAAAAAA");
    assert.equal(body.status, 200);
    assert.deepEqual(body.json, { videos: [
      { videoId: "dQw4w9WgXcQ", title: "Sem embed", embeddable: false, live: false, upcoming: false, ended: true, scheduledStartTime: null },
      { videoId: "AAAAAAAAAAA", title: "Com embed", embeddable: true, live: true, upcoming: false, ended: false, scheduledStartTime: null },
    ] });
    const invalid = await callHandler("GET", "/api/youtube-live?ids=curto");
    assert.equal(invalid.status, 400);
    assert.equal(invalid.json.error, "invalid_ids");
  } finally {
    if (previousKey === undefined) delete process.env.YOUTUBE_API_KEY;
    else process.env.YOUTUBE_API_KEY = previousKey;
    globalThis.fetch = previousFetch;
  }
});
