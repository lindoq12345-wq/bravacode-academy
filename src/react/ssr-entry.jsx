import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PAGES } from "./pages.jsx";
import { fetchNews } from "../../noticias-feed.js";

// Ponto de entrada do SSR (executado pelo scripts/build-react.mjs).
// Gera o HTML inicial de cada página React a partir dos dados editoriais
// locais — sem rede, sem segredos.
export function renderAll() {
  const news = fetchNews();
  const initialItems = news.items ?? [];
  const sports = initialItems.filter((item) => item.category === "esportes");
  const out = {};
  out.radar = renderToStaticMarkup(<PAGES.radar initialItems={initialItems} />);
  out.esporte = renderToStaticMarkup(<PAGES.esporte initialItems={sports} />);
  out.tv = renderToStaticMarkup(<PAGES.tv />);
  out.vagas = renderToStaticMarkup(<PAGES.vagas initialJobs={[]} />);
  out.atendeai = renderToStaticMarkup(<PAGES.atendeai />);
  out.home = renderToStaticMarkup(<PAGES.home initialItems={initialItems} />);
  return out;
}
