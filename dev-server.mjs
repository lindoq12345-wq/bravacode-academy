import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { publicCertificateKey } from "./certificado-assinado.js";
import { publicPixConfig } from "./pix-config.js";
import articleHandler from "./api/noticia.js";
import radioHandler from "./api/radio-radar.js";
import youtubeLiveHandler from "./api/youtube-live.js";
import { readNews, NEWS_CACHE } from "./noticias-feed.js";
import { fetchVagas, VAGAS_CACHE_CONTROL } from "./vagas-feed.js";
import { publicRuntimeConfig } from "./runtime-config.js";
const root = new URL("./", import.meta.url);
const staticRoot = process.env.BRAVACODE_SERVE_BUILD === "1" ? new URL("./dist/", root) : root;
try {
  process.loadEnvFile(fileURLToPath(new URL("./.env", root)));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const port = Number(process.env.BRAVACODE_PORT || 3001);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};
const workerPolicy = "default-src 'none'; script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'; connect-src https://cdn.jsdelivr.net";
const privateFiles = new Set(["package.json", "package-lock.json"]);

createServer(async (request, response) => {
  response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  const path = new URL(request.url, "http://127.0.0.1").pathname;
  response.setHeader("Cross-Origin-Embedder-Policy", ["/estudar.html", "/radar-esporte.html", "/noticias.html", "/bravatv.html"].includes(path) ? "unsafe-none" : "require-corp");
  if (path === "/radar-esporte.html") response.setHeader("Content-Security-Policy", "frame-src https://football-mania.com https://www.youtube-nocookie.com; connect-src 'self' https://sportscore.com");
  if (path === "/bravatv.html") response.setHeader("Content-Security-Policy", "frame-src https://www.youtube-nocookie.com; img-src 'self' https://i.ytimg.com data:; connect-src 'self'");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  if (path === "/api/certificado-chave") {
    response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    response.end(request.method === "HEAD" ? undefined : JSON.stringify({ publicKey: publicCertificateKey(process.env) }));
    return;
  }
  if (path === "/api/pix-config") {
    response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    response.end(request.method === "HEAD" ? undefined : JSON.stringify(publicPixConfig(process.env)));
    return;
  }
  const articleId = /^\/noticia-([a-f0-9]{16})\.html$/.exec(path)?.[1];
  const coverId = /^\/capa-([a-f0-9]{16})-[a-f0-9]{10}\.png$/.exec(path)?.[1];
  if (articleId || coverId) {
    request.query = { id: articleId || coverId, capa: coverId ? '1' : undefined, idioma: new URL(request.url, 'http://localhost').searchParams.get('idioma') };
    await articleHandler(request, response);
    return;
  }
  if (path === "/api/radio-radar") {
    await radioHandler(request,response);
    return;
  }
  if (path === "/api/youtube-live") {
    await youtubeLiveHandler(request, response);
    return;
  }
  if (path === "/api/noticias") {
    const body = readNews(new URL(request.url, 'http://localhost').searchParams);
    if (!body) {
      response.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      response.end(request.method === "HEAD" ? undefined : JSON.stringify({ items: [], error: "Página do arquivo não encontrada." }));
      return;
    }
    response.writeHead(body.sources.some(source => source.ok) ? 200 : 503, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": body.sources.every(source => source.ok) ? NEWS_CACHE : "no-store",
    });
    response.end(request.method === "HEAD" ? undefined : JSON.stringify(body));
    return;
  }
  if (path === "/api/vagas-tech") {
    try {
      const body = await fetchVagas();
      const available = body.sources.some(source => source.ok);
      response.writeHead(available ? 200 : 503, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": body.sources.every(source => source.ok) ? VAGAS_CACHE_CONTROL : "no-store",
      });
      response.end(request.method === "HEAD" ? undefined : JSON.stringify(body));
    } catch {
      response.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
      response.end(request.method === "HEAD" ? undefined : JSON.stringify({ error: "Vagas indisponíveis agora." }));
    }
    return;
  }
  if (path === "/api/supabase-config") {
    try {
      const body = JSON.stringify(publicRuntimeConfig(process.env));
      response.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "X-Content-Type-Options": "nosniff" });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch {
      response.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      response.end(request.method === "HEAD" ? undefined : JSON.stringify({ error: "Configuração pública do Supabase inválida." }));
    }
    return;
  }
  const name = path === "/" ? "index.html" : path.slice(1);
  const type = mime[extname(name)];
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name) || !type || privateFiles.has(name) || name.endsWith(".test.js")) {
    response.writeHead(404).end("Arquivo não encontrado.");
    return;
  }
  try {
    const file = await readFile(fileURLToPath(new URL(name, staticRoot)));
    if (name === "python-worker.js") response.setHeader("Content-Security-Policy", workerPolicy);
    response.writeHead(200, { "Content-Type": type, "Content-Length": file.length });
    response.end(request.method === "HEAD" ? undefined : file);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" ? 404 : 500).end("Arquivo indisponível.");
  }
}).listen(port, "127.0.0.1", () => console.log("BravaCode Academy em http://127.0.0.1:" + port));
