import React from "react";
import {
  NewsCard,
  DashboardStats,
  FilosofiaCard,
  TvChannelCard,
  TvFilters,
  TvOnDemandCard,
  VagasCard,
  AtendeAiChat,
} from "./components.jsx";
import { CATEGORIES, CATEGORY_LABELS, BRAZIL_REGIONS, REGION_LABELS, TV_CHANNELS, TV_ON_DEMAND, TV_ON_DEMAND_GROUP_LABELS, TV_ON_DEMAND_GROUP_ORDER, WHATSAPP_CHANNEL, validateJobLink } from "./data.js";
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
  const onDemandGroups = TV_ON_DEMAND_GROUP_ORDER
    .map((group) => [group, TV_ON_DEMAND.filter((item) => item.group === group)])
    .filter(([, items]) => items.length > 0);
  return (
    <>
      <TvFilters counts={counts} />
      <div id="bravatv-grade" className="bravatv-grade">
        {TV_CHANNELS.map((channel) => (<TvChannelCard key={channel.id} channel={channel} />))}
      </div>
      <section className="bravatv-filmes" aria-labelledby="bravatv-filmes-title">
        <h2 id="bravatv-filmes-title">Maratonas e filmes completos</h2>
        <p>Filmes, séries e maratonas para assistir quando quiser, sem sair daqui: toque em um título e ele abre na janela flutuante da TV ao vivo. Tudo gratuito e legal — canal oficial ou domínio público, sem link externo.</p>
        {onDemandGroups.map(([group, items]) => (
          <div key={group}>
            <h3>{TV_ON_DEMAND_GROUP_LABELS[group]}</h3>
            <div className="bravatv-filme-grade">
              {items.map((item) => (<TvOnDemandCard key={item.videoId} item={item} />))}
            </div>
          </div>
        ))}
      </section>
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
        <p><a href="#demo-manual-title">Manual rápido: o que é, como funciona e o que vem por aí ›</a> · <a href="./atendeai-documentacao.html">Documentação do AtendeAI ›</a> · <a href="https://github.com/lindoq12345-wq/AtendeAI" target="_blank" rel="noopener noreferrer">Repositório no GitHub ↗</a></p>
      </section>
      <AtendeAiChat />
      <section className="demo-secao" aria-labelledby="demo-diferencial-title">
        <h2 id="demo-diferencial-title">O que é — e o diferencial</h2>
        <p>O AtendeAI não é “uma IA”: qualquer um monta um bot em casa hoje. O diferencial é o jeito de atender de quem faz suporte há 15 anos no call center — a FAQ real com as perguntas que chegam todo dia, o transbordo com protocolo que nunca inventa resposta nem pede CPF ou senha, e o suporte remoto com aprovação por sessão. O produto nasce da dor real do cliente final, não de funcionalidades inventadas.</p>
      </section>
      <section className="demo-secao" aria-labelledby="demo-como-title">
        <h2 id="demo-como-title">Como funciona</h2>
        <ol>
          <li><strong>Triagem:</strong> a mensagem é classificada (fatura, sinal, Wi-Fi, equipamento…) e os casos sensíveis vão direto para o humano.</li>
          <li><strong>FAQ:</strong> o simples é respondido na hora, só com o que foi confirmado — 2ª via, LOS, reboot, Wi-Fi, APN.</li>
          <li><strong>Ticket com protocolo:</strong> negociação, contestação e o que foge da FAQ abrem um protocolo e entram na fila da equipe.</li>
          <li><strong>Diagnóstico:</strong> problema de equipamento vira conversa guiada — no máximo 3 perguntas, verificações seguras, e o chamado já leva tudo que foi tentado.</li>
          <li><strong>Suporte remoto:</strong> quando o guia não resolve, o técnico pode ver a tela do cliente — só em visualização, com aprovação por sessão.</li>
          <li><strong>Painel do técnico:</strong> resumo da fila antes da lista — total do dia, aguardando, resolvidos pelo guia, sessões ativas, urgentes no topo.</li>
        </ol>
        <p><a href="./atendeai-documentacao.html">Ver o fluxo completo na documentação ›</a></p>
      </section>
      <section className="demo-secao" aria-labelledby="demo-manual-title">
        <h2 id="demo-manual-title">Manual rápido — o que é, como funciona e o que vem por aí</h2>
        <p>Este manual é um resumo em linguagem simples. Os detalhes estão nas seções desta página e na <a href="./atendeai-documentacao.html">documentação completa</a>.</p>
        <h3>O que é o AtendeAI</h3>
        <p>É um atendente automático que atende o cliente no WhatsApp: responde as perguntas mais comuns usando a FAQ real do negócio, abre um ticket com protocolo quando o caso precisa de um humano e oferece suporte remoto com aprovação quando o guia não resolve. Nada aqui é atendimento real — é uma demonstração com dados fictícios.</p>
        <h3>Como funciona, passo a passo</h3>
        <ol>
          <li><strong>O cliente manda a mensagem</strong> no WhatsApp — por exemplo, “quero a 2ª via da fatura”.</li>
          <li><strong>O bot classifica:</strong> entende se é fatura, sinal, Wi-Fi, equipamento ou um caso sensível, como negociação.</li>
          <li><strong>Responde pela FAQ ou abre o ticket:</strong> o simples é respondido na hora; negociação, contestação e o que foge da FAQ viram um ticket com protocolo para um atendente humano — sem inventar valor nem prazo.</li>
          <li><strong>O técnico vê no painel:</strong> a fila mostra quem espera, o que o guia já resolveu e o que é urgente — tudo com os números calculados da fila.</li>
          <li><strong>Se precisar, oferece a sessão remota:</strong> quando o guia não resolve um problema de equipamento, o técnico pode ver a tela do cliente — só em visualização, com aprovação por sessão. Para encerrar, é só digitar ENCERRAR.</li>
        </ol>
        <h3>O que ele vai ser</h3>
        <p><strong>O que já funciona:</strong> tudo que está em <a href="#demo-provado-title">O que já foi provado</a> — FAQ real com 128 testes verdes, suporte remoto com 162 testes verdes, testes ao vivo no PC do Lindoq e o painel do técnico em revisão (PR #9, v0.11.0, sem merge).</p>
        <p><strong>O que ainda falta:</strong> hospedagem 24h, API oficial da Meta (precisa de CNPJ e verificação da empresa), resposta por voz e CRM — veja <a href="#demo-falta-title">O que ainda falta</a>. Nada disso está prometido como pronto: só vai para a venda depois de funcionar e passar nos testes.</p>
      </section>
      <section className="demo-secao" aria-labelledby="demo-seguranca-title">
        <h2 id="demo-seguranca-title">Regras de segurança</h2>
        <ul>
          <li>Nunca pede CPF, senha ou dado bancário — o nome completo é o máximo que o robô pede, e só nos fluxos sensíveis.</li>
          <li>Nunca inventa: sem resposta confirmada, passa para o humano em vez de chutar.</li>
          <li>Nunca promete valor, desconto ou prazo — negociação e contestação são decididas pela equipe.</li>
        </ul>
      </section>
      <section className="demo-secao" aria-labelledby="demo-provado-title">
        <h2 id="demo-provado-title">O que já foi provado</h2>
        <ul>
          <li><strong>128 testes verdes</strong> no bot (FAQ real + identificação + persistência) — <a href="https://github.com/lindoq12345-wq/AtendeAI/pull/7" target="_blank" rel="noopener noreferrer">PR #7 mergeada</a>, main em v0.9.0.</li>
          <li><strong>162 testes verdes</strong> com o suporte remoto — <a href="https://github.com/lindoq12345-wq/AtendeAI/pull/8" target="_blank" rel="noopener noreferrer">PR #8 mergeada em 14/12/2026</a>, main em v0.10.0.</li>
          <li><strong>Diagnóstico estruturado + painel do técnico</strong> — <a href="https://github.com/lindoq12345-wq/AtendeAI/pull/9" target="_blank" rel="noopener noreferrer">PR #9 aberta</a>, em revisão (v0.11.0, sem merge).</li>
          <li><strong>Testes ao vivo no PC do Lindoq, em 14/12/2026:</strong> a 2ª via foi respondida direto pela FAQ, sem abrir ticket; a negociação abriu o ticket 20261214-0002, sem valores; o nome completo “João Silva Teste” foi registrado no ticket. O RustDesk conectou do notebook para o PC em modo só-visualização.</li>
        </ul>
      </section>
      <section className="demo-secao" aria-labelledby="demo-falta-title">
        <h2 id="demo-falta-title">O que ainda falta</h2>
        <p>Hospedagem 24h, API oficial da Meta (precisa de CNPJ e verificação da empresa), resposta por voz e CRM. O diagnóstico estruturado e o painel do técnico já foram construídos e estão em revisão (<a href="https://github.com/lindoq12345-wq/AtendeAI/pull/9" target="_blank" rel="noopener noreferrer">PR #9, v0.11.0, sem merge</a>); o painel em revisão avisa o técnico com atualização automática e alerta quando o cliente aceita a sessão remota — o aviso por WhatsApp só vem com a API oficial da Meta. Nada disso está prometido como pronto — é o que vem depois, com testes verdes antes de qualquer venda.</p>
        <p><a href="./atendeai-documentacao.html">Documentação completa do AtendeAI ›</a></p>
      </section>
      <section aria-labelledby="demo-testar-title">
        <h2 id="demo-testar-title">Como testar</h2>
        <ol>
          <li>Escreva uma mensagem no chat acima e envie.</li>
          <li>Experimente os botões de sugestão para ver a triagem e a FAQ em ação.</li>
          <li>Escreva algo fora da FAQ (ex.: “quero contestar um valor”) e veja o transbordo com protocolo — depois diga seu nome completo e veja o registro.</li>
          <li>Relate um problema de equipamento (ex.: “minha impressora está offline”) e siga o diagnóstico até a oferta de sessão remota.</li>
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

export function AtendeAiDocsPage() {
  return (
    <div>
      <section className="demo-hero react-hero" aria-labelledby="docs-title">
        <p className="demo-kicker">Documentação · Assistente pessoal e empresarial</p>
        <h1 id="docs-title">Documentação do AtendeAI</h1>
        <p>O AtendeAI é o assistente pessoal e empresarial do dono do negócio: atende o cliente no WhatsApp como um funcionário de confiança e organiza o dia do dono. Esta página documenta o que ele é, como funciona, o que já foi provado e o que ainda falta — só com fatos verificados.</p>
        <p className="demo-aviso"><strong>Demonstração — nenhum dado real, nenhum WhatsApp conectado.</strong> Os exemplos desta página usam dados fictícios. O atendimento real usa número de teste e, para clientes, a API oficial da Meta.</p>
        <p><a href="./atendeai-demo.html">← Voltar para a demonstração</a> · <a href="https://github.com/lindoq12345-wq/AtendeAI" target="_blank" rel="noopener noreferrer">Repositório no GitHub ↗</a></p>
      </section>

      <section className="demo-secao" aria-labelledby="docs-oque-title">
        <h2 id="docs-oque-title">O que é</h2>
        <p>O AtendeAI recebe o cliente no WhatsApp, entende o pedido, resolve o simples na hora com a FAQ do negócio e passa para um atendente humano — com protocolo — tudo o que precisa de decisão humana. Quando o guia não resolve um problema de equipamento, organiza o diagnóstico e oferece uma sessão remota. Para o dono, ele mantém a fila de quem espera resposta e o resumo do dia: quantos casos abriram, quantos o guia resolveu sozinho e quantos esperam técnico.</p>
        <p>O projeto vive em repositório próprio (<a href="https://github.com/lindoq12345-wq/AtendeAI" target="_blank" rel="noopener noreferrer">github.com/lindoq12345-wq/AtendeAI</a>), separado do site: a vitrine aqui só consome a demonstração simulada, nunca o núcleo do bot.</p>
      </section>

      <section className="demo-secao" aria-labelledby="docs-diferencial-title">
        <h2 id="docs-diferencial-title">O diferencial</h2>
        <p>A IA em si é commodity — qualquer um monta um bot em casa hoje. O diferencial do AtendeAI não é a IA; é o jeito de atender do Lindoq, com 15 anos de suporte real no call center (Btcc / Brasil Telecom, desde 2010), embutido no produto:</p>
        <ul>
          <li><strong>FAQ real, não de demonstração:</strong> as 7 perguntas que ele mais atende no suporte, com as respostas confirmadas por ele em 14/12/2026 — 2ª via, negociação, LOS, reboot, Wi-Fi, APN e contestação.</li>
          <li><strong>Transbordo que nunca inventa:</strong> sem resposta confirmada, o caso vai para o humano com protocolo — e nunca pede CPF ou senha no chat.</li>
          <li><strong>Suporte remoto com aprovação por sessão:</strong> começa em só-visualização; controle, rede e reinício pedem aprovação específica cada um; encerrar é um comando no chat.</li>
          <li><strong>Construído a partir da dor real do cliente final:</strong> a FAQ, o diagnóstico e o painel nasceram das perguntas que chegam todo dia no call center — antes de construir um novo segmento, levanta-se a dor real daquele cliente.</li>
        </ul>
      </section>

      <section className="demo-secao" aria-labelledby="docs-fluxo-title">
        <h2 id="docs-fluxo-title">Como funciona — o fluxo completo</h2>
        <ol>
          <li><strong>Chegada e triagem:</strong> a mensagem é classificada por palavras-chave, com precedência das categorias sensíveis (negociação, contestação, pagamento, cancelamento). Cada cliente tem segmento próprio (provedor, comércio, clínica, laboratório, imobiliária) com categorias e textos próprios.</li>
          <li><strong>FAQ:</strong> o bot responde sozinho só o que está confirmado na FAQ do cliente. A 2ª via, por exemplo, é respondida direto — no teste ao vivo de 14/12, sem abrir ticket.</li>
          <li><strong>Identificação:</strong> nos fluxos sensíveis o bot pede o nome completo e registra no ticket. O bot já tem o número do WhatsApp — esse é o telefone cadastrado. O bot nunca pede CPF no chat: o CPF só o atendente humano pede, por ligação. Só o primeiro nome não identifica; se o número não bater com o cadastro, o caso vai para revisão humana.</li>
          <li><strong>Transbordo com protocolo:</strong> negociação, contestação e tudo fora da FAQ abrem um ticket persistido em SQLite (protocolo AAAAMMDD-NNNN) e entram na fila do técnico (<code>GET /handover</code>, com chave de admin). O número aparece mascarado na lista; o nome completo só aparece no detalhe autenticado.</li>
          <li><strong>Diagnóstico de equipamento:</strong> problema de equipamento (impressora, scanner, webcam, teclado, mouse, headset, monitor) vira conversa guiada — no máximo 3 perguntas, uma de cada vez, só as que mudam o próximo passo; depois verificações seguras, do mais simples ao mais invasivo. Cada tentativa fica registrada no chamado: o que já foi tentado, com o resultado. Se resolver, o chamado fecha como resolvido pelo guia, com o passo que resolveu registrado.</li>
          <li><strong>Suporte remoto:</strong> se o guia não resolve e o problema é no equipamento do cliente, o bot oferece: “Quer que um técnico veja sua tela com você?” A sessão nasce em visualização (RustDesk, adaptador substituível); controle só com “SIM, AUTORIZO CONTROLE” separado; rede e reinício pedem aprovação específica cada um; encerrar é um clique no RustDesk ou “ENCERRAR” no chat. A sessão nunca é oferecida para fatura, pagamento, cancelamento, contestação nem LOS/falha massiva — não há o que ver na tela do cliente nesses casos.</li>
          <li><strong>Painel do técnico:</strong> a fila vira visão geral — resumo antes da lista: total do dia, aguardando, resolvidos pelo guia, sessões remotas ativas e urgentes no topo. Na demonstração desta página, os números são calculados da fila fictícia; no bot real, da fila persistida.</li>
        </ol>
      </section>

      <section className="demo-secao" aria-labelledby="docs-faq-title">
        <h2 id="docs-faq-title">A FAQ real — 7 itens validados em 14/12/2026</h2>
        <dl>
          <dt>2ª via da fatura</dt>
          <dd>O cliente pega no app, no site ou por link. O bot orienta o caminho; se não conseguir, abre o pedido com protocolo para o humano enviar. O bot nunca envia boleto nem cobra nada.</dd>
          <dt>Negociação da fatura</dt>
          <dd>O bot pode falar das condições padrão, mas nada de valores. A negociação em si é humana — o bot registra o pedido e abre o ticket com protocolo para o atendente.</dd>
          <dt>Sinal — LOS vermelha</dt>
          <dd>Conferir o cabo de fibra (o fininho) no modem/ONT, sem dobrar e sem olhar para a ponta. Antes de agendar visita, a equipe confere na central: pode haver falha massiva na região. Se houver, avisa o cliente e não agenda visita.</dd>
          <dt>Reboot do modem</dt>
          <dd>Tirar da tomada, esperar 30 segundos e ligar de novo; aguardar 2 a 3 minutos. A ONT é separada do roteador; o botão reset nunca deve ser apertado — apaga a configuração.</dd>
          <dt>Wi-Fi — troca de senha</dt>
          <dd>O caminho é o app ou a página do roteador. O bot pode trocar a senha, mas só com aprovação do cliente e do humano. O bot nunca pede a senha atual nem a nova — senha só o cliente digita no lugar dele.</dd>
          <dt>APN automático por SMS</dt>
          <dd>O SMS com a configuração dispara automático; o atendente também envia quando o cliente pede. Depois de aplicar, reinicia o celular.</dd>
          <dt>Contestação de cobrança</dt>
          <dd>O bot pergunta qual fatura, qual valor e o que está errado; pede a foto da fatura só se o cliente tiver, sem bloquear o ticket se ele não tiver. Não promete estorno, ajuste nem prazo — só avisa que um humano vai analisar.</dd>
        </dl>
      </section>

      <section className="demo-secao" aria-labelledby="docs-principios-title">
        <h2 id="docs-principios-title">Princípios de operação</h2>
        <p>Cinco princípios guiam o jeito de atender do AtendeAI:</p>
        <ol>
          <li><strong>Confiança:</strong> começar pelo pequeno — resolver primeiro o pedido concreto; só avançar quando o passo anterior estiver certo; se não souber, encaminhar para a equipe.</li>
          <li><strong>Despejo:</strong> o cliente pode despejar tudo desorganizado; o agente organiza, identifica o pedido real e responde sobre ele.</li>
          <li><strong>Rotina:</strong> virar um segundo cérebro — lembrar o contexto e acompanhar o pedido até o fim. Ainda não implementado no bot: hoje cada mensagem é classificada isoladamente, sem histórico da conversa.</li>
          <li><strong>Confiabilidade:</strong> responder só com o que está na FAQ ou no contexto confirmado; em dúvida, encaminhar para a equipe. Nunca inventar.</li>
          <li><strong>Ambição:</strong> tentar resolver de verdade o problema, não apenas responder.</li>
        </ol>
      </section>

      <section className="demo-secao" aria-labelledby="docs-seguranca-title">
        <h2 id="docs-seguranca-title">Regras de segurança</h2>
        <ul>
          <li>Nunca pedir CPF, senha, dado bancário ou código no chat — nem de Windows, Wi-Fi, e-mail ou banco.</li>
          <li>Nunca inventar valor, vencimento, status ou resposta: sem dado confirmado, o caso vai para o humano.</li>
          <li>Nunca prometer valor, desconto, estorno, ajuste ou prazo de resposta.</li>
          <li>Nunca orientar abrir equipamento, mexer em fiação interna, baixar programa de site desconhecido nem digitar senha em lugar nenhum.</li>
          <li>Sem acesso permanente: sem senha permanente, sem acesso desacompanhado; ao encerrar a sessão remota, o código expira e nada fica instalado como serviço.</li>
          <li>Dados mínimos: número mascarado na fila; sem CPF, sem documento, sem dado de saúde.</li>
          <li>Se o banco falhar, a resposta sai mesmo assim (sem protocolo inventado) e o erro é registrado.</li>
        </ul>
      </section>

      <section className="demo-secao" aria-labelledby="docs-provado-title">
        <h2 id="docs-provado-title">O que já foi provado</h2>
        <ul>
          <li><strong>57 testes verdes</strong> — Fase 0 (recepção por segmento), main v0.6.0, verificados em 13/12/2026 em clone fresco e no PC do Lindoq.</li>
          <li><strong>73 testes verdes</strong> — persistência e fila de transbordo em SQLite (<a href="https://github.com/lindoq12345-wq/AtendeAI/pull/7" target="_blank" rel="noopener noreferrer">incluída na PR #7</a>).</li>
          <li><strong>128 testes verdes</strong> — FAQ real + identificação do cliente, main em v0.9.0 (<a href="https://github.com/lindoq12345-wq/AtendeAI/pull/7" target="_blank" rel="noopener noreferrer">PR #7, mergeada em 14/12/2026</a>).</li>
          <li><strong>162 testes verdes</strong> — com o suporte remoto (<a href="https://github.com/lindoq12345-wq/AtendeAI/pull/8" target="_blank" rel="noopener noreferrer">PR #8, mergeada em 14/12/2026</a>, main em v0.10.0).</li>
          <li><strong>Diagnóstico estruturado + painel do técnico</strong> — construídos e em revisão (<a href="https://github.com/lindoq12345-wq/AtendeAI/pull/9" target="_blank" rel="noopener noreferrer">PR #9, v0.11.0, sem merge</a>).</li>
          <li><strong>Teste ao vivo com persistência (PC do Lindoq, 14/12/2026, 15:42):</strong> ticket 20261214-0001 criado e persistido em SQLite — a FAQ de demonstração não tinha a resposta para “segunda via da fatura”, então o sistema mandou para revisão humana em vez de inventar.</li>
          <li><strong>Teste ao vivo com FAQ real + identificação (PC do Lindoq, 14/12/2026, ~16:25–16:33):</strong> 2ª via respondida direto pela FAQ, sem ticket novo; negociação abriu o ticket 20261214-0002, sem valores; nome completo “João Silva Teste” registrado no ticket, com confirmação.</li>
          <li><strong>Teste do RustDesk (14/12/2026, ~16:47):</strong> notebook conectou no PC em modo só-visualização, com aprovação no PC — “CONECTADO”.</li>
          <li><strong>Avaliação offline:</strong> 22 casos, 18/22 categoria certa, 22/22 revisão humana, 0 falhas de segurança.</li>
        </ul>
        <p>Repositório: <a href="https://github.com/lindoq12345-wq/AtendeAI" target="_blank" rel="noopener noreferrer">github.com/lindoq12345-wq/AtendeAI</a> · <a href="https://github.com/lindoq12345-wq/AtendeAI/pull/7" target="_blank" rel="noopener noreferrer">PR #7 (mergeada)</a> · <a href="https://github.com/lindoq12345-wq/AtendeAI/pull/8" target="_blank" rel="noopener noreferrer">PR #8 (mergeada)</a> · <a href="https://github.com/lindoq12345-wq/AtendeAI/pull/9" target="_blank" rel="noopener noreferrer">PR #9 (aberta)</a></p>
      </section>

      <section className="demo-secao" aria-labelledby="docs-falta-title">
        <h2 id="docs-falta-title">O que ainda falta</h2>
        <ul>
          <li><strong>Hospedagem 24h:</strong> hoje a pilha só roda enquanto o PC estiver ligado. Falta um lugar 24h com URL pública HTTPS.</li>
          <li><strong>API oficial da Meta (WhatsApp Business):</strong> hoje o canal é a Evolution API (não-oficial, com risco de banimento do número). Migrar exige portfólio empresarial Meta, número próprio e verificação da empresa — e o Lindoq não tem CNPJ, ponto a esclarecer com a Meta.</li>
          <li><strong>Voz:</strong> hoje o bot trata texto; áudio só recebe confirmação de recebimento. A transcrição de voz e a resposta falada ficam para depois.</li>
          <li><strong>CRM:</strong> cadastro de clientes, histórico por cliente, status de faturas e cobrança com aprovação do dono — só visão escrita por enquanto, nada construído.</li>
          <li><strong>Diagnóstico estruturado no ticket:</strong> construído e em revisão — o ticket de suporte remoto passa a carregar equipamento, sintoma e verificações tentadas de forma estruturada (<a href="https://github.com/lindoq12345-wq/AtendeAI/pull/9" target="_blank" rel="noopener noreferrer">PR #9, v0.11.0, sem merge</a>).</li>
          <li><strong>Notificação de sessão:</strong> o painel em revisão (<a href="https://github.com/lindoq12345-wq/AtendeAI/pull/9" target="_blank" rel="noopener noreferrer">PR #9</a>) avisa o técnico com atualização automática e alerta quando o cliente aceita a oferta de sessão remota; o aviso por WhatsApp só vem com a API oficial da Meta.</li>
        </ul>
        <p>Regra permanente: primeiro o projeto funciona, depois vai para a venda — nenhum merge ou venda sem testes verdes e sem aprovação do Lindoq.</p>
      </section>

      <section className="demo-secao" aria-labelledby="docs-demo-title">
        <h2 id="docs-demo-title">Ver na prática</h2>
        <p><a href="./atendeai-demo.html">Abrir a demonstração do AtendeAI ›</a> — converse com o robô simulado, veja o transbordo com protocolo, o diagnóstico de impressora offline e o painel do técnico. O <a href="./atendeai-demo.html#demo-manual-title">manual rápido</a> na mesma página resume, em linguagem simples, o que é o AtendeAI, como funciona passo a passo e o que vem por aí.</p>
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
            {latest.map((item, index) => (<NewsCard key={item.id} item={item} index={index} />))}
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

export const PAGES = { radar: RadarPage, esporte: EsportePage, tv: TvPage, vagas: VagasPage, atendeai: AtendeAiPage, atendeaidocs: AtendeAiDocsPage, home: HomeDashboard };
