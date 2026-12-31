import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyLiveCheck,
  embedUrl,
  formatDateShort,
  isConfirmedTvLive,
  isDefinitivePlayerError,
  isPlayableTvRequest,
  isTvCandidate,
  isHttpsUrl,
  isValidVideoId,
  loadTransmissions,
  pickFeatured,
  statusFor,
  thumbnailUrl,
  todayKey,
  validateTransmissions,
  watchUrl,
} from "./bravatv-esportes.js";

const NOON_9_DEZ = new Date("2026-12-09T15:00:00-03:00");

test("hoje no fuso de Brasília e data curta em português", () => {
  assert.equal(todayKey(NOON_9_DEZ), "2026-12-09");
  assert.equal(formatDateShort("2026-12-10"), "10 dez.");
  assert.equal(formatDateShort("2026-12-12"), "12 dez.");
  assert.equal(formatDateShort("2026-13-40"), "");
  assert.equal(formatDateShort(null), "");
});

test("valida id de vídeo e URL de áudio", () => {
  assert.equal(isValidVideoId("LFOjqjDr_2I"), true);
  assert.equal(isValidVideoId("-n3OMD6Evk8"), true);
  assert.equal(isValidVideoId("curto"), false);
  assert.equal(isHttpsUrl("https://casthttps.suaradionanet.net/13633/stream"), true);
  assert.equal(isHttpsUrl("http://exemplo.com/stream"), false);
  assert.equal(isHttpsUrl("https://user:pass@exemplo.com/"), false);
  assert.equal(watchUrl({ type: "video", videoId: "LFOjqjDr_2I" }), "https://www.youtube.com/watch?v=LFOjqjDr_2I");
  assert.equal(thumbnailUrl("LFOjqjDr_2I"), "https://i.ytimg.com/vi/LFOjqjDr_2I/hqdefault.jpg");
  assert.equal(thumbnailUrl("curto"), null);
});

test("player embutido usa youtube-nocookie e rejeita id inválido", () => {
  const url = embedUrl("tTVrv_ljmHU", { origin: "http://127.0.0.1:3001" });
  assert.ok(url.startsWith("https://www.youtube-nocookie.com/embed/tTVrv_ljmHU?"));
  assert.ok(url.includes("autoplay=1"));
  assert.ok(url.includes("enablejsapi=1"));
  assert.ok(url.includes("origin=http%3A%2F%2F127.0.0.1%3A3001"));
  assert.ok(embedUrl("tTVrv_ljmHU", { autoplay: false, startAt: 42, origin: "https://exemplo.com" }).includes("start=42"));
  assert.ok(!embedUrl("tTVrv_ljmHU", { autoplay: false, origin: "https://exemplo.com" }).includes("autoplay"));
  assert.equal(embedUrl("curto", { origin: "https://exemplo.com" }), null);
  assert.equal(embedUrl(null, { origin: "https://exemplo.com" }), null);
});

test("selo honesto: passado nunca vira programado ou ao vivo", () => {
  assert.deepEqual(
    statusFor({ type: "video", status: "programado", date: "2026-12-10" }, NOON_9_DEZ),
    { key: "upcoming", badge: "Programado · 10 dez." },
  );
  assert.deepEqual(
    statusFor({ type: "video", status: "programado", date: "2026-12-09" }, NOON_9_DEZ),
    { key: "upcoming", badge: "Programado · 9 dez." },
  );
  assert.deepEqual(
    statusFor({ type: "video", status: "programado", date: "2026-12-08" }, NOON_9_DEZ),
    { key: "aired", badge: "Transmitido em 8 dez." },
  );
  assert.deepEqual(
    statusFor({ type: "video", status: "narracao", date: "2026-12-09" }, NOON_9_DEZ),
    { key: "aired", badge: "Narração · 9 dez." },
  );
  assert.deepEqual(
    statusFor({ type: "video", status: "reprise", date: null }, NOON_9_DEZ),
    { key: "replay", badge: "Reprise" },
  );
  assert.deepEqual(
    statusFor({ type: "video", status: "aired", date: "2026-12-09" }, NOON_9_DEZ),
    { key: "aired", badge: "Transmitido em 9 dez." },
  );
  assert.deepEqual(
    statusFor({ type: "audio", status: "radio" }, NOON_9_DEZ),
    { key: "radio", badge: "Áudio ao vivo" },
  );
});

test("destaque é o próximo programado pela data", () => {
  const items = [
    { type: "video", status: "programado", date: "2026-12-12", videoId: "5XOm801fd_c", name: "ge tv" },
    { type: "video", status: "programado", date: "2026-12-10", videoId: "LFOjqjDr_2I", name: "Canal GOAT" },
    { type: "video", status: "programado", date: "2026-12-08", videoId: "aN1HSGvMQgU", name: "Canal GOAT" },
    { type: "video", status: "reprise", date: null, videoId: "tTVrv_ljmHU", name: "Xsports" },
  ];
  assert.equal(pickFeatured(items, NOON_9_DEZ).videoId, "LFOjqjDr_2I");
  assert.equal(pickFeatured(items, new Date("2026-12-11T15:00:00-03:00")).videoId, "5XOm801fd_c");
  assert.equal(pickFeatured(items, new Date("2026-12-13T15:00:00-03:00")), null);
  assert.equal(pickFeatured([], NOON_9_DEZ), null);
});

test("validação rejeita dado sem vídeo ou áudio válido", () => {
  assert.throws(() => validateTransmissions(null), /sem grupos/);
  assert.throws(() => validateTransmissions({ groups: [{ id: "x", items: [{ id: "y", type: "video" }] }] }), /sem vídeo/);
  assert.throws(() => validateTransmissions({ groups: [{ id: "x", items: [{ id: "y", type: "audio", name: "R", streamUrl: "http://x" }] }] }), /sem vídeo/);
  assert.doesNotThrow(() => validateTransmissions({
    groups: [{ id: "g", title: null, items: [
      { id: "v", type: "video", name: "GOAT", videoId: "LFOjqjDr_2I" },
      { id: "a", type: "audio", name: "Rádio", streamUrl: "https://exemplo.com/stream" },
    ] }],
  }));
});

test("carregamento usa o JSON e rejeita resposta com erro", async () => {
  const data = { groups: [{ id: "g", title: null, items: [{ id: "v", type: "video", name: "GOAT", videoId: "LFOjqjDr_2I" }] }] };
  const loaded = await loadTransmissions(async () => ({ ok: true, json: async () => data }));
  assert.deepEqual(loaded, data);
  await assert.rejects(loadTransmissions(async () => ({ ok: false, status: 404 })), /carregar as transmissões/);
});


test("TV exige confirmação positiva de um vídeo ao vivo incorporável", () => {
  const videoId = "LFOjqjDr_2I";
  assert.equal(isTvCandidate({type: "video", status: "programado", videoId}), true);
  for (const status of ["radio", "reprise", "aired", "narracao"]) {
    assert.equal(isTvCandidate({type: "video", status, videoId}), false);
  }
  assert.equal(isTvCandidate({type: "audio", status: "programado", videoId}), false);
  assert.equal(isConfirmedTvLive({videoId, live: true, embeddable: true}), true);
  for (const change of [{ live: false }, { live: null }, { embeddable: false },
    { embeddable: undefined }, { ended: true }, { upcoming: true }, { videoId: "inválido" }]) {
    assert.equal(isConfirmedTvLive({ videoId, live: true, embeddable: true, ...change }), false);
  }
});

test("verificação inconclusiva não descarta o sinal: só 'not-live' avança", () => {
  const live = { videoId: "LFOjqjDr_2I", live: true, embeddable: true };
  assert.equal(classifyLiveCheck(live), "live");
  assert.equal(classifyLiveCheck({ ...live, live: false }), "not-live");
  assert.equal(classifyLiveCheck({ ...live, ended: true }), "not-live");
  assert.equal(classifyLiveCheck({ ...live, upcoming: true }), "not-live");
  assert.equal(classifyLiveCheck({ ...live, embeddable: false }), "not-live");
  assert.equal(classifyLiveCheck({ videoId: "LFOjqjDr_2I" }), "not-live");
  assert.equal(classifyLiveCheck(undefined), "unknown");
  assert.equal(classifyLiveCheck(null), "unknown");
});

test("só erros definitivos do player encerram o sinal", () => {
  for (const code of [100, 101, 150]) assert.equal(isDefinitivePlayerError(code), true);
  for (const code of [2, 5, 153, 0, null, undefined, "101"]) assert.equal(isDefinitivePlayerError(code), false);
});

test("janela flutuante aceita ao vivo e sob demanda, e rejeita o resto", () => {
  const videoId = "LFOjqjDr_2I";
  assert.equal(isPlayableTvRequest({ videoId, liveOnly: true }), true);
  assert.equal(isPlayableTvRequest({ videoId, onDemand: true }), true);
  assert.equal(isPlayableTvRequest({ videoId, liveOnly: true, onDemand: true }), true);
  for (const detail of [{ videoId }, { videoId, liveOnly: false }, { videoId, onDemand: false },
    { videoId: "curto", liveOnly: true }, { videoId: "curto", onDemand: true },
    {}, null, undefined, "LFOjqjDr_2I"]) {
    assert.equal(isPlayableTvRequest(detail), false);
  }
});
