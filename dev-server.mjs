import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
const root = new URL("./", import.meta.url);
const port = Number(process.env.BRAVACODE_PORT || 3001);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".md": "text/plain; charset=utf-8",
};
const workerPolicy = "default-src 'none'; script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'; connect-src https://cdn.jsdelivr.net";
const privateFiles = new Set(["package.json", "package-lock.json"]);

createServer(async (request, response) => {
  response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  const path = new URL(request.url, "http://127.0.0.1").pathname;
  response.setHeader("Cross-Origin-Embedder-Policy", path === "/estudar.html" ? "unsafe-none" : "require-corp");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  const name = path === "/" ? "index.html" : path.slice(1);
  const type = mime[extname(name)];
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name) || !type || privateFiles.has(name) || name.endsWith(".test.js")) {
    response.writeHead(404).end("Arquivo não encontrado.");
    return;
  }
  try {
    const file = await readFile(fileURLToPath(new URL(name, root)));
    if (name === "python-worker.js") response.setHeader("Content-Security-Policy", workerPolicy);
    response.writeHead(200, { "Content-Type": type, "Content-Length": file.length });
    response.end(request.method === "HEAD" ? undefined : file);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" ? 404 : 500).end("Arquivo indisponível.");
  }
}).listen(port, "127.0.0.1", () => console.log("BravaCode Academy em http://127.0.0.1:" + port));
