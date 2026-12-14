import React from "react";
// renderToString (não renderToStaticMarkup): o site HIDRATA no cliente, e
// o React precisa dos separadores <!-- --> entre nós de texto adjacentes
// para casar o DOM do servidor com o do cliente — sem eles, a hidratação
// falha com erro #418 (ex.: "Todos" no cliente vs "Todos · 13" no servidor).
import { renderToString } from "react-dom/server";
import { PAGES } from "./pages.jsx";
import { fetchNews } from "../../noticias-feed.js";

// Ponto de entrada do SSR (executado pelo scripts/build-react.mjs).
// Gera o HTML inicial de cada página React a partir dos dados editoriais
// locais — sem rede, sem segredos.
function loadInitialData() {
  const news = fetchNews();
  const initialItems = news.items ?? [];
  const sports = initialItems.filter((item) => item.category === "esportes");
  return { initialItems, sports };
}

export function renderAll() {
  const { fragments } = renderAllWithInitial();
  return fragments;
}

// HTML inicial + props iniciais, calculados a partir de UMA única leitura
// dos dados — o cliente precisa hidratar com exatamente os mesmos dados
// que o SSR renderizou, senão o React acusa erro de hidratação (#418).
export function renderAllWithInitial() {
  const { initialItems, sports } = loadInitialData();
  const initial = {
    radar: { initialItems },
    esporte: { initialItems: sports },
    tv: {},
    vagas: { initialJobs: [] },
    atendeai: {},
    atendeaidocs: {},
    home: { initialItems },
  };
  const fragments = {
    radar: renderToString(<PAGES.radar initialItems={initialItems} />),
    esporte: renderToString(<PAGES.esporte initialItems={sports} />),
    tv: renderToString(<PAGES.tv />),
    vagas: renderToString(<PAGES.vagas initialJobs={[]} />),
    atendeai: renderToString(<PAGES.atendeai />),
    atendeaidocs: renderToString(<PAGES.atendeaidocs />),
    home: renderToString(<PAGES.home initialItems={initialItems} />),
  };
  return { fragments, initial };
}
