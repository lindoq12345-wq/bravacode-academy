import test from "node:test";
import assert from "node:assert/strict";
import { BRAVA_TV_CHANNELS, parseLiveStatus, pickLiveVideo, uploadsPlaylistId } from "./api/youtube-live.js";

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

test("o catálogo inicial tem IDs válidos, únicos e categorias conhecidas", () => {
  assert.equal(BRAVA_TV_CHANNELS.length, 14);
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
