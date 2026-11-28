import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { readTerminalInput, writeTerminalInput } from "./python-stdin.js";

test("terminal compartilha Unicode, entrada vazia e fim de arquivo", () => {
  const buffer = new SharedArrayBuffer(4104);
  for (const value of ["Ágata", "", null]) {
    const read = readTerminalInput(buffer, () => assert.equal(writeTerminalInput(buffer, value), true));
    assert.equal(read, value);
  }
  assert.equal(writeTerminalInput(buffer, "á".repeat(2049)), false);
});

test("cache offline inclui as dependências locais com a mesma versão importada", async () => {
  const base = new URL("./", import.meta.url);
  const script = await readFile(new URL("service-worker.js", base), "utf8");
  const assetList = script.split('self.addEventListener("install"')[0];
  const assets = new Set([...assetList.matchAll(/"(\.\/[^"]+)"/g)].map(match => match[1]));
  for (const asset of assets) {
    if (!asset.endsWith(".js") && !asset.includes(".js?")) continue;
    const source = await readFile(new URL(asset, base), "utf8");
    const imports = source.matchAll(/(?:import\s+(?:[^;\n]+?\s+from\s+)?|new URL\()["'](\.\/[^"']+\.js(?:\?[^"']*)?)["']/g);
    for (const [, dependency] of imports) {
      assert.ok(assets.has(dependency), asset + " precisa incluir no cache " + dependency);
    }
  }
});
