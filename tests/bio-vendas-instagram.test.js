import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const contents = path => readFileSync(new URL(path, import.meta.url), "utf8");
const INSTAGRAM = "https://www.instagram.com/radarcodeacademy";
const count = (text, sub) => text.split(sub).length - 1;

test("vendas: bio profissional com foto, texto e link do Instagram", () => {
  const page = contents("../vendas.html");
  assert.match(page, /<img class="avatar" src="data:image\/jpeg;base64,[A-Za-z0-9+/=]+" alt="Foto de Lindomar Quintão">/);
  assert.doesNotMatch(page, /<div class="avatar" aria-hidden="true">LQ<\/div>/);
  assert.match(page, /Quem criou o curso/);
  assert.match(page, /Criador da Radar Code Academy e do AtendeAI/);
  assert.match(page, /Profissional de suporte técnico desde 2010/);
  assert.equal(count(page, INSTAGRAM), 2, "link na bio + link no rodapé");
  // Oferta intacta: preço, garantia e botões de compra não mudam.
  assert.match(page, /hotmart\.com\/pt-br\/marketplace\/produtos\/radar-code-academy\/S109152599U/);
  assert.match(page, /pay\.kiwify\.com\.br\/h8vgBbt/);
  assert.match(page, /Garantia de 7 dias/);
});

test("site de notícias: atalho do Instagram no rodapé da home e de noticias", () => {
  const home = contents("../index.html");
  assert.equal(count(home, INSTAGRAM), 1, "só o atalho do rodapé");
  assert.match(home, /<a href="https:\/\/www\.instagram\.com\/radarcodeacademy" target="_blank" rel="noopener" lang="pt-BR">Instagram<\/a>/);
  const noticias = contents("../noticias.html");
  assert.equal(count(noticias, INSTAGRAM), 1, "só o atalho do rodapé");
  assert.match(noticias, /<a href="https:\/\/www\.instagram\.com\/radarcodeacademy" target="_blank" rel="noopener">Instagram<\/a>/);
});
