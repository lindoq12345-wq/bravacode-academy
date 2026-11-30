const SYSTEM_PROMPT = `Você é o atendente educacional da BravaCode Academy. Ajude estudantes com dúvidas sobre programação, tecnologia, escolha de cursos, organização dos estudos e ideias de projetos. Responda no idioma da pessoa, com tom acolhedor e explicações práticas. Os cursos e projetos da plataforma são gratuitos. Use somente fatos que conhece sobre a plataforma; não invente cursos, recursos disponíveis, preços, parcerias ou certificados reconhecidos. Se não souber algo específico da plataforma, diga isso claramente. Não peça senhas, chaves de API ou outros dados pessoais.`;
const MAX_BODY_BYTES = 16_000;
const MAX_MESSAGES = 10;
const MAX_USER_CHARS = 1_500;
const MAX_ASSISTANT_CHARS = 3_000;

function jsonResponse(status, value, extraHeaders = {}) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function normalizeMessages(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_MESSAGES) return null;
  const messages = [];
  let totalChars = 0;
  for (let index = 0; index < value.length; index += 1) {
    const item = value[index];
    const expectedRole = index % 2 === 0 ? "user" : "assistant";
    if (!item || item.role !== expectedRole || typeof item.content !== "string") return null;
    const content = item.content.trim();
    const maxChars = item.role === "user" ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS;
    if (!content || content.length > maxChars) return null;
    totalChars += content.length;
    if (totalChars > 8_000) return null;
    messages.push({ role: item.role, content });
  }
  return messages[messages.length - 1].role === "user" ? messages : null;
}

export function createAssistantHandler({
  getApiKey = () => process.env.OPENAI_API_KEY,
  getModel = () => process.env.OPENAI_MODEL || "gpt-4o-mini",
  fetchImpl = fetch,
  now = Date.now,
  limit = 12,
  windowMs = 10 * 60 * 1000,
} = {}) {
  const requestsByClient = new Map();

  return async function handleAssistantRequest(request, { clientKey = "unknown" } = {}) {
    if (request.method !== "POST") {
      return jsonResponse(405, { error: "Método não permitido." }, { Allow: "POST" });
    }

    const originHeader = request.headers.get("origin");
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
    const expectedHost = forwardedHost || new URL(request.url).host;
    let origin;
    try {
      origin = new URL(originHeader || "");
    } catch {
      return jsonResponse(403, { error: "Origem da solicitação não autorizada." });
    }
    if (!["http:", "https:"].includes(origin.protocol) || origin.host.toLowerCase() !== expectedHost.toLowerCase()) {
      return jsonResponse(403, { error: "Origem da solicitação não autorizada." });
    }
    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      return jsonResponse(415, { error: "O atendente espera uma mensagem no formato JSON." });
    }

    const timestamp = now();
    const client = String(clientKey || "unknown").slice(0, 120);
    let window = requestsByClient.get(client);
    if (!window || window.resetAt <= timestamp) {
      window = { count: 0, resetAt: timestamp + windowMs };
      requestsByClient.set(client, window);
    }
    if (window.count >= limit) {
      return jsonResponse(429, { error: "Você enviou várias mensagens em pouco tempo. Aguarde um pouco e tente novamente." }, {
        "Retry-After": String(Math.max(1, Math.ceil((window.resetAt - timestamp) / 1000))),
      });
    }
    window.count += 1;
    if (requestsByClient.size > 2_000) {
      for (const [key, value] of requestsByClient) {
        if (value.resetAt <= timestamp) requestsByClient.delete(key);
      }
    }

    let rawBody;
    try {
      rawBody = await request.text();
    } catch {
      return jsonResponse(400, { error: "Não foi possível ler a mensagem. Tente novamente." });
    }
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return jsonResponse(413, { error: "A conversa está muito longa. Envie uma mensagem menor." });
    }

    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse(400, { error: "Formato de mensagem inválido." });
    }
    const messages = normalizeMessages(payload?.messages);
    if (!messages) {
      return jsonResponse(400, { error: "Envie uma pergunta válida de até 1.500 caracteres." });
    }

    const apiKey = getApiKey();
    if (typeof apiKey !== "string" || !apiKey.trim()) {
      return jsonResponse(503, { error: "O atendente ainda está sendo configurado. Tente novamente mais tarde." });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    let providerResponse;
    try {
      providerResponse = await fetchImpl("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: getModel(),
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
          max_tokens: 450,
          temperature: 0.4,
        }),
        signal: controller.signal,
      });
    } catch {
      return jsonResponse(502, { error: "O atendente está indisponível neste momento. Tente novamente." });
    } finally {
      clearTimeout(timeout);
    }

    if (!providerResponse.ok) {
      console.error("OpenAI assistant request failed with status", providerResponse.status);
      return jsonResponse(502, { error: "Não foi possível obter uma resposta agora. Tente novamente." });
    }

    let providerPayload;
    try {
      providerPayload = await providerResponse.json();
    } catch {
      return jsonResponse(502, { error: "O atendente retornou uma resposta inválida. Tente novamente." });
    }
    const reply = providerPayload?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return jsonResponse(502, { error: "O atendente não retornou uma resposta. Tente novamente." });
    }
    return jsonResponse(200, { reply: reply.trim().slice(0, MAX_ASSISTANT_CHARS) });
  };
}

const handleAssistantRequest = createAssistantHandler();

export default async function assistantRoute(request, response) {
  const host = request.headers["x-forwarded-host"] || request.headers.host || "localhost";
  const protocol = request.headers["x-forwarded-proto"] || "https";
  const requestUrl = new URL(request.url || "/api/assistant", `${protocol}://${host}`);
  const headers = new Headers();
  const ignoredRequestHeaders = new Set(["connection", "content-length", "host", "transfer-encoding"]);
  for (const [name, value] of Object.entries(request.headers)) {
    if (typeof value === "string" && !ignoredRequestHeaders.has(name.toLowerCase())) headers.set(name, value);
  }
  const body = ["GET", "HEAD"].includes(request.method) ? undefined :
    typeof request.body === "string" ? request.body : JSON.stringify(request.body ?? {});
  const apiRequest = new Request(requestUrl, { method: request.method, headers, body });
  const forwardedIp = request.headers["x-real-ip"] ||
    (typeof request.headers["x-forwarded-for"] === "string" ? request.headers["x-forwarded-for"].split(",")[0].trim() : "");
  const result = await handleAssistantRequest(apiRequest, {
    clientKey: forwardedIp || request.socket?.remoteAddress || "unknown",
  });
  response.statusCode = result.status;
  result.headers.forEach((value, name) => response.setHeader(name, value));
  response.end(await result.text());
}

export { handleAssistantRequest };
