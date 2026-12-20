import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { PAGES } from "./pages.jsx";
import { bindTheme } from "../../theme.js";
import { initSwarmCursores } from "../../swarm-cursores.js";
// O enxame de cursores é montado aqui e no brava-motion.js; a segunda
// chamada não faz nada (a trava vive no window). Cobre todas as páginas.
initSwarmCursores();

// Os botões de tema dessas páginas eram ligados pelos scripts vanilla
// substituídos pelo React; o React assume essa ligação.
// #revista-tema NÃO entra aqui: o RadarPage liga esse botão com o rótulo
// no idioma do Radar (bindTheme duplicado alternava o tema duas vezes e
// o clique não mudava nada).
const THEME_BUTTONS = [
  ["demo-tema", "demo-tema-label"],
  ["vagas-theme", null],
];
for (const [buttonId, labelId] of THEME_BUTTONS) {
  const button = document.getElementById(buttonId);
  if (!button) continue;
  const label = labelId ? document.getElementById(labelId) : null;
  const toggle = bindTheme((value) => {
    const text = value === "dark" ? "Tema claro" : "Tema escuro";
    if (label) label.textContent = text;
    else button.textContent = text;
  });
  button.hidden = false;
  button.addEventListener("click", toggle);
}

// Hidrata o HTML gerado no build (SSR); se não houver SSR, renderiza do zero.
const root = document.getElementById("react-root");
if (root) {
  const page = root.dataset.page;
  const Page = PAGES[page];
  if (Page) {
    const initial = window.__REACT_INITIAL__ ?? {};
    const element = <Page {...initial} />;
    if (root.dataset.ssr === "1") {
      hydrateRoot(root, element);
    } else {
      createRoot(root).render(element);
    }
  }
}
