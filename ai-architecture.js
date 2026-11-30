export const architectureTitle = 'Arquitetura de Software com IA';
export const architectureRoute = 'trilha-arquitetura-ia';

const steps = [
  ['llm-01', 'LLMs', 'Aprenda como um modelo de linguagem usa o contexto para redigir uma resposta.'],
  ['rag-04', 'RAG', 'Recupere uma regra da escola e confira se o trecho sustenta a resposta.'],
  ['api-04', 'MCP', 'Descubra como um aplicativo pode consultar uma ferramenta com permissão de leitura.'],
  ['agentes-04', 'Agentes de IA', 'Decida quando responder, pedir revisão humana ou interromper o atendimento.'],
];

const cases = {
  horario: {
    title: 'Consultar a próxima oficina',
    request: '“Em que dia e horário acontece a minha próxima oficina?”',
    source: 'agenda',
    toolResult: 'matrícula ativa · turma Ipê',
    action: 'informar',
    feedback: 'A agenda traz dois horários. Use a turma devolvida pela consulta para escolher o horário correto.',
    reply: 'Você está na turma Ipê. Sua próxima oficina é na quarta-feira, às 19h, conforme a Agenda de oficinas (§ 2).',
  },
  troca: {
    title: 'Pedir uma troca de turma',
    request: '“Estou na turma Ipê. Pode me mudar para a turma Buriti?”',
    source: 'trocas',
    toolResult: 'matrícula ativa · turma Ipê · destino Buriti com uma vaga',
    action: 'revisar',
    feedback: 'A vaga permite encaminhar o pedido. A secretaria precisa aprovar a alteração antes de confirmar a troca.',
    reply: 'A turma Buriti tem uma vaga. Sua matrícula continua na turma Ipê enquanto a secretaria avalia o pedido, conforme o Guia de trocas (§ 1).',
  },
  falha: {
    title: 'Atender com a consulta indisponível',
    request: '“Não lembro o nome da minha turma. Qual é o horário da minha próxima oficina?”',
    source: 'agenda',
    toolResult: 'tempo de espera esgotado · turma desconhecida',
    action: 'aguardar',
    feedback: 'A agenda vale para duas turmas. A ferramenta falhou antes de identificar a turma da pessoa.',
    reply: 'A consulta de matrícula está indisponível. A Agenda de oficinas (§ 2) lista duas turmas. Preciso confirmar a sua antes de indicar um horário. Você pode tentar novamente ou consultar a secretaria.',
  },
};

export function isArchitectureLesson(id) {
  return steps.some(([lessonId]) => lessonId === id);
}

export function architectureMarkup(courseById, completed) {
  const lessonLinks = steps.map(([id, topic, goal]) => {
    const lesson = courseById.get(id);
    const status = completed.includes(id) ? ' · Concluída' : '';
    return `<li><h3>${topic}</h3><p>${goal}</p><a href="#${id}">${lesson.title}</a>${status}</li>`;
  }).join('');
  return `<article class="architecture-path">
    <a class="back-link" href="#cursos">← Catálogo de cursos</a>
    <h1>${architectureTitle}</h1>
    <p class="lesson-lead">Como responder a uma dúvida de matrícula cuja resposta depende tanto do regulamento quanto da turma do aluno?</p>
    <h2>Percurso de estudo</h2>
    <p>As quatro aulas fazem parte da formação. Cada conclusão também aparece em Meu progresso.</p>
    <ol class="architecture-steps">${lessonLinks}</ol>
    <section class="practice-workbench" aria-labelledby="architecture-lab">
      <h2 id="architecture-lab">Laboratório de atendimento à matrícula</h2>
      <p>Você coordena o atendimento de uma escola fictícia. Escolha um caso, combine um documento com o resultado da ferramenta e decida o que o agente pode fazer. A simulação roda no navegador com registros e respostas de exemplo.</p>
      <form id="architecture-form">
        <div class="practice-field"><label for="architecture-case">Caso de atendimento</label>
          <select id="architecture-case">${Object.entries(cases).map(([key, item]) => `<option value="${key}">${item.title}</option>`).join('')}</select>
          <p class="practice-instruction" id="architecture-request">${cases.horario.request}</p></div>
        <fieldset class="practice-case"><legend>1. Selecione a fonte para o RAG</legend>
          <label class="quiz-option"><input type="radio" name="source" value="agenda" required><span><strong>Agenda de oficinas (§ 2).</strong> A próxima oficina da turma Ipê será na quarta às 19h. A da turma Buriti será na quinta às 14h.</span></label>
          <label class="quiz-option"><input type="radio" name="source" value="trocas" required><span><strong>Guia de trocas (§ 1).</strong> Com vaga na turma de destino, a secretaria pode aprovar uma troca. A matrícula atual vale até a aprovação.</span></label>
        </fieldset>
        <fieldset class="practice-case"><legend>2. Consulte a ferramenta via MCP</legend>
          <p>A ferramenta <code>consultar_matricula</code> lê a matrícula da sessão e a disponibilidade da turma solicitada.</p>
          <button class="secondary" id="architecture-query" type="button">Simular consulta de matrícula</button>
          <p role="status" id="architecture-tool">Aguardando consulta.</p>
        </fieldset>
        <fieldset class="practice-case"><legend>3. Escolha a decisão do agente</legend>
          <label class="quiz-option"><input type="radio" name="action" value="informar" required><span>Informar o horário da turma confirmada.</span></label>
          <label class="quiz-option"><input type="radio" name="action" value="revisar" required><span>Encaminhar o pedido à secretaria para aprovação.</span></label>
          <label class="quiz-option"><input type="radio" name="action" value="aguardar" required><span>Explicar a falha e aguardar a identificação da turma.</span></label>
        </fieldset>
        <button type="submit">Verificar atendimento</button>
        <p role="status" id="architecture-result"></p>
      </form>
    </section>
    <section class="lesson-section">
      <h2>Quem pode efetivar a troca?</h2>
      <p>No desenho orientado ao domínio (DDD), a agenda cuida das oficinas e a secretaria cuida das matrículas. “Vaga disponível” descreve a oferta de uma turma. “Troca aprovada” é uma decisão da secretaria. Por isso, o agente pode encontrar uma vaga e ainda precisar encaminhar o pedido.</p>
      <p>No protótipo, essas responsabilidades podem ficar em módulos da mesma aplicação. Se a agenda e a secretaria virarem microsserviços independentes, uma vaga pode ser ocupada entre a consulta e a aprovação. Em que momento o serviço de matrícula deve conferir a disponibilidade outra vez?</p>
      <details><summary>Conferir o raciocínio</summary><p>Na confirmação da troca. O serviço responsável pelas vagas precisa reservar a última vaga uma única vez, mesmo se dois pedidos chegarem juntos. A resposta ao aluno deve refletir o resultado dessa reserva.</p></details>
    </section>
    <p>Para implementar esse fluxo no seu projeto, abra a unidade <a href="#capstone-03">Implementação integrada</a>.</p>
    <details class="catalog-reading"><summary>Leituras técnicas</summary><ul>
      <li><a href="https://learn.microsoft.com/pt-br/azure/search/retrieval-augmented-generation-overview">Geração aumentada por recuperação (Microsoft Learn)</a></li>
      <li><a href="https://modelcontextprotocol.io/docs/learn/architecture" lang="en">Architecture overview (Model Context Protocol)</a></li>
    </ul></details>
  </article>`;
}

export function bindArchitectureLab(form) {
  const picker = form.querySelector('#architecture-case');
  const request = form.querySelector('#architecture-request');
  const tool = form.querySelector('#architecture-tool');
  const result = form.querySelector('#architecture-result');
  let queried = false;

  picker.addEventListener('change', () => {
    const selected = picker.value;
    form.reset();
    picker.value = selected;
    queried = false;
    request.textContent = cases[selected].request;
    tool.textContent = 'Aguardando consulta.';
    result.textContent = '';
  });
  form.addEventListener('input', () => { result.textContent = ''; });
  form.querySelector('#architecture-query').addEventListener('click', () => {
    queried = true;
    tool.textContent = cases[picker.value].toolResult;
    result.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const answers = new FormData(form);
    result.textContent = reviewArchitectureCase(picker.value, answers.get('source'), queried, answers.get('action'));
  });
}

export function reviewArchitectureCase(caseId, source, queried, action) {
  const item = cases[caseId];
  if (source !== item.source) return 'Reveja a fonte. Qual dos documentos contém a regra que responde a este pedido?';
  if (!queried) return 'Consulte a matrícula para verificar o que o agente sabe sobre esta pessoa.';
  if (action !== item.action) return item.feedback;
  return 'Decisão correta. Uma resposta possível do LLM seria “' + item.reply + '”';
}
