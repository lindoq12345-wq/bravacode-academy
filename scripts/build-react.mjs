/**
 * Build dos artefatos React: bundle do cliente (esbuild) + HTML inicial
 * (SSR) de cada página migrada. Chamado pelo build.mjs antes de copiar
 * os arquivos públicos para dist/.
 */
import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = fileURLToPath(new URL("../", import.meta.url));
const outDir = path.join(root, ".react-ssr");

export async function buildReact() {
  await build({
    entryPoints: [path.join(root, "src/react/client.jsx")],
    bundle: true,
    minify: true,
    format: "esm",
    target: "es2020",
    outfile: path.join(root, "react-bundle.js"),
    logLevel: "info",
  });

  await build({
    entryPoints: [path.join(root, "src/react/ssr-entry.jsx")],
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node22",
    outfile: path.join(root, ".react-ssr-entry.cjs"),
    logLevel: "silent",
  });

  const { renderAllWithInitial } = createRequire(import.meta.url)(path.join(root, ".react-ssr-entry.cjs"));
  const { fragments, initial } = renderAllWithInitial();
  await mkdir(outDir, { recursive: true });
  for (const [page, html] of Object.entries(fragments)) {
    await writeFile(path.join(outDir, `${page}.html`), html, "utf8");
  }
  console.log(`React SSR gerado para: ${Object.keys(fragments).join(", ")}.`);
  return { fragments, initial };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildReact();
}
