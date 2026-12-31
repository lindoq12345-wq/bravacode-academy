import React from "react";
import {
  responderSimulado,
  criarEstadoSimulacao,
  TICKETS_DEMONSTRACAO,
  resumoFila,
  ordenarFila,
  sessaoRemotaDeExemplo,
} from "./atendeai-simulado.js";
import {
  CATEGORY_LABELS,
  SITE_URL,
  WHATSAPP_CHANNEL,
  CONTACT_EMAIL,
  TV_CATEGORY_LABELS,
  TV_ON_DEMAND,
  formatDatePtBr,
  validateJobLink,
  VAGA_REGION_LABELS,
} from "./data.js";
import { thumbnailUrl } from "../../bravatv-esportes.js";

// Componentes React compartilhados. Estilo em react.css (painel escuro
// moderno). Nenhum componente toca na barra da Rádio (área do Dot).

export function NewsCard({ item, index = 0 }) {
  const category = CATEGORY_LABELS[item.category] ?? item.category;
  return (
    <article
      className="react-card react-news-card"
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
    >
      <p className="react-card-kicker">
        <span className="react-badge">{category}</span>
        {item.breaking ? <span className="react-badge react-badge-live">Última hora</span> : null}
        <time dateTime={item.publishedAt}>{formatDatePtBr(item.publishedAt)}</time>
      </p>
      <h3><a href={`./noticia-${item.id}.html`}>{item.title}</a></h3>
      {item.dek ? <p className="react-card-dek">{item.dek}</p> : null}
      <p>{item.summary}</p>
      <p className="react-card-source">
        Fonte: <a href={item.url} target="_blank" rel="noopener noreferrer">{item.source}</a>
      </p>
    </article>
  );
}

// Separa prefixo, número e sufixo de um valor de estatística
// ("480h" -> { prefix: "", number: 480, suffix: "h" },
// "R$ 0" -> { prefix: "R$ ", number: 0, suffix: "" }).
export function parseStatValue(value) {
  const match = /^([^0-9]*)([0-9]+)(.*)$/.exec(String(value ?? ""));
  if (!match) return null;
  return { prefix: match[1], number: Number(match[2]), suffix: match[3] };
}

export function StatCard({ value, label, href }) {
  const ref = React.useRef(null);
  // O SSR e a primeira renderização do cliente mostram o valor final:
  // a contagem só acontece depois, via efeito, sem quebrar a hidratação.
  const [display, setDisplay] = React.useState(value);

  React.useEffect(() => {
    const parsed = parseStatValue(value);
    if (!parsed || parsed.number === 0) return;
    if (typeof window === "undefined") return;
    if (document.documentElement.dataset.radarStyle) {
      setDisplay(value);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    const node = ref.current;
    if (!node) return;
    let raf = 0;
    let cancelled = false;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.disconnect();
        const start = performance.now();
        const duration = 800;
        const tick = (now) => {
          if (cancelled) return;
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.round(parsed.number * eased);
          setDisplay(`${parsed.prefix}${current}${parsed.suffix}`);
          if (progress < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }
    }, { threshold: 0.4 });
    observer.observe(node);
    return () => { cancelled = true; cancelAnimationFrame(raf); observer.disconnect(); };
  }, [value]);

  return (
    <div className="react-stat" ref={ref}>
      {href ? <a href={href}><strong>{display}</strong></a> : <strong>{display}</strong>}
      <span>{label}</span>
    </div>
  );
}

export function DashboardStats({ newsCount, vagasCount, liveCount }) {
  return (
    <div className="react-stats" role="group" aria-label="Números do Radar">
      <StatCard value="18" label="módulos do curso" />
      <StatCard value={String(newsCount)} label="notícias no Radar" />
      {typeof vagasCount === "number" ? <StatCard value={String(vagasCount)} label="vagas abertas" /> : null}
      {typeof liveCount === "number" ? <StatCard value={String(liveCount)} label="canais ao vivo agora" /> : null}
      <StatCard value="R$ 97" label="lançamento do curso" href="./vendas.html" />
    </div>
  );
}

export function FilosofiaCard({ item }) {
  if (!item) return null;
  return (
    <article className="react-card react-filosofia" id="filosofia" aria-labelledby="react-filosofia-title">
      <p className="react-card-kicker">Filosofia · Pensamento do dia</p>
      <h2 id="react-filosofia-title">{item.title}</h2>
      <p>{item.summary}</p>
      <p className="react-card-source">
        Fonte: <a href={item.url} target="_blank" rel="noopener noreferrer">{item.source}</a>
      </p>
    </article>
  );
}

export function PixSupport() {
  return (
    <section className="react-card react-pix" id="apoio" aria-labelledby="react-apoio-title">
      <h2 id="react-apoio-title">Apoie via Pix</h2>
      <p>As notícias do Radar são gratuitas. Contribuir é opcional e não libera o curso.</p>
      <p>
        <a className="react-button" href={`${SITE_URL}#apoio`}>Apoie via Pix</a>{" "}
        <a className="react-button react-button-ghost" href={WHATSAPP_CHANNEL} target="_blank" rel="noopener noreferrer">
          Canal no WhatsApp
        </a>
      </p>
      <p className="react-muted">Contato: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
    </section>
  );
}

export function Hub({ links }) {
  return (
    <nav className="react-hub" aria-label="Canivete suíço do Radar">
      {links.map((link) => (
        <a key={link.label} className="react-hub-link" href={link.href}>
          <strong>{link.label}</strong>
          <span>{link.desc}</span>
        </a>
      ))}
    </nav>
  );
}

export function TvChannelCard({ channel }) {
  return (
    <article
      className="bravatv-card"
      data-channel-id={channel.id}
      data-handle={channel.handle}
      data-name={channel.name}
      data-category={channel.category}
    >
      <button type="button" className="bravatv-card-main" data-play>
        <span className="bravatv-thumb" aria-hidden="true">{channel.name.charAt(0)}</span>
        <span className="bravatv-card-text">
          <strong className="bravatv-name">{channel.name}</strong>
          <span className="bravatv-state" data-state>Verificação ao vivo pendente</span>
          <span className="bravatv-title" data-title>{channel.title}</span>
        </span>
        <span className="bravatv-badge" data-badge hidden>AO VIVO</span>
      </button>
    </article>
  );
}

export function TvFilters({ counts }) {
  return (
    <div className="bravatv-filters" role="group" aria-label="Filtrar por categoria">
      {Object.entries(TV_CATEGORY_LABELS).map(([key, label]) => (
        <button key={key} type="button" data-filter={key} aria-pressed={key === "todos"}>
          {label} · {counts[key] ?? 0}
        </button>
      ))}
    </div>
  );
}

// Cartão de filme, série ou maratona SOB DEMANDA da BravaTV. Não passa
// pela verificação ao vivo: o vídeo já foi conferido como tocável e
// incorporável. O play pede a reprodução à janela flutuante da barra
// (brava-tv-esporte.js, evento brava-tv:play) — nada abre o YouTube.
// A ordem leva o título tocado e os demais da seção, para o botão de
// próximo trocar de filme sem voltar para os canais ao vivo.
export function TvOnDemandCard({ item }) {
  const play = () => {
    const order = [item, ...TV_ON_DEMAND.filter((other) => other.videoId !== item.videoId)]
      .map((entry) => ({ videoId: entry.videoId, name: entry.title, detail: entry.detail, embeddable: true, onDemand: true }));
    window.dispatchEvent(new CustomEvent("brava-tv:play", { detail: {
      videoId: item.videoId,
      name: item.title,
      detail: item.detail,
      embeddable: true,
      onDemand: true,
      order,
    } }));
  };
  return (
    <article className="bravatv-filme-card" data-video-id={item.videoId} data-grupo={item.group}>
      <button type="button" className="bravatv-filme-main" onClick={play} aria-label={`Assistir: ${item.title}`}>
        <span className="bravatv-filme-thumb" aria-hidden="true">
          <img src={thumbnailUrl(item.videoId)} alt="" loading="lazy" referrerPolicy="no-referrer" />
        </span>
        <span className="bravatv-card-text">
          <strong className="bravatv-name">{item.title}</strong>
          <span className="bravatv-state">{item.detail}</span>
          <span className="bravatv-title">{item.source}</span>
        </span>
      </button>
    </article>
  );
}

export function VagasCard({ job }) {
  const link = validateJobLink(job.url);
  const regions = (job.regions ?? []).filter((key) => Object.hasOwn(VAGA_REGION_LABELS, key));
  return (
    <li className="carreira-card">
      <h3>{job.title}</h3>
      <p className="career-job-meta">{job.company} · {job.location}</p>
      <p className="career-job-meta">
        {regions.map((key) => (
          <span key={key} className="career-badge">{VAGA_REGION_LABELS[key]}</span>
        ))}
      </p>
      {job.updatedAt ? <p className="career-job-meta">Atualizada pela fonte em {formatDatePtBr(job.updatedAt)}</p> : null}
      {link ? <a href={link} aria-label={`Ver anúncio oficial: ${job.title}, ${job.company}`}>Ver anúncio oficial ↗</a> : null}
    </li>
  );
}

// Chat da demonstração do AtendeAI — robô SIMULADO, 100% no navegador
// (atendeai-simulado.js): responde pela FAQ real validada em 14/12/2026,
// faz transbordo simulado com protocolo DEMO-... quando o caso é sensível
// ou fora da FAQ, diagnostica problemas de equipamento (no máximo 3
// perguntas) e oferece sessão remota simulada em só-visualização. Nenhuma
// chamada de rede, nenhum WhatsApp conectado, nenhum dado real. O chat
// antigo só funcionava com a API local em localhost:8000 e, no site ao
// vivo, mostrava "API de demonstração indisponível".
export const ATENDEAI_SUGGESTIONS = [
  "Quero a segunda via da minha fatura",
  "Quero negociar minha fatura",
  "A luz LOS está vermelha, sem internet",
  "Quero contestar um valor na fatura",
  "Minha impressora está offline, não imprime",
];

// Painel do técnico — visão geral da fila de demonstração. O resumo vem
// primeiro e é calculado da fila fictícia desta página (resumoFila); a
// lista vem depois, com os urgentes no topo; e o cartão da sessão remota
// de exemplo mostra como é um atendimento com a tela compartilhada. Tudo
// é simulação: nenhum número aqui é atendimento real, cliente real ou receita.
export function AtendeAiDashboard({ tickets }) {
  const resumo = resumoFila(tickets);
  const ordenados = ordenarFila(tickets);
  const sessao = sessaoRemotaDeExemplo(tickets);
  return (
    <section aria-labelledby="demo-painel-title">
      <h3 id="demo-painel-title">Painel do técnico — visão geral (demonstração)</h3>
      <p className="react-muted">Resumo calculado da fila fictícia desta página — simulação, não são atendimentos reais.</p>
      <div className="demo-painel-resumo" role="group" aria-label="Resumo da fila de demonstração">
        <div className="demo-painel-stat"><strong>{resumo.totalDoDia}</strong><span>total do dia</span></div>
        <div className="demo-painel-stat"><strong>{resumo.aguardando}</strong><span>aguardando</span></div>
        <div className="demo-painel-stat"><strong>{resumo.resolvidosPeloGuia}</strong><span>resolvidos pelo guia</span></div>
        <div className="demo-painel-stat"><strong>{resumo.sessoesRemotasAtivas}</strong><span>sessões remotas ativas</span></div>
        <div className="demo-painel-stat"><strong>{resumo.urgentes}</strong><span>urgentes</span></div>
      </div>
      <ul className="demo-fila">
        {ordenados.map((ticket) => (
          <li key={ticket.protocolo}>
            {ticket.urgente ? <strong className="demo-fila-urgente">Urgente</strong> : null}{" "}
            <strong>{ticket.protocolo}</strong> · {ticket.cliente} · {ticket.categoria} · {ticket.status}
            {ticket.status === "Aguardando" ? ` · esperando há ${ticket.espera}` : null}
            {ticket.sessaoRemota ? " · sessão remota em visualização" : null}
          </li>
        ))}
      </ul>
      {sessao ? (
        <article className="demo-sessao" aria-labelledby="demo-sessao-title">
          <h4 id="demo-sessao-title">Sessão remota de exemplo — demonstração, dados fictícios</h4>
          <p><strong>Sessão {sessao.id}</strong> · cliente {sessao.cliente} (fictício) · {sessao.categoria} · ticket {sessao.protocolo}</p>
          <ul>
            <li><strong>Modo só-visualização:</strong> o técnico só está vendo a tela — não controla mouse nem teclado.</li>
            <li><strong>Aprovação por sessão:</strong> controle, rede e reinício pedem uma aprovação separada cada um, só para esta sessão.</li>
            <li><strong>Como encerrar:</strong> digite ENCERRAR no chat (ou um clique no RustDesk). Ao encerrar, nada fica instalado e nenhum acesso permanente fica aberto.</li>
          </ul>
        </article>
      ) : null}
    </section>
  );
}

export function AtendeAiChat({ onTransbordo }) {
  const [messages, setMessages] = React.useState([
    { from: "bot", text: "Olá! Sou o atendente de demonstração do AtendeAI. Posso ajudar com 2ª via da fatura, sinal (LOS), reboot, Wi-Fi, APN e problemas de equipamento, como impressora offline. Negociação e contestação vão para um atendente humano, com protocolo. O que aconteceu?" },
  ]);
  const [input, setInput] = React.useState("");
  const [tickets, setTickets] = React.useState(TICKETS_DEMONSTRACAO);
  // Estado da conversa simulada (diagnóstico, nome pendente, sessão
  // remota): vive só nesta página e some ao recarregar.
  const estadoRef = React.useRef(null);
  if (estadoRef.current === null) estadoRef.current = criarEstadoSimulacao();
  const status = "Robô simulado — sem WhatsApp conectado. Nada do que você digita sai desta página.";

  function send(text) {
    const clean = String(text ?? "").trim();
    if (clean.length < 3 || clean.length > 1000) return;
    setMessages((prev) => [...prev, { from: "user", text: clean }]);
    setInput("");
    const resposta = responderSimulado(clean, estadoRef.current);
    setMessages((prev) => [...prev, { from: "bot", text: resposta.resposta }]);
    if (resposta.ticket) {
      setTickets((prev) => [...prev, resposta.ticket]);
    }
    if (resposta.nomeRegistrado) {
      setTickets((prev) => prev.map((ticket) => (ticket.protocolo === resposta.nomeRegistrado.protocolo ? { ...ticket, cliente: resposta.nomeRegistrado.nome } : ticket)));
    }
    if (resposta.tipo === "transbordo") {
      if (onTransbordo) onTransbordo(resposta.protocolo);
    }
  }

  return (
    <section className="demo-chat-card" aria-labelledby="demo-chat-title">
      <div className="demo-chat-header">
        <span className="demo-chat-avatar" aria-hidden="true">A</span>
        <div className="demo-chat-header-text">
          <h2 id="demo-chat-title">AtendeAI — conversa de demonstração</h2>
          <span className="demo-chat-badge">Demonstração · dados fictícios</span>
          <p id="demo-api-status" className="demo-status" role="status">{status}</p>
        </div>
      </div>
      <div id="demo-messages" className="demo-messages" role="log" aria-live="polite" aria-label="Mensagens da demonstração">
        {messages.map((message, index) => (
          <div key={index} className={`demo-message is-${message.from === "user" ? "user" : "assistant"}`}>
            <p>{message.text}</p>
          </div>
        ))}
      </div>
      <p className="demo-sugestoes-titulo">Experimente:</p>
      <div className="demo-sugestoes">
        {ATENDEAI_SUGGESTIONS.map((suggestion) => (
          <button key={suggestion} type="button" onClick={() => void send(suggestion)}>{suggestion}</button>
        ))}
      </div>
      <form
        id="demo-form"
        className="demo-form"
        onSubmit={(event) => { event.preventDefault(); void send(input); }}
      >
        <label className="sr-only" htmlFor="demo-input">Sua mensagem para a demonstração</label>
        <input
          id="demo-input"
          name="mensagem"
          type="text"
          minLength={3}
          maxLength={1000}
          placeholder="Ex.: Minha internet caiu, não tem sinal"
          autoComplete="off"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          required
        />
        <button type="submit" id="demo-send" aria-label="Enviar mensagem" title="Enviar">Enviar</button>
      </form>
      <p className="demo-hint" id="demo-hint">A mensagem precisa ter de 3 a 1000 caracteres.</p>
      <AtendeAiDashboard tickets={tickets} />
      <p className="react-muted">É assim que a equipe enxerga os casos que precisam de um humano. Se o seu caso cair em transbordo no chat, ele entra nesta fila só na sua tela e some ao recarregar a página.</p>
    </section>
  );
}
