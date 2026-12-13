import React from "react";
import {
  NewsCard,
  DashboardStats,
  FilosofiaCard,
  TvChannelCard,
  TvFilters,
  VagasCard,
  AtendeAiChat,
} from "./components.jsx";
import { CATEGORIES, CATEGORY_LABELS, BRAZIL_REGIONS, REGION_LABELS, TV_CHANNELS, WHATSAPP_CHANNEL, validateJobLink } from "./data.js";
import { RadarPage } from "./radar-page.jsx";
import { worldCountries, worldLocation } from "../../news-geography.js";
import { articlePath } from "../../news-links.js";

// Páginas React. O SSR (scripts/build-react.mjs) renderiza cada página com
// os dados iniciais; no navegador o React hidrata e atualiza via /api/*.

const STEP = 9;

function useNewsFeed(initialItems) {
  const [items, setItems] = React.useState(initialItems ?? []);
  const [status, setStatus] = React.useState("");
  const [failed, setFailed] = React.useState(false);
  const load = React.useCallback(async () => {
    setFailed(false);
    setStatus("Carregando notícias…");
    try {
      const response = await fetch("./api/noticias", { signal: AbortSignal.timeout(12000) });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.items)) throw new Error("feed");
      setItems(data.items);
      setStatus("");
    } catch {
      setFailed(true);
      setStatus("Não foi possível carregar as notícias agora.");
    }
  }, []);
  React.useEffect(() => { void load(); }, [load]);
  return { items, status, failed, load };
}

function filterNews(items, category, region) {
  return items.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (region === "all") return true;
    if (region === "brasil") return item.region === "brasil";
    if (region === "mundo") return item.region === "mundo";
    if (BRAZIL_REGIONS.includes(region)) return item.region === "brasil" && item.brazilRegion === region;
    return true;
  });
}

export function EsportePage({ initialItems = [] }) {
  const { items, status, failed, load } = useNewsFeed(initialItems);
  // Idioma do Radar (mesma regra de radar-idiomas.js: ?idioma=, depois o
  // salvo em localStorage, senão pt-BR). Começa em pt-BR nos dois lados
  // (SSR e hidratação) e só muda depois de montar, para não quebrar a
  // hidratação quando o leitor tem outro idioma salvo.
  const [locale, setLocale] = React.useState("pt-BR");
  const [edition, setEdition] = React.useState("esportes");
  const [region, setRegion] = React.useState("all");
  React.useEffect(() => {
    try {
      const requested = new URLSearchParams(window.location.search).get("idioma");
      const codes = ["pt-BR", "en", "zh-CN", "ru"];
      if (codes.includes(requested)) { setLocale(requested); return; }
      const saved = JSON.parse(window.localStorage.getItem("bravacode.locale"));
      if (codes.includes(saved)) setLocale(saved);
    } catch { /* Sem idioma salvo: fica pt-BR. */ }
  }, []);
  // Mesma normalização do radar-esporte-noticias.js vanilla: só itens
  // válidos (id de 16 hex, título e data), sem duplicar, mais recentes
  // primeiro. Itens com id em slug (ex.: matérias novas de IA) não têm
  // página de artigo nesse formato e ficam fora desta seção, como antes.
  const normalized = React.useMemo(() => {
    const unique = new Map();
    for (const item of items ?? []) {
      if (!/^[a-f0-9]{16}$/.test(item?.id ?? "") ||
          typeof item.title !== "string" || !item.title.trim() ||
          !Number.isFinite(Date.parse(item.publishedAt))) continue;
      if (!unique.has(item.id)) unique.set(item.id, item);
    }
    return [...unique.values()].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  }, [items]);
  const matchesRegion = (item) => {
    if (region === "all") return true;
    if (region === "brasil" || region === "mundo") return item.region === region;
    return item.region === "mundo" && worldLocation(item.country, item.worldRegion)?.country === region;
  };
  const featured = normalized
    .filter((item) => (edition === "all" || item.category === "esportes") && matchesRegion(item))
    .slice(0, 6);
  // Textos de status idênticos aos do vanilla (radar-esporte-noticias.js).
  const regionLabel = { all: "Todas", brasil: "Brasil", mundo: "Mundo", china: "China", russia: "Rússia", eua: "EUA" }[region];
  const loading = status === "Carregando notícias…";
  let feedStatus;
  if (loading && !featured.length) feedStatus = "Carregando as notícias do esporte…";
  else if (failed && !items.length) feedStatus = "Não foi possível carregar as notícias agora. Consulte o Radar Brava.";
  else if (edition === "all") {
    feedStatus = !featured.length ? "Nenhuma notícia para este filtro."
      : failed ? "Mostrando a última edição disponível."
      : "Leia o resumo aqui sem parar a Rádio ou a TV.";
  } else {
    feedStatus = !featured.length
      ? region === "all" ? "Nenhuma notícia de esporte na edição atual." : `Nenhuma notícia de esporte para ${regionLabel} na edição atual.`
      : failed ? "Exibindo notícias da última consulta. Não foi possível atualizar."
      : region === "all" ? "As matérias mais recentes da editoria de esportes." : `Notícias de esporte: ${regionLabel}.`;
  }
  return (
    <section id="noticias-esporte" className="sports-section sports-live-panel sports-catalog" aria-labelledby="sports-news-title">
      <div className="sports-section-heading">
        <div><p className="sports-eyebrow">REDAÇÃO RADAR EM FOCO</p><h2 id="sports-news-title">Notícias do esporte</h2></div>
        <a href="./noticias.html?tema=esportes">Mais notícias de esporte</a>
        <a href="./noticias.html?tema=esportes#idiomas">Idiomas das notícias no Radar em Foco</a>
      </div>
      <div id="sports-news-editions" className="sports-news-filters sports-news-filter-list" role="group" aria-label="Editorias sem sair do Esporte">
        <button type="button" data-radar-edition="esportes" aria-pressed={edition === "esportes"} onClick={() => setEdition("esportes")}>Esportes</button>
        <button type="button" data-radar-edition="all" aria-pressed={edition === "all"} onClick={() => setEdition("all")}>Todas as editorias</button>
      </div>
      <fieldset id="sports-news-filters" className="sports-news-filters">
        <legend>Filtrar notícias por local</legend>
        <div className="sports-news-filter-list">
          {[["all", "Todas"], ["brasil", "Brasil"], ["mundo", "Mundo"], ["china", "China"], ["russia", "Rússia"], ["eua", "EUA"]].map(([value, label]) => (
            <button key={value} type="button" data-sports-region={value} aria-pressed={region === value} onClick={() => setRegion(value)}>{label}</button>
          ))}
        </div>
      </fieldset>
      <p id="sports-news-status" className="sports-feed-intro" role="status" aria-live="polite">{feedStatus}</p>
      {failed && items.length ? <button type="button" onClick={() => void load()}>Tentar novamente</button> : null}
      <ul id="sports-news-list" className="sports-game-list sports-news-list" aria-labelledby="sports-news-title">
        {featured.map((item) => (<SportsNewsCard key={item.id} item={item} locale={locale} edition={edition} />))}
      </ul>
    </section>
  );
}

// Cartão de notícia do esporte — mesma marcação do radar-esporte-noticias.js
// vanilla (meta com local, h3/a com lang, dek com lang, "Ler sem sair" só
// na edição "Todas as editorias"). Tradução: usa a tradução embutida do
// item quando existe (regra de displayRadarStory); sem ela, pt-BR.
// Nenhum item de esporte depende hoje das traduções curadas externas.
function SportsNewsCard({ item, locale, edition }) {
  const translated = item.translations?.[locale];
  const story = translated && typeof translated.title === "string" && translated.title.trim()
    ? { ...item, ...translated, lang: locale }
    : { ...item, lang: "pt-BR" };
  const area = sportsPlace(item);
  const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "America/Sao_Paulo" }).format(new Date(item.publishedAt));
  const href = articlePath(item.id) + (story.lang !== "pt-BR" ? `?idioma=${encodeURIComponent(story.lang)}` : "");
  return (
    <li className="sports-live-card sports-news-card">
      <p className="sports-match-meta">{area ? `${area} · ` : ""}<time dateTime={item.publishedAt}>{date}</time></p>
      <h3 lang={story.lang}><a href={href}{...(edition === "all" ? { target: "_blank", rel: "noopener", title: "Abrir matéria completa em nova aba" } : {})}>{story.title}</a></h3>
      {typeof story.dek === "string" && story.dek.trim() ? <p lang={story.lang}>{story.dek.trim()}</p> : null}
      {edition === "all" && typeof story.summary === "string" && story.summary.trim() ? (
        <details><summary>Ler sem sair</summary><p>{story.summary.trim()}</p></details>
      ) : null}
    </li>
  );
}

function sportsPlace(item) {
  if (item.region === "brasil") return "Brasil";
  if (item.region !== "mundo") return "";
  const location = worldLocation(item.country, item.worldRegion);
  if (!location) return "Mundo";
  const country = worldCountries[location.country];
  return location.worldRegion ? `${country.name} / ${country.regions[location.worldRegion]}` : country.name;
}

export function TvPage() {
  const counts = { todos: TV_CHANNELS.length };
  for (const channel of TV_CHANNELS) counts[channel.category] = (counts[channel.category] ?? 0) + 1;
  return (
    <>
      <TvFilters counts={counts} />
      <div id="bravatv-grade" className="bravatv-grade">
        {TV_CHANNELS.map((channel) => (<TvChannelCard key={channel.id} channel={channel} />))}
      </div>
    </>
  );
}

const VAGAS_STEP = 18;

export function VagasPage({ initialJobs = [] }) {
  const [jobs, setJobs] = React.useState(initialJobs);
  const [checkedAt, setCheckedAt] = React.useState(null);
  const [unavailable, setUnavailable] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [loadFailed, setLoadFailed] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [region, setRegion] = React.useState("all");
  const [limit, setLimit] = React.useState(VAGAS_STEP);
  const load = React.useCallback(async () => {
    setLoading(true);
    setJobs([]);
    setUnavailable([]);
    setLoadFailed(false);
    try {
      const response = await fetch("/api/vagas-tech", { signal: AbortSignal.timeout(16000) });
      if (!response.ok) throw new Error("feed unavailable");
      const data = await response.json();
      if (!Array.isArray(data.jobs) || !Array.isArray(data.sources)) throw new Error("invalid feed");
      const valid = data.jobs.flatMap((job) => {
        if (!job || typeof job.title !== "string" || typeof job.company !== "string" || typeof job.location !== "string" || !Array.isArray(job.regions)) return [];
        return validateJobLink(job.url) ? [job] : [];
      });
      setJobs(valid);
      setCheckedAt(Number.isFinite(Date.parse(data.checkedAt)) ? new Date(data.checkedAt) : null);
      setUnavailable(data.sources.filter((source) => source && !source.ok && typeof source.company === "string").map((source) => source.company));
      setLimit(VAGAS_STEP);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);
  React.useEffect(() => { void load(); }, [load]);
  const normalize = (value) => String(value ?? "").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Mark}/gu, "");
  const filtered = jobs.filter((job) =>
    (region === "all" || (job.regions ?? []).includes(region)) &&
    (!normalize(query).trim() || normalize(`${job.title} ${job.company} ${job.location}`).includes(normalize(query).trim())));
  const results = filtered.slice(0, limit);
  const status = loading
    ? "Consultando os portais oficiais…"
    : loadFailed
      ? "Não foi possível carregar as vagas agora. Tente atualizar ou consulte os links oficiais abaixo."
      : (filtered.length
        ? `${filtered.length} ${filtered.length === 1 ? "vaga encontrada" : "vagas encontradas"}; ${results.length} na lista.`
        : "Nenhuma vaga encontrada com estes filtros.")
        + (checkedAt ? ` Consulta em ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(checkedAt)} (horário de Brasília).` : "");
  return (
    <div>
      <h1 id="vagas-titulo">Vagas de tecnologia</h1>
      <p><strong>Remoto não significa de qualquer país.</strong> Confira no anúncio o local de trabalho, a autorização exigida e a política de patrocínio. O filtro indica o que a localização menciona, não sua elegibilidade.</p>
      <div className="career-filters" id="vagas-filtros">
        <label className="career-field" htmlFor="vagas-busca">Cargo, empresa ou localização
          <input id="vagas-busca" type="search" placeholder="Ex.: developer, Brazil" autoComplete="off" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(VAGAS_STEP); }} />
        </label>
        <label className="career-field" htmlFor="vagas-regiao">Localização informada
          <select id="vagas-regiao" value={region} onChange={(e) => { setRegion(e.target.value); setLimit(VAGAS_STEP); }}>
            <option value="all">Todas</option>
            <option value="br-latam">Menciona Brasil/América Latina</option>
            <option value="usa">Menciona EUA</option>
            <option value="unknown">Outra localização</option>
          </select>
        </label>
        <button className="carreira-button" type="button" id="vagas-atualizar" disabled={loading} onClick={() => void load()}>Atualizar vagas</button>
      </div>
      <p className="career-status" id="vagas-estado" role="status" aria-live="polite" aria-atomic="true">{status}</p>
      <p id="vagas-parcial" hidden={unavailable.length === 0}>{unavailable.length ? `Algumas fontes estão indisponíveis: ${unavailable.join(", ")}. A lista mostra só as fontes que responderam.` : ""}</p>
      <ul className="carreira-grid" id="vagas-lista" aria-label="Oportunidades encontradas" aria-busy={loading ? "true" : undefined}>
        {results.map((job) => (<VagasCard key={job.url ?? job.title} job={job} />))}
      </ul>
      {filtered.length > limit ? (
        <div className="carreira-actions"><button className="carreira-button" type="button" id="vagas-mais" onClick={() => setLimit((v) => v + VAGAS_STEP)}>Mostrar mais vagas</button></div>
      ) : null}
      <p className="react-muted">Vagas dos murais oficiais das empresas (Greenhouse), com link oficial em cada anúncio. Nunca CIEE.</p>
    </div>
  );
}

export function AtendeAiPage() {
  return (
    <div>
      <section className="demo-hero react-hero" aria-labelledby="demo-title">
        <p className="demo-kicker">Demonstração · Assistente pessoal e empresarial — robô simulado, sem WhatsApp real</p>
        <h1 id="demo-title">AtendeAI — seu assistente pessoal e empresarial</h1>
        <p>Ele atende seus clientes no WhatsApp, resolve o simples na hora e passa para você com protocolo quando precisa de humano. E organiza o seu dia: resumo, lembretes e a fila de quem espera resposta. É o jeito de atender de quem faz suporte há 15 anos, transformado em sistema.</p>
        <p>Converse com o atendente automático e veja como ele classifica a mensagem, responde pela FAQ e encaminha casos sensíveis para um atendente humano.</p>
        <p className="demo-aviso"><strong>Demonstração — nenhum dado real, nenhum WhatsApp conectado.</strong> O robô abaixo é simulado e responde só nesta página. O atendimento real usa número de teste e, para clientes, a API oficial da Meta.</p>
      </section>
      <AtendeAiChat />
      <section aria-labelledby="demo-como-title">
        <h2 id="demo-como-title">Como testar</h2>
        <ol>
          <li>Escreva uma mensagem no chat acima e envie.</li>
          <li>Experimente os botões de sugestão para ver a triagem e a FAQ em ação.</li>
          <li>Escreva algo fora da FAQ (ex.: “quero contestar um valor”) e veja o transbordo com protocolo.</li>
        </ol>
      </section>
      <section aria-labelledby="demo-apoio-title">
        <h2 id="demo-apoio-title">Apoie o projeto</h2>
        <p>💚 Apoie via Pix 👉 bravacode-academy.vercel.app/#apoio</p>
        <p><a href="https://bravacode-academy.vercel.app/">bravacode-academy.vercel.app</a></p>
        <p>Curta, comente e compartilhe!</p>
      </section>
    </div>
  );
}

export function HomeDashboard({ initialItems = [] }) {
  const { items } = useNewsFeed(initialItems);
  const filosofia = items.find((item) => item.category === "filosofia");
  const latest = items.slice(0, 6);
  return (
    <section className="react-dashboard" aria-labelledby="react-dashboard-title">
      <h2 id="react-dashboard-title">Painel Radar em Foco</h2>
      <DashboardStats newsCount={items.length} />
      <div className="react-dashboard-grid">
        <div>
          <h3>Últimas do Radar</h3>
          <div className="revista-grid react-news-grid">
            {latest.map((item) => (<NewsCard key={item.id} item={item} />))}
          </div>
          <p><a className="react-button" href="./noticias.html">Ver mais notícias ›</a></p>
        </div>
        <div>
          <FilosofiaCard item={filosofia} />
        </div>
      </div>
    </section>
  );
}

export const PAGES = { radar: RadarPage, esporte: EsportePage, tv: TvPage, vagas: VagasPage, atendeai: AtendeAiPage, home: HomeDashboard };
