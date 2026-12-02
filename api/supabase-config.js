import { publicRuntimeConfig } from "../runtime-config.js";

export default function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");

  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).end();
    return;
  }

  try {
    response.status(200).json(publicRuntimeConfig(process.env));
  } catch {
    response.status(500).json({ error: "Configuração pública do Supabase inválida." });
  }
}
