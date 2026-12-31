import React from "react";
import { createPortal } from "react-dom";
import { radarText, radarCount, getRadarLocale, useRadarLocale, readRequestedLocale, setRadarLocale, carryRadarLocale, markPinnedPortuguese, localizeStory, isBreakingNow, getRadarAccount, useRadarAccount, initRadarAccount } from "./radar-locale.js";
import { CATEGORIES, CATEGORY_LABELS, BRAZIL_REGIONS, REGION_LABELS, WHATSAPP_CHANNEL } from "./data.js";
import { worldCountries, worldFilter } from "../../news-geography.js";
import { bindNavigation } from "../../navigation.js";
import { bindTheme } from "../../theme.js";
import { articlePath } from "../../news-links.js";
import { bindNewsCommunity, bindArticleShare } from "../../news-community.js";

// Página do Radar (noticias.html) em React — porte fiel do noticias.js
// vanilla: feed com filtros por URL, regiões do mundo, idioma, leitor de
// matéria na página, arquivo e comunidade (curtir/comentar/compartilhar).
// Os comportamentos de comunidade usam os mesmos módulos vanilla
// (news-community.js), ligados por refs/effects sobre o DOM do React.

const STEP = 9;
const CATEGORY_LABELS_BY_KEY = CATEGORY_LABELS;
const BRAZIL_REGION_KEYS = BRAZIL_REGIONS;

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

function readSource(source) {
  try {
    if (!source || typeof source.name !== "string" || !source.name.trim() ||
        !/^\d{4}-\d{2}-\d{2}$/.test(source.publishedAt) || !Number.isFinite(Date.parse(source.publishedAt))) return null;
    const url = new URL(source.url);
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.pathname === "/" || !url.hostname.includes(".")) return null;
    return { ...source, url: url.href };
  } catch { return null; }
}

// Validação dos itens (mesma do safe() do noticias.js vanilla).
function safeItem(value) {
  if (!value || !/^[a-f0-9]{16}$/.test(value.id) || typeof value.title !== "string" || !value.title.trim() ||
      typeof value.summary !== "string" || !value.summary.trim() ||
      typeof value.importance !== "string" || !value.importance.trim() ||
      !Object.hasOwn(CATEGORY_LABELS_BY_KEY, value.category) || !["brasil", "mundo"].includes(value.region) ||
      !Number.isFinite(Date.parse(value.publishedAt)) || !Array.isArray(value.sources)) return null;
  const sources = value.sources.map(readSource).filter(Boolean);
  if (!sources.length) return null;
  return { ...value, sources };
}

function readUrlState() {
  if (typeof window === "undefined") return { category: "all", region: "all", isArchive: false, antes: null, legacyId: null };
  const url = new URL(window.location.href);
  const incomingTopic = url.searchParams.get("tema");
  const category = Object.hasOwn(CATEGORY_LABELS_BY_KEY, incomingTopic) ? incomingTopic : "all";
  const incomingRegion = url.searchParams.get("regiao");
  const region = worldFilter(incomingRegion) || Object.hasOwn(REGION_LABELS, incomingRegion) || ["brasil", "mundo"].includes(incomingRegion)
    ? incomingRegion : "all";
  const isArchive = url.searchParams.get("arquivo") === "1";
  const antes = url.searchParams.get("antes");
  const legacyId = url.hash.match(/^#noticia-([a-f0-9]{16})$/)?.[1] || url.searchParams.get("noticia");
  return { category, region, isArchive, antes, legacyId: /^[a-f0-9]{16}$/.test(legacyId ?? "") ? legacyId : null };
}

function articleIdFromPath() {
  if (typeof window === "undefined") return null;
  return window.location.pathname.match(/^\/noticia-([a-f0-9]{16})\.html$/)?.[1] ?? null;
}

// ---------------------------------------------------------------------------
// Bloco de comunidade: o React renderiza o contêiner vazio e o módulo
// vanilla (bindNewsCommunity) preenche e liga curtir/comentar/compartilhar.
// ---------------------------------------------------------------------------
let communityObserver = null;
const communityControls = new Map();

function getCommunityObserver() {
  if (communityObserver) return communityObserver;
  if (typeof IntersectionObserver !== "function") return null;
  communityObserver = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting && !target.closest("[hidden]")) communityControls.get(target)?.show();
      else communityControls.get(target)?.hide();
    }
  });
  return communityObserver;
}

function CommunityBlock({ item, heading = 4 }) {
  const ref = React.useRef(null);
  const account = useRadarAccount();
  const controlsRef = React.useRef(null);
  React.useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const controls = bindNewsCommunity(root, item, heading);
    controlsRef.current = controls;
    communityControls.set(root, controls);
    controls.setAccount(account);
    const observer = getCommunityObserver();
    if (observer) observer.observe(root);
    else queueMicrotask(() => {
      if (root.isConnected && !root.closest("[hidden]")) controls.show();
    });
    return () => {
      observer?.unobserve(root);
      communityControls.delete(root);
    };
    // Re-liga quando a matéria ou o idioma muda (o texto de compartilhar
    // usa título/resumo traduzidos). O id é estável; o objeto muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, item.lang, heading]);
  React.useEffect(() => {
    controlsRef.current?.setAccount(account);
  }, [account]);
  return <div ref={ref} className="brava-community" lang="pt-BR" />;
}

// ---------------------------------------------------------------------------
// Cartão da matéria — mesma marcação do card() vanilla.
// ---------------------------------------------------------------------------
function RadarCard({ item, locale, mounted }) {
  const story = localizeStory(item, locale);
  const t = (key) => radarText(locale, key);
  const breaking = mounted ? isBreakingNow(item) : item.breaking === true;
  const where = item.region === "mundo" ? worldFilter(item.country) : null;
  const country = where ? worldCountries[where.country] : null;
  const place = country
    ? [t(where.country), Object.hasOwn(country.regions, item.worldRegion) ? t(item.worldRegion) : null].filter(Boolean).join(" / ")
    : (item.region === "brasil" && Object.hasOwn(REGION_LABELS, item.brazilRegion) ? t(item.brazilRegion) : t(item.region));
  const date = new Intl.DateTimeFormat(locale, { timeZone: "America/Sao_Paulo", dateStyle: "medium" }).format(new Date(item.publishedAt));
  const notice = story.lang !== locale
    ? <p className="revista-idioma-original">{t("untranslated")}</p>
    : null;
  return (
    <article className="revista-card" data-topic={item.category}>
      <p className="revista-etiquetas">
        {breaking ? <strong className="revista-urgente">{t("breaking")}</strong>
          : item.featured === true ? <strong className="revista-urgente">{t("featured")}</strong> : null}
        <span className="revista-category">{`${t(item.category)} · ${place}`}</span>
      </p>
      <h3 lang={story.lang}>{story.title}</h3>
      <p className="revista-resumo" lang={story.lang}>{story.summary}</p>
      {notice}
      <p className="revista-meta">{`${t("editors")} · `}<time dateTime={item.publishedAt}>{date}</time></p>
      <a href={carryRadarLocale(articlePath(item.id), locale)} data-news-open={item.id} aria-label={`${t("read")}: ${story.title}`}>{`${t("read")} →`}</a>
      <CommunityBlock item={story} heading={4} />
    </article>
  );
}

// ---------------------------------------------------------------------------
// Leitor de matéria na página (portal em #revista-artigo, fora da raiz).
// ---------------------------------------------------------------------------
function RadarArticle({ item, locale, onBack }) {
  const story = localizeStory(item, locale);
  const t = (key) => radarText(locale, key);
  const shareRef = React.useRef(null);
  const titleRef = React.useRef(null);
  const date = new Intl.DateTimeFormat(locale, { timeZone: "America/Sao_Paulo", dateStyle: "medium" }).format(new Date(item.publishedAt));
  React.useEffect(() => {
    if (shareRef.current) bindArticleShare(shareRef.current, story, t);
    titleRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, locale]);
  const notice = story.lang !== locale
    ? <p className="revista-idioma-original">{t("untranslated")}</p>
    : (story.lang === locale && locale !== "pt-BR"
      ? <p className="revista-idioma-original"><a href={`${articlePath(item.id)}?idioma=pt-BR`}>{t("originalInPortuguese")}</a></p>
      : null);
  const source = item.sources[0];
  return (
    <>
      <a href={carryRadarLocale("./noticias.html", locale)} onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onBack();
      }}>{t("back")}</a>
      <header className="revista-artigo-cabecalho">
        <p className="revista-etiquetas">
          {item.breaking ? <strong className="revista-urgente">{t("breaking")}</strong>
            : item.featured === true ? <strong className="revista-urgente">{t("featured")}</strong> : null}
          <span className="revista-category">{t(item.category)}</span>
        </p>
        <h1 lang={story.lang} tabIndex={-1} ref={titleRef}>{story.title}</h1>
        {notice}
        {typeof story.dek === "string" && story.dek.trim() ? <p lang={story.lang} className="revista-linha-fina">{story.dek.trim()}</p> : null}
        <p className="revista-meta">{`${t("editors")} · `}<time dateTime={item.publishedAt}>{date}</time></p>
        <div className="brava-community brava-share-header" ref={shareRef} />
        <p className="revista-origem">{`${t("source")}: `}<a className="revista-link-origem" lang="pt-BR" href={source.url} aria-label={`${t("source")}: ${source.name}`}>{source.name}</a></p>
      </header>
      <h2>{t("happened")}</h2>
      <p lang={story.lang}>{story.summary}</p>
      <h2>{t("matters")}</h2>
      <p lang={story.lang}>{story.importance}</p>
      {item.museInvite ? <InviteCard code={item.museInvite} /> : null}
      <h2>{t("sources")}</h2>
      <ul className="revista-verificacao">
        {item.sources.map((entry) => (
          <li key={entry.url}>
            <a lang="pt-BR" href={entry.url}>{entry.name}</a>
            {" · "}
            <time dateTime={entry.publishedAt}>{new Intl.DateTimeFormat(locale, { timeZone: "UTC", dateStyle: "medium" }).format(new Date(entry.publishedAt))}</time>
          </li>
        ))}
      </ul>
      <CommunityBlock item={story} heading={2} />
    </>
  );
}

function InviteCard({ code }) {
  const [status, setStatus] = React.useState("");
  if (typeof code !== "string" || !/^[A-Z0-9]{6}$/.test(code)) return null;
  return (
    <section className="revista-convite" lang="pt-BR" aria-labelledby="revista-convite-title">
      <h2 id="revista-convite-title">Código de convite do Muse</h2>
      <div className="revista-convite-acoes">
        <code>{code}</code>
        <button type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setStatus("Código copiado.");
          } catch {
            setStatus("Selecione ou copie o código manualmente.");
          }
        }}>Copiar código</button>
      </div>
      <p>No Muse, entre em Configurações e escolha “Resgatar código do convite”. Na versão web, essa opção fica em Geral. O ícone de presente abre a área de convites.</p>
      <p>Se a conta for elegível e o código ainda tiver usos, resgate em até 48 horas após criar a conta. A oferta prevê 1 bilhão de tokens para você e para quem fez a indicação.</p>
      <a href="https://muse.ai/join">Abrir o Muse</a>
      <p className="revista-convite-status" role="status">{status}</p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Feed do Radar.
// ---------------------------------------------------------------------------
const CATEGORY_ORDER = ["politica", "economia", "filosofia", "esportes", "entretenimento", "tech", "ia"];

export function RadarPage({ initialItems = [] }) {
  const locale = useRadarLocale();
  const t = (key) => radarText(locale, key);
  const [items, setItems] = React.useState(() => (initialItems ?? []).map(safeItem).filter(Boolean));
  const [checked, setChecked] = React.useState(null);
  const [archiveCursor, setArchiveCursor] = React.useState(null);
  const [loaded, setLoaded] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [category, setCategory] = React.useState("all");
  const [region, setRegion] = React.useState("all");
  const [limit, setLimit] = React.useState(STEP);
  const [urlApplied, setUrlApplied] = React.useState(false);
  const [reloadToken, setReloadToken] = React.useState(0);
  const [isArchive, setIsArchive] = React.useState(false);
  const [antes, setAntes] = React.useState(null);
  const [article, setArticle] = React.useState(null); // { id, mode: "client" } | null
  const [serverArticle, setServerArticle] = React.useState(false);
  const [embeddedArticle, setEmbeddedArticle] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const listRef = React.useRef(null);
  const lastCardRef = React.useRef(null);

  // Estado inicial da URL (efeito: o SSR não conhece a URL do pedido).
  React.useEffect(() => {
    const state = readUrlState();
    setCategory(state.category);
    setRegion(state.region);
    setIsArchive(state.isArchive);
    setAntes(state.antes);
    setServerArticle(articleIdFromPath() !== null);
    // Matéria servida pelo servidor: o vanilla lia #revista-dados e
    // re-renderizava o artigo no cliente (com compartilhar e comunidade).
    // O React faz o mesmo: limpa o corpo do servidor e abre o artigo.
    const embedded = document.getElementById("revista-dados");
    if (embedded) {
      try {
        const item = safeItem(JSON.parse(embedded.textContent || "null"));
        if (item) {
          document.getElementById("revista-artigo")?.replaceChildren();
          setArticle({ item, mode: "client" });
          setServerArticle(false);
          setEmbeddedArticle(true);
        }
      } catch { /* mantém o corpo do servidor */ }
    }
    setUrlApplied(true);
    setMounted(true);
    // Navegação e tema: o noticias.js vanilla ligava os dois no
    // carregamento; a migração React tirou esse script da página, então o
    // RadarPage religa (o botão de menu ficava escondido sem isso).
    bindNavigation(document, window);
    const themeButton = document.getElementById("revista-tema");
    if (themeButton) {
      const updateThemeLabel = (current) => {
        const loc = getRadarLocale();
        const next = current === "dark" ? "light" : "dark";
        const label = document.getElementById("revista-tema-label");
        if (label) label.textContent = radarText(loc, next);
        themeButton.setAttribute("aria-label", radarText(loc, "theme").replace("{name}", radarText(loc, next).toLocaleLowerCase(loc)));
      };
      const applyTheme = bindTheme(updateThemeLabel, { defaultTheme: "dark" });
      themeButton.addEventListener("click", applyTheme);
      themeButton.hidden = false;
    }
    const rawLocale = new URLSearchParams(window.location.search).get("idioma");
    markPinnedPortuguese(rawLocale === "pt-BR");
    const requested = readRequestedLocale();
    if (requested !== "pt-BR") setRadarLocale(requested, { persist: false });
    initRadarAccount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Carrega a edição (com arquivo/antes quando for o caso). Na matéria
  // servida, a edição é só o item embutido — o vanilla nem buscava o feed.
  React.useEffect(() => {
    if (!urlApplied || embeddedArticle) return undefined;
    let cancelled = false;
    const api = new URL("/api/noticias", window.location.href);
    if (isArchive) {
      api.searchParams.set("arquivo", "1");
      if (antes) api.searchParams.set("antes", antes);
    }
    void (async () => {
      try {
        const response = await fetch(api, { signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error("edição indisponível");
        const data = await response.json();
        if (!Array.isArray(data.items)) throw new Error("edição inválida");
        if (cancelled) return;
        const unique = new Map();
        for (const entry of data.items.map(safeItem).filter(Boolean)) {
          if (!unique.has(entry.id)) unique.set(entry.id, entry);
        }
        const nextItems = [...unique.values()];
        setItems(nextItems);
        setArchiveCursor(isArchive && /^[a-f0-9]{16}$/.test(data.nextBefore ?? "") ? data.nextBefore : null);
        setChecked(Number.isFinite(Date.parse(data.checkedAt)) ? new Date(data.checkedAt) : null);
        setLoaded(true);
        setFailed(false);
        // URLs antigas (#noticia-<id> / ?noticia=<id>): vira o endereço da
        // matéria; fora da edição, o navegador vai para a página dela.
        const state = readUrlState();
        if (state.legacyId) {
          if (unique.has(state.legacyId)) {
            window.history.replaceState(window.history.state, "", carryRadarLocale(articlePath(state.legacyId)));
            setArticle({ id: state.legacyId, mode: "client" });
          } else {
            window.location.replace(carryRadarLocale(articlePath(state.legacyId)));
          }
        }
      } catch {
        if (cancelled) return;
        const state = readUrlState();
        if (state.legacyId) {
          window.location.replace(carryRadarLocale(articlePath(state.legacyId)));
          return;
        }
        setFailed(true);
        setLoaded(true);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlApplied, isArchive, antes, reloadToken, embeddedArticle]);

  // Voltar do navegador reabre/fecha a matéria na página.
  React.useEffect(() => {
    const onPopState = () => {
      const id = articleIdFromPath();
      if (id) {
        setArticle({ id, mode: "client" });
        setServerArticle(false);
      } else {
        setArticle(null);
        const title = document.getElementById("revista-title");
        if (title) title.focus();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Seletor de idioma estático + cromo da página (html lang, textos fora
  // do React, título). O feed em si reage ao estado do idioma.
  React.useEffect(() => {
    const selector = document.getElementById("revista-idioma");
    const wrapper = document.getElementById("idiomas");
    if (wrapper) wrapper.hidden = false;
    if (selector) {
      selector.value = locale;
      const onChange = () => {
        const requested = selector.value;
        markPinnedPortuguese(false);
        if (setRadarLocale(requested)) {
          window.history.replaceState(window.history.state, "", carryRadarLocale(window.location.href));
        }
      };
      selector.addEventListener("change", onChange);
      return () => selector.removeEventListener("change", onChange);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    document.documentElement.lang = locale;
    const code = document.getElementById("revista-idioma-atual");
    if (code) code.textContent = { "pt-BR": "PT", en: "EN", "zh-CN": "中文", ru: "РУ" }[locale];
    const selector = document.getElementById("revista-idioma");
    if (selector && selector.value !== locale) selector.value = locale;
    document.querySelectorAll("#main [data-radar-text]").forEach((el) => {
      if (el.closest("#react-root")) return;
      el.textContent = radarText(locale, el.dataset.radarText);
    });
    document.querySelectorAll("[data-radar-label]").forEach((el) => {
      if (el.closest("#react-root")) return;
      el.setAttribute("aria-label", radarText(locale, el.dataset.radarLabel));
    });
    const nav = document.getElementById("primary-nav");
    if (nav) nav.setAttribute("aria-label", radarText(locale, "menu"));
    const themeLabel = document.getElementById("revista-tema-label");
    const themeButton = document.getElementById("revista-tema");
    if (themeLabel && themeButton) {
      const next = radarText(locale, document.documentElement.dataset.theme === "dark" ? "light" : "dark");
      themeLabel.textContent = next;
      themeButton.setAttribute("aria-label", radarText(locale, "theme").replace("{name}", next.toLocaleLowerCase(locale)));
    }
    if (!article) document.title = radarText(locale, "title");
  }, [locale, article]);

  // Artigo na página: mostra #revista-artigo e esconde o feed (#revista-home
  // é o div do React; na matéria servida pelo servidor, ele já vem escondido
  // pelo render do servidor e o React só mantém escondido).
  React.useEffect(() => {
    const el = document.getElementById("revista-artigo");
    if (el) el.hidden = !(article || serverArticle);
  }, [article, serverArticle]);

  const world = worldFilter(region);
  const worldCountry = world ? worldCountries[world.country] : null;
  const filtered = items.filter((item) =>
    (category === "all" || category === item.category) &&
    (region === "all" || region === item.region ||
      (item.region === "brasil" && BRAZIL_REGION_KEYS.includes(region) && region === item.brazilRegion) ||
      (world && item.region === "mundo" && item.country === world.country && (!world.worldRegion || world.worldRegion === item.worldRegion))));
  const shown = filtered.slice(0, limit);
  const place = Object.hasOwn(REGION_LABELS, region) && BRAZIL_REGION_KEYS.includes(region) ? radarText(locale, region) : null;
  const feedTitle = worldCountry
    ? (locale === "pt-BR" ? `Notícias ${worldCountry.place}` : radarText(locale, "regionTitle").replace("{place}", radarText(locale, world.country))) +
      (world.worldRegion ? ` · ${radarText(locale, world.worldRegion)}` : "")
    : place
      ? (locale === "pt-BR" ? `Notícias do ${place}` : radarText(locale, "regionTitle").replace("{place}", place))
      : region === "mundo" ? t("worldTitle") : t("latest");
  const timeFormat = new Intl.DateTimeFormat(locale, { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  const status = !loaded
    ? t("pending")
    : failed
      ? t("failed")
      : (filtered.length ? radarCount(locale, filtered.length) : t("empty")) +
        (checked ? ` ${t("dateNote").replace("{date}", timeFormat.format(checked))}` : "");
  // A matéria aberta do feed vem só com o id (busca na edição carregada);
  // a matéria servida pelo servidor carrega o item embutido (#revista-dados),
  // porque o feed nem é buscado nessa página.
  const articleItem = article
    ? (article.item ?? items.find((entry) => entry.id === article.id) ?? null)
    : null;

  const openArticle = (id) => {
    lastCardRef.current = id;
    window.history.pushState({ radarList: true }, "", carryRadarLocale(articlePath(id)));
    setArticle({ id, mode: "client" });
  };
  const closeArticle = () => {
    if (window.history.state?.radarList) {
      window.history.back();
    } else {
      window.location.assign(carryRadarLocale("./noticias.html"));
    }
    setArticle(null);
  };

  React.useEffect(() => {
    if (articleItem) document.title = `${localizeStory(articleItem, locale).title} · Radar em Foco`;
  }, [article, articleItem, locale]);

  const archiveOlderHref = (() => {
    if (!isArchive || !archiveCursor) return null;
    const next = new URL(carryRadarLocale(`./noticias.html?arquivo=1&antes=${archiveCursor}`), window.location.href);
    if (category !== "all") next.searchParams.set("tema", category);
    if (region !== "all") next.searchParams.set("regiao", region);
    return next.pathname + next.search;
  })();

  const articlePortal = article && article.mode === "client" && !serverArticle
    ? createPortal(
      articleItem
        ? <RadarArticle item={articleItem} locale={locale} onBack={closeArticle} />
        : <>
          <a href={carryRadarLocale("./noticias.html", locale)} onClick={(event) => { event.preventDefault(); closeArticle(); }}>{t("back")}</a>
          <h1 tabIndex={-1}>{t("notFound")}</h1>
          <p>{t("returnRadar")}</p>
        </>,
      document.getElementById("revista-artigo"),
    )
    : null;

  return (
    <>
      <div id="revista-home" hidden={article !== null || serverArticle}>
        <section className="revista-hero react-hero" aria-labelledby="revista-title">
          <div>
            <p className="carreira-eyebrow" data-radar-text="eyebrow">{t("eyebrow")}</p>
            <h1 id="revista-title" tabIndex={-1}>Radar <span>em Foco</span></h1>
            <p data-radar-text="intro">{t("intro")}</p>
            <p className="revista-edicao"><span aria-hidden="true"></span> <span className="revista-edicao-text" data-radar-text="edition">{t("edition")}</span></p>
            <div className="carreira-actions">
              <a className="carreira-button radar-whatsapp" href={WHATSAPP_CHANNEL} target="_blank" rel="noopener noreferrer"><span aria-hidden="true" data-brava-emoji="💬" /><span data-radar-text="whatsapp">{t("whatsapp")}</span> <span aria-hidden="true">↗</span></a>
              <a className="carreira-button" href="./radar-esporte.html#mundial"><span aria-hidden="true" data-brava-emoji="⚽" /><span data-radar-text="fifaEvents">{t("fifaEvents")}</span></a>
            </div>
          </div>
          <div className="revista-hero-radar radar-display" aria-hidden="true"><div className="radar-dial" /></div>
        </section>
        <section className="revista-feed" aria-labelledby="revista-feed-title">
          <nav className="revista-pracas" aria-label={t("brazilBy")} id="regioes">
            <p data-radar-text="brazilBy">{t("brazilBy")}</p>
            <div>
              {BRAZIL_REGION_KEYS.map((r) => (
                <a key={r} href={carryRadarLocale(`./noticias.html?regiao=${r}#regioes`, locale)} data-praca={r} data-radar-text={r} aria-current={region === r ? "page" : undefined}><span aria-hidden="true" data-brava-emoji="🌐" />{t(r)}</a>
              ))}
            </div>
          </nav>
          <nav className="revista-pracas revista-mundo" aria-labelledby="revista-mundo-title" id="mundo">
            <p id="revista-mundo-title" data-radar-text="worldBy">{t("worldBy")}</p>
            <div>
              <a href={carryRadarLocale("./noticias.html?regiao=mundo#mundo", locale)} data-praca="mundo" data-radar-text="allWorld" aria-current={region === "mundo" ? "page" : undefined}><span aria-hidden="true" data-brava-emoji="🌐" />{t("allWorld")}</a>
              <a href={carryRadarLocale("./noticias.html?regiao=china#mundo", locale)} data-praca="china" data-radar-text="china" aria-current={region === "china" ? "page" : undefined}><span aria-hidden="true" data-brava-emoji="🌐" />{t("china")}</a>
              <a href={carryRadarLocale("./noticias.html?regiao=russia#mundo", locale)} data-praca="russia" data-radar-text="russia" aria-current={region === "russia" ? "page" : undefined}><span aria-hidden="true" data-brava-emoji="🌐" />{t("russia")}</a>
              <a href={carryRadarLocale("./noticias.html?regiao=eua#mundo", locale)} data-praca="eua" data-radar-text="eua" aria-current={region === "eua" ? "page" : undefined}><span aria-hidden="true" data-brava-emoji="🌐" />{t("eua")}</a>
            </div>
            <div className="revista-mundo-regioes" id="revista-mundo-regioes" hidden={!world}>
              {world && worldCountry ? (
                <>
                  <p>{locale === "pt-BR" ? `Regiões ${worldCountry.place}` : t("regionsOf").replace("{place}", t(world.country))}</p>
                  {Object.keys(worldCountry.regions).map((key) => (
                    <a key={key} href={carryRadarLocale(`./noticias.html?regiao=${world.country}-${key}#mundo`, locale)} data-praca={`${world.country}-${key}`}><span aria-hidden="true" data-brava-emoji="🌐" />{t(key)}</a>
                  ))}
                </>
              ) : null}
            </div>
          </nav>
          <h2 id="revista-feed-title">{feedTitle}</h2>
          <div className="revista-filtros" id="revista-filtros">
            <label className="revista-filtro"><span data-radar-text="topic">{t("topic")}</span>
              <select id="revista-filtro" value={category} onChange={(e) => { setCategory(e.target.value); setLimit(STEP); }}>
                <option value="all" data-radar-text="allTopics">{t("allTopics")}</option>
                {CATEGORY_ORDER.map((c) => (<option key={c} value={c} data-radar-text={c}>{t(c)}</option>))}
              </select>
            </label>
            <label className="revista-filtro"><span data-radar-text="regionLabel">{t("regionLabel")}</span>
              <select id="revista-regiao" value={region} onChange={(e) => {
                const next = e.target.value;
                const url = new URL(window.location.href);
                if (next !== "all") url.searchParams.set("regiao", next);
                else url.searchParams.delete("regiao");
                window.history.replaceState(window.history.state, "", url);
                setRegion(next);
                setLimit(STEP);
              }}>
                <option value="all" data-radar-text="allRegions">{t("allRegions")}</option>
                <option value="brasil" data-radar-text="brasil">{t("brasil")}</option>
                <option value="mundo" data-radar-text="mundo">{t("mundo")}</option>
                {BRAZIL_REGION_KEYS.map((r) => (<option key={r} value={r} data-radar-text={r}>{t(r)}</option>))}
                {Object.entries(worldCountries).map(([countryKey, country]) => (
                  <optgroup key={countryKey} label={t(countryKey)} data-country={countryKey}>
                    <option value={countryKey} data-world-country={countryKey}>{`${t(countryKey)} · ${t("allRegions")}`}</option>
                    {Object.keys(country.regions).map((sub) => (
                      <option key={sub} value={`${countryKey}-${sub}`} data-world-country={countryKey} data-world-region={sub}>{t(sub)}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>
          <p id="revista-status" role="status" aria-live="polite">{status}</p>
          {failed ? <button type="button" id="revista-tentar" data-radar-text="retry" onClick={() => {
            setFailed(false);
            setReloadToken((v) => v + 1);
          }}>{t("retry")}</button> : null}
          <div id="revista-lista" className="revista-grid" ref={listRef} onClick={(event) => {
            const link = event.target.closest("a[data-news-open]");
            if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            openArticle(link.dataset.newsOpen);
          }}>
            {shown.map((item) => (<RadarCard key={item.id} item={item} locale={locale} mounted={mounted} />))}
          </div>
          {filtered.length > limit ? (
            <button type="button" id="revista-mais" data-more data-radar-text="more" onClick={() => {
              const previous = listRef.current?.children.length ?? 0;
              setLimit((v) => v + STEP);
              requestAnimationFrame(() => {
                listRef.current?.children[previous]?.querySelector("a")?.focus();
              });
            }}><span aria-hidden="true" data-brava-emoji="➕" />{t("more")}</button>
          ) : null}
          <nav aria-label={t("archive")} data-radar-label="archive" className="carreira-actions">
            <a className="carreira-button" id="revista-arquivo" href={carryRadarLocale(isArchive ? "./noticias.html" : "./noticias.html?arquivo=1", locale)} data-radar-text={isArchive ? "latest" : "archive"}><span aria-hidden="true" data-brava-emoji="📰" />{t(isArchive ? "latest" : "archive")}</a>
            {archiveOlderHref ? <a className="carreira-button" id="revista-arquivo-mais" href={archiveOlderHref} data-radar-text="older"><span aria-hidden="true" data-brava-emoji="📰" />{t("older")}</a> : null}
          </nav>
          <noscript><p>Ative o JavaScript para ler a edição atual. O Radar em Foco não republica manchetes, textos ou imagens de terceiros.</p></noscript>
        </section>
        <details className="revista-idiomas-ajuda" id="revista-idiomas-ajuda">
          <summary data-radar-text="browserTitle">{t("browserTitle")}</summary>
          <p id="revista-idioma-ajuda" data-radar-text="scope">{t("scope")}</p>
          <p data-radar-text="browserHelp">{t("browserHelp")}</p>
        </details>
        <aside className="revista-canais" aria-labelledby="revista-canais-title">
          <h2 id="revista-canais-title" data-radar-text="channels">{t("channels")}</h2>
          <a href="#radio-brava"><span aria-hidden="true" data-brava-emoji="📻" /><span data-radar-text="listen">{t("listen")}</span></a>
          <div><a className="carreira-button radar-whatsapp" href={WHATSAPP_CHANNEL} target="_blank" rel="noopener noreferrer"><span aria-hidden="true" data-brava-emoji="💬" /><span data-radar-text="whatsapp">{t("whatsapp")}</span> <span aria-hidden="true">↗</span></a></div>
        </aside>
        <aside className="revista-fontes" aria-labelledby="revista-fontes-title">
          <h2 id="revista-fontes-title" data-radar-text="about">{t("about")}</h2>
          <p data-radar-text="policy">{t("policy")}</p>
        </aside>
      </div>
      {articlePortal}
    </>
  );
}
