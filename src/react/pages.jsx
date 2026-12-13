import React from "react";
import {
  NewsCard,
  DashboardStats,
  FilosofiaCard,
  PixSupport,
  Hub,
  TvChannelCard,
  TvFilters,
  VagasCard,
  AtendeAiChat,
} from "./components.jsx";
import { CATEGORIES, CATEGORY_LABELS, BRAZIL_REGIONS, REGION_LABELS, HUB_LINKS, TV_CHANNELS, WHATSAPP_CHANNEL } from "./data.js";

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

export function RadarPage({ initialItems = [] }) {
  const { items, status, failed, load } = useNewsFeed(initialItems);
  const [category, setCategory] = React.useState("all");
  const [region, setRegion] = React.useState("all");
  const [limit, setLimit] = React.useState(STEP);
  const filtered = filterNews(items, category, region);
  const shown = filtered.slice(0, limit);
  return (
    <div id="revista-home">
      <section className="revista-hero react-hero" aria-labelledby="revista-title">
        <div>
          <p className="carreira-eyebrow">Política, economia, esportes, tecnologia e IA</p>
          <h1 id="revista-title">Radar <span>em Foco</span></h1>
          <p>O que aconteceu no Brasil e no mundo, por que importa e onde conferir. Abra a notícia para ler nossa apuração e acessar as fontes.</p>
          <p className="revista-edicao"><span aria-hidden="true"></span> <span className="revista-edicao-text">Curadoria original · Fontes em cada notícia</span></p>
          <div className="carreira-actions">
            <a className="carreira-button radar-whatsapp" href={WHATSAPP_CHANNEL} target="_blank" rel="noopener noreferrer">Seguir no WhatsApp <span aria-hidden="true">↗</span></a>
            <a className="carreira-button" href="./radar-esporte.html#mundial">Eventos da FIFA</a>
          </div>
        </div>
        <div className="revista-hero-radar radar-display" aria-hidden="true"><div className="radar-dial" /></div>
      </section>
      <section className="revista-feed" aria-labelledby="revista-feed-title">
        <nav className="revista-pracas" aria-label="Notícias por região" id="regioes">
          <p>Brasil por região</p>
          <div>
            {BRAZIL_REGIONS.map((r) => (
              <a key={r} href={`./noticias.html?regiao=${r}#regioes`} data-praca={r}>{REGION_LABELS[r]}</a>
            ))}
          </div>
        </nav>
        <nav className="revista-pracas revista-mundo" aria-labelledby="revista-mundo-title" id="mundo">
          <p id="revista-mundo-title">Mundo por país</p>
          <div>
            <a href="./noticias.html?regiao=mundo#mundo" data-praca="mundo">Todo o mundo</a>
            <a href="./noticias.html?regiao=china#mundo" data-praca="china">China</a>
            <a href="./noticias.html?regiao=russia#mundo" data-praca="russia">Rússia</a>
            <a href="./noticias.html?regiao=eua#mundo" data-praca="eua">EUA</a>
          </div>
        </nav>
        <h2 id="revista-feed-title">Últimas notícias</h2>
        <div className="revista-filtros" id="revista-filtros">
          <label className="revista-filtro"><span>Tema</span>
            <select id="revista-filtro" value={category} onChange={(e) => { setCategory(e.target.value); setLimit(STEP); }}>
              <option value="all">Todos os temas</option>
              {CATEGORIES.map((c) => (<option key={c} value={c}>{CATEGORY_LABELS[c]}</option>))}
            </select>
          </label>
          <label className="revista-filtro"><span>País ou região</span>
            <select id="revista-regiao" value={region} onChange={(e) => { setRegion(e.target.value); setLimit(STEP); }}>
              <option value="all">Todas as regiões</option>
              <option value="brasil">Brasil</option>
              <option value="mundo">Mundo</option>
              {BRAZIL_REGIONS.map((r) => (<option key={r} value={r}>{REGION_LABELS[r]}</option>))}
            </select>
          </label>
        </div>
        <p id="revista-status" role="status" aria-live="polite">{status}</p>
        {failed ? <button type="button" id="revista-tentar" onClick={() => void load()}>Tentar novamente</button> : null}
        <div id="revista-lista" className="revista-grid react-news-grid">
          {shown.map((item) => (<NewsCard key={item.id} item={item} />))}
        </div>
        {filtered.length > limit ? (
          <button type="button" id="revista-mais" onClick={() => setLimit((v) => v + STEP)}>Mostrar mais notícias</button>
        ) : null}
        <nav aria-label="Arquivo de notícias" className="carreira-actions">
          <a className="carreira-button" id="revista-arquivo" href="./noticias.html?arquivo=1">Arquivo de notícias</a>
        </nav>
      </section>
      <aside className="revista-canais" aria-labelledby="revista-canais-title">
        <h2 id="revista-canais-title">Canais do Radar em Foco</h2>
        <a href="#radio-brava">Ouvir Rádio ao vivo</a>
        <div><a className="carreira-button radar-whatsapp" href={WHATSAPP_CHANNEL} target="_blank" rel="noopener noreferrer">Seguir no WhatsApp <span aria-hidden="true">↗</span></a></div>
      </aside>
      <aside className="revista-fontes" aria-labelledby="revista-fontes-title">
        <h2 id="revista-fontes-title">Sobre as fontes</h2>
        <p>O Radar em Foco escreve os próprios títulos, resumos e explicações. Cada notícia traz os links usados para verificar os fatos. O selo “Última hora” aparece só para novidades recentes confirmadas por pelo menos duas fontes independentes.</p>
      </aside>
    </div>
  );
}

export function EsportePage({ initialItems = [] }) {
  const { items, status, failed, load } = useNewsFeed(initialItems);
  const sports = items.filter((item) => item.category === "esportes");
  return (
    <section id="noticias-esporte" className="sports-section sports-live-panel sports-catalog" aria-labelledby="sports-news-title">
      <div className="sports-section-heading">
        <div><p className="sports-eyebrow">REDAÇÃO RADAR EM FOCO</p><h2 id="sports-news-title">Notícias do esporte</h2></div>
        <a href="./noticias.html?tema=esportes">Mais notícias de esporte</a>
        <a href="./noticias.html?tema=esportes#idiomas">Idiomas das notícias no Radar em Foco</a>
      </div>
      <p id="sports-news-status" className="sports-feed-intro" role="status" aria-live="polite">{status || "Acompanhe as notícias também no Radar em Foco."}</p>
      {failed ? <button type="button" onClick={() => void load()}>Tentar novamente</button> : null}
      <ul id="sports-news-list" className="sports-game-list sports-news-list react-news-grid" aria-labelledby="sports-news-title">
        {sports.slice(0, 12).map((item) => (<li key={item.id}><NewsCard item={item} /></li>))}
      </ul>
    </section>
  );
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
  const [status, setStatus] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [region, setRegion] = React.useState("all");
  const [limit, setLimit] = React.useState(VAGAS_STEP);
  const load = React.useCallback(async () => {
    setStatus("Carregando vagas…");
    try {
      const response = await fetch("/api/vagas-tech", { signal: AbortSignal.timeout(16000) });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.jobs)) throw new Error("vagas");
      setJobs(data.jobs);
      setStatus(`${data.jobs.length} vagas encontradas.`);
    } catch {
      setStatus("Não foi possível atualizar as vagas agora. A lista abaixo pode estar desatualizada.");
    }
  }, []);
  React.useEffect(() => { void load(); }, [load]);
  const normalize = (value) => String(value ?? "").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Mark}/gu, "");
  const filtered = jobs.filter((job) => {
    if (region !== "all" && !(job.regions ?? []).includes(region)) return false;
    if (!query.trim()) return true;
    const hay = normalize(`${job.title} ${job.company} ${job.location}`);
    return normalize(query).split(/\s+/).every((word) => hay.includes(word));
  });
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
        <button className="carreira-button" type="button" id="vagas-atualizar" onClick={() => void load()}>Atualizar vagas</button>
      </div>
      <p className="career-status" id="vagas-estado" role="status" aria-live="polite" aria-atomic="true">{status}</p>
      <ul className="carreira-grid" id="vagas-lista" aria-label="Oportunidades encontradas">
        {filtered.slice(0, limit).map((job) => (<VagasCard key={job.url ?? job.title} job={job} />))}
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
        <p className="demo-kicker">Demonstração · Teste real aprovado em 11/12/2026</p>
        <h1 id="demo-title">AtendeAI — Demonstração</h1>
        <p>Converse com o atendente automático e veja como ele classifica a mensagem, responde pela FAQ e encaminha casos sensíveis para um atendente humano.</p>
        <p className="demo-aviso"><strong>Demonstração:</strong> a empresa, os pedidos e as respostas da FAQ são <strong>dados fictícios</strong>, só para demonstrar o atendimento. Nenhuma compra, pagamento ou cancelamento real acontece aqui.</p>
      </section>
      <AtendeAiChat />
      <section aria-labelledby="demo-como-title">
        <h2 id="demo-como-title">Como testar</h2>
        <ol>
          <li>No repositório do AtendeAI, ligue a API com <code>docker compose up -d</code> (ela roda na porta 8000).</li>
          <li>Escreva uma mensagem no chat acima e envie.</li>
          <li>Experimente os botões de sugestão para ver a triagem e a FAQ em ação.</li>
        </ol>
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
      <Hub links={HUB_LINKS} />
      <div className="react-dashboard-grid">
        <div>
          <h3>Últimas do Radar</h3>
          <div className="revista-grid react-news-grid">
            {latest.map((item) => (<NewsCard key={item.id} item={item} />))}
          </div>
          <p><a className="react-button" href="./noticias.html">Ver todas as notícias ›</a></p>
        </div>
        <div>
          <FilosofiaCard item={filosofia} />
          <PixSupport />
        </div>
      </div>
    </section>
  );
}

export const PAGES = { radar: RadarPage, esporte: EsportePage, tv: TvPage, vagas: VagasPage, atendeai: AtendeAiPage, home: HomeDashboard };
