import React from "react";
import {
  CATEGORY_LABELS,
  SITE_URL,
  WHATSAPP_CHANNEL,
  CONTACT_EMAIL,
  TV_CATEGORY_LABELS,
  formatDatePtBr,
  validateJobLink,
  VAGA_REGION_LABELS,
} from "./data.js";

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

export function StatCard({ value, label }) {
  const ref = React.useRef(null);
  // O SSR e a primeira renderização do cliente mostram o valor final:
  // a contagem só acontece depois, via efeito, sem quebrar a hidratação.
  const [display, setDisplay] = React.useState(value);

  React.useEffect(() => {
    const parsed = parseStatValue(value);
    if (!parsed || parsed.number === 0) return;
    if (typeof window === "undefined") return;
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
      <strong>{display}</strong>
      <span>{label}</span>
    </div>
  );
}

export function DashboardStats({ newsCount, vagasCount, liveCount }) {
  return (
    <div className="react-stats" role="group" aria-label="Números do Radar">
      <StatCard value="480h" label="planejadas de cursos" />
      <StatCard value="12" label="módulos gratuitos" />
      <StatCard value={String(newsCount)} label="notícias no Radar" />
      {typeof vagasCount === "number" ? <StatCard value={String(vagasCount)} label="vagas abertas" /> : null}
      {typeof liveCount === "number" ? <StatCard value={String(liveCount)} label="canais ao vivo agora" /> : null}
      <StatCard value="R$ 0" label="gratuito, sem conta" />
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
      <p>Todo o conteúdo é gratuito. Contribuir é opcional e não libera aulas ou certificados.</p>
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

// Chat da demonstração do AtendeAI — porta do script inline original
// (atendeai-demo.html): mesma API local, mesmos textos e mesmas sugestões.
export const ATENDEAI_API_BASE_URL = "http://localhost:8000";
export const ATENDEAI_SUGGESTIONS = [
  "Meu pedido está atrasado e ainda não chegou",
  "Quero cancelar meu pedido",
  "Qual o horário de funcionamento?",
];

export function AtendeAiChat() {
  const [messages, setMessages] = React.useState([
    { from: "bot", text: "Olá! Sou o atendente de demonstração. Pode me dizer o que aconteceu com o seu pedido?" },
  ]);
  const [input, setInput] = React.useState("");
  const [status, setStatus] = React.useState("Verificando a API de demonstração…");
  const [apiOk, setApiOk] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(`${ATENDEAI_API_BASE_URL}/`, { signal: AbortSignal.timeout(3000) });
        if (cancelled) return;
        if (response.ok) {
          setApiOk(true);
          setStatus("API de demonstração conectada. Demonstração · dados fictícios.");
        } else {
          setStatus("API de demonstração indisponível no momento. Ligue com: docker compose up -d");
        }
      } catch {
        if (!cancelled) setStatus("API de demonstração indisponível no momento. Ligue com: docker compose up -d");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function send(text) {
    const clean = String(text ?? "").trim();
    if (clean.length < 3 || clean.length > 1000) return;
    setMessages((prev) => [...prev, { from: "user", text: clean }]);
    setInput("");
    if (!apiOk) {
      setMessages((prev) => [...prev, { from: "bot", text: "A API de demonstração está indisponível. No repositório do AtendeAI, ligue a API com docker compose up -d (ela roda na porta 8000)." }]);
      return;
    }
    try {
      const response = await fetch(`${ATENDEAI_API_BASE_URL}/assist`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: clean }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await response.json();
      setMessages((prev) => [...prev, { from: "bot", text: data.reply ?? "Não consegui responder agora. Tente novamente." }]);
    } catch {
      setMessages((prev) => [...prev, { from: "bot", text: "Não consegui falar com a API de demonstração. Verifique se ela está ligada." }]);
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
          placeholder="Ex.: Meu pedido está atrasado e ainda não chegou"
          autoComplete="off"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          required
        />
        <button type="submit" id="demo-send" aria-label="Enviar mensagem" title="Enviar">Enviar</button>
      </form>
      <p className="demo-hint" id="demo-hint">A mensagem precisa ter de 3 a 1000 caracteres.</p>
    </section>
  );
}
