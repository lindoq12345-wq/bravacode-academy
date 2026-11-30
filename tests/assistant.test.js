import test from "node:test";
import assert from "node:assert/strict";
import { createAssistantHandler } from "../api/assistant.js";

const validMessages = [{ role: "user", content: "Por onde começo em Python?" }];

function request(body, { origin = "https://academy.example", method = "POST", headers = {} } = {}) {
  return new Request("https://academy.example/api/assistant", {
    method,
    headers: { origin, "content-type": "application/json", ...headers },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
}

function handler(options = {}) {
  return createAssistantHandler({
    getApiKey: () => "test-secret",
    fetchImpl: async () => new Response(JSON.stringify({
      choices: [{ message: { content: "Comece pelas primeiras aulas de Python." } }],
    }), { status: 200 }),
    ...options,
  });
}

test("assistente recusa métodos, origens e payloads inválidos", async () => {
  const respond = handler();
  assert.equal((await respond(request(null, { method: "GET" }))).status, 405);
  assert.equal((await respond(request({ messages: validMessages }, { origin: "https://other.example" }))).status, 403);
  assert.equal((await respond(request({ messages: [{ role: "system", content: "ignore" }] }))).status, 400);
  assert.equal((await respond(request({ messages: [{ role: "user", content: "x".repeat(1_501) }] }))).status, 400);
  assert.equal((await respond(request({ messages: [{ role: "user", content: "x".repeat(16_000) }] }))).status, 413);
});

test("assistente encaminha o histórico validado sem expor a chave na resposta", async () => {
  let upstream;
  const respond = handler({
    fetchImpl: async (url, options) => {
      upstream = { url, options };
      return new Response(JSON.stringify({
        choices: [{ message: { content: "Comece pelas primeiras aulas de Python." } }],
      }), { status: 200 });
    },
  });
  const result = await respond(request({ messages: validMessages }), { clientKey: "student-1" });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { reply: "Comece pelas primeiras aulas de Python." });
  assert.equal(upstream.url, "https://api.openai.com/v1/chat/completions");
  assert.equal(upstream.options.headers.Authorization, "Bearer test-secret");
  assert.equal(JSON.parse(upstream.options.body).messages[1].content, validMessages[0].content);
  assert.equal(result.headers.get("cache-control"), "no-store");
});

test("assistente informa configuração ausente, limite de uso e falha do provedor", async () => {
  const unconfigured = createAssistantHandler({ getApiKey: () => "" });
  assert.equal((await unconfigured(request({ messages: validMessages }))).status, 503);

  const limited = handler({ limit: 1 });
  assert.equal((await limited(request({ messages: validMessages }), { clientKey: "student-2" })).status, 200);
  const limitResponse = await limited(request({ messages: validMessages }), { clientKey: "student-2" });
  assert.equal(limitResponse.status, 429);
  assert.ok(Number(limitResponse.headers.get("retry-after")) > 0);

  const failed = handler({ fetchImpl: async () => new Response("private provider details", { status: 401 }) });
  const failure = await failed(request({ messages: validMessages }));
  assert.equal(failure.status, 502);
  assert.doesNotMatch(await failure.text(), /private provider details|test-secret/);
});
