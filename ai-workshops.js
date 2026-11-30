export const workshopRoute = 'oficinas-ia';
export const workshopTitle = 'Automação com IA na prática';

const workshops = [
  {
    title: 'Da pauta ao primeiro prompt',
    focus: 'IA generativa e redes neurais',
    lessons: ['ia-03', 'llm-02'],
    brief: 'Uma biblioteca vai anunciar uma oficina de fotografia. A pauta confirma o sábado às 14h e ainda não informa o local. Um modelo de linguagem pode completar a frase com um endereço plausível. Oriente o modelo a deixar a lacuna visível e compare cada afirmação com a pauta.',
    projects: [
      ['Cartão de pauta', 'Use a pauta acima no Claude ou em outro assistente. Peça uma legenda de até 25 palavras e uma lista das informações que faltam. Mude o dia na fonte e repita.', 'As duas legendas acompanham a data da respectiva fonte. Nenhuma inventa o endereço. Guarde o prompt e os dois resultados.'],
      ['Um neurônio no papel', 'Represente “tem transcrição” e “tem autorização” por 0 ou 1. Construa em Python um neurônio de limiar com soma ponderada e saída 1 quando a soma atingir 2. Comece com os dois pesos iguais a 1.', 'Teste as quatro combinações. Só (1, 1) libera o rascunho. Troque um peso por 0 e explique qual previsão mudou.'],
    ],
  },
  {
    title: 'Preparar a entrada e o ambiente',
    focus: 'HTTP, JSON e Docker',
    lessons: ['api-01', 'auto-02'],
    brief: 'Um webhook avisa que chegou uma pauta. O corpo JSON leva o texto e o estado da autorização. Um identificador estável permite reconhecer o reenvio da mesma pauta. No notebook, o contêiner executa o n8n e o volume guarda os fluxos entre execuções.',
    projects: [
      ['Contrato de entrada', 'Escreva um exemplo de POST /pautas com id, transcricao e autorizacao. Defina os campos obrigatórios e documente a resposta para entrada válida e para um tipo incorreto.', 'Outra pessoa consegue montar um pedido válido a partir do exemplo e prever o erro ao trocar a transcrição por um número.'],
      ['Bancada em contêiner', 'Com o Docker em execução, use o comando abaixo, abra http://localhost:5678, configure o acesso local e salve um fluxo. Pare o contêiner com Ctrl+C e execute o mesmo comando.', 'O fluxo salvo reaparece ao usar o mesmo volume. Registre o nome do volume e a versão exibida pelo n8n.'],
    ],
    command: 'docker run --rm -it --name brava-oficina -p 127.0.0.1:5678:5678 -v brava_oficina:/home/node/.n8n n8nio/n8n',
    reference: ['Guia de instalação do n8n com Docker', 'https://docs.n8n.io/hosting/installation/docker/'],
  },
  {
    title: 'Construir o fluxo editorial',
    focus: 'n8n, condições e mídias',
    lessons: ['auto-01', 'auto-03'],
    brief: 'O gatilho manual entrega uma pauta de exemplo. A primeira condição verifica se há autorização. Somente a pauta autorizada chega à segunda condição, que verifica se existe texto para editar. A saída é uma fila de trabalho para a equipe da biblioteca.',
    projects: [
      ['Triagem de pautas', 'Experimente as combinações na bancada desta página. Baixe o fluxo, importe o JSON no n8n e altere os campos do nó “Pauta de exemplo”. Execute o gatilho manual para cada combinação.', 'As quatro combinações alcançam os mesmos destinos que a bancada. Registre qual condição impede a pauta de chegar à etapa de edição.'],
      ['Controle de reenvio', 'Amplie o fluxo com um registro de IDs de pauta já aceitos. Processe as entradas A, A, B. Guarde o registro entre duas execuções.', 'A segunda ocorrência de A fica registrada como repetida e a fila tem duas pautas. Repita A após reiniciar o fluxo e confira o resultado.'],
      ['Roteiro em camadas', 'Escreva uma fala fictícia de oito segundos. Monte uma tabela com início, fim, imagem, narração e legenda. Troque apenas a narração e indique quais legendas precisam de revisão.', 'Os intervalos cobrem os oito segundos e cada legenda acompanha a fala correspondente. Entregue a tabela e uma prévia ou sequência de quadros.'],
    ],
  },
  {
    title: 'Dar fontes e limites ao agente',
    reference: ['Guia do nó MCP Client Tool', 'https://docs.n8n.io/integrations/builtin/cluster-nodes/sub-nodes/n8n-nodes-langchain.toolmcp/'],
    focus: 'RAG, MCP, memória e supervisão',
    lessons: ['rag-04', 'api-04', 'agentes-03'],
    brief: 'A agenda da biblioteca contém horários oficiais. No RAG, o sistema busca um trecho dessa agenda antes de redigir. Uma ferramenta de leitura via MCP pode consultar a turma atual. A memória guarda o ID da pauta para retomar a revisão. Publicar a legenda exige a decisão de uma pessoa.',
    projects: [
      ['Busca com evidência', 'Crie três trechos de agenda com título e data. Faça o assistente recuperar um trecho para cada pergunta. Inclua uma pergunta sobre um horário ausente.', 'Cada horário informado aponta para a linha que o comprova. A pergunta sem fonte fica pendente.'],
      ['Consulta com MCP', 'Desenhe a ferramenta consultar_oficina, com um ID de entrada e saída contendo dia e horário. Simule uma resposta para ID válido, ID desconhecido e tempo esgotado. Para a extensão no n8n, conecte o nó MCP Client Tool ao agente e disponibilize apenas a ferramenta de consulta.', 'Entregue o contrato e as três respostas. Só o caso de ID válido autoriza informar o horário.'],
      ['Fila de aprovação', 'Agrupe mensagens pelo ID da pauta. Mantenha o rascunho pendente entre duas sessões simuladas. Antes de publicar, confira se o editor aprovou exatamente essa versão.', 'Aprovar a versão 1 e depois editar o texto devolve a versão 2 para revisão. Guarde o histórico de estados com IDs fictícios.'],
    ],
  },
  {
    title: 'Operar e entregar para a equipe',
    focus: 'Produção, privacidade e comunicação',
    lessons: ['auto-04', 'llmops-04', 'capstone-05'],
    brief: 'Imagine que a nova versão do fluxo mandou três pautas válidas para a fila errada. Antes da liberação, mantenha uma cópia recuperável dos dados da instância e guarde as credenciais fora do repositório. O plantão precisa identificar a versão, pausar a entrada, restaurar o fluxo anterior e conferir a fila. Um registro com ID fictício, etapa e resultado já permite investigar o caso sem copiar o conteúdo da pauta.',
    projects: [
      ['Painel de operação', 'Monte um lote com dez pautas fictícias, incluindo duas sem autorização. Conte entradas e destinos. Registre o tempo por etapa e escreva um alerta para divergência na soma.', 'A soma dos destinos é dez. O relatório permite localizar as duas pausas por ID e omite o texto das pautas.'],
      ['Ensaio de reversão', 'Exporte duas versões do fluxo n8n. Introduza uma condição invertida na cópia de teste, reproduza o desvio e recupere a versão anterior. Escreva o aviso que enviaria ao plantão.', 'O mesmo lote volta aos destinos esperados. O README do portfólio contém comandos de reprodução, evidência do teste e uma nota com impacto, responsável e próxima verificação.'],
    ],
  },
];

const resources = [
  ['Anthropic', 'AI Fluency', 'Pratique delegação e revisão com Claude. A página do curso descreve o quiz e o selo de conclusão.', 'https://academy.claude.com/courses/ai-fluency-framework-foundations'],
  ['OpenAI Academy', 'Fundamentos de IA', 'Exercite instruções, contexto e revisão no ChatGPT. Consulte a avaliação na plataforma da OpenAI.', 'https://academy.openai.com/public/courses/ai-foundations-juzjs'],
  ['Google Skills', 'Introdução à IA generativa', 'Percurso do Google Cloud em português sobre modelos de linguagem e uso responsável de IA.', 'https://www.skills.google/paths/118?locale=pt_BR'],
  ['IBM SkillsBuild', 'Fundamentos da Inteligência Artificial', 'Procure este título no catálogo de credenciais. A IBM lista a opção em português do Brasil.', 'https://skillsbuild.org/pt-br/digital-credentials'],
];

const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
const searchIndex = normalize([
  workshopTitle, 'oficinas projetos portfólio GitHub certificações externas áudio vídeo algoritmo',
  ...workshops.flatMap(item => [item.title, item.focus, item.brief, ...item.projects.map(([title]) => title)]),
  ...resources.flatMap(([provider, title]) => [provider, title]),
].join(' '));

export function matchesWorkshopSearch(term) {
  return normalize(term).trim().split(/\s+/).every(word => searchIndex.includes(word));
}

const outcomes = {
  revisar: ['Conferir autorização', 'A primeira condição pausou a pauta. O editor precisa confirmar o uso do material antes de tratar o texto.'],
  transcrever: ['Pedir transcrição', 'O material tem autorização, mas o campo de texto está vazio. Peça a transcrição antes de preparar a legenda.'],
  rascunho: ['Preparar rascunho', 'Há autorização e texto. A equipe pode redigir a legenda e enviá-la para revisão editorial.'],
};

export function editorialRoute(permission, transcript) {
  if (permission !== 'confirmada') return 'revisar';
  return transcript.trim() ? 'rascunho' : 'transcrever';
}

function workshopMarkup(item, index, courseById, completed) {
  const lessons = item.lessons.map(id => {
    const title = courseById.get(id).title;
    return `<li><a href="#${id}">${title}</a>${completed.includes(id) ? ' · Concluída' : ''}</li>`;
  }).join('');
  const projects = item.projects.map(([title, task, check]) => `<li><h4>${title}</h4><p>${task}</p><p class="workshop-check"><strong>Confira sua entrega.</strong> ${check}</p></li>`).join('');
  return `<details class="workshop-stage">
    <summary><span><strong>${item.title}</strong><small>${item.focus}</small></span></summary>
    <div class="workshop-body"><p>${item.brief}</p>
      <h3>Desafios de portfólio</h3><ul class="workshop-projects">${projects}</ul>
      ${item.command ? `<pre class="workshop-command"><code>${item.command}</code></pre>` : ''}
      ${item.reference ? `<p><a href="${item.reference[1]}">${item.reference[0]}</a></p>` : ''}
      <h3>Aulas da formação</h3><ul>${lessons}</ul>
      ${index === 3 ? '<a href="#trilha-arquitetura-ia">Experimentar o laboratório de agentes e matrícula →</a>' : ''}
    </div>
  </details>`;
}

export function workshopsMarkup(courseById, completed) {
  return `<article class="workshop-page">
    <a class="back-link" href="#cursos">← Catálogo de cursos</a>
    <header class="workshop-intro"><h1>${workshopTitle}</h1>
      <p class="lesson-lead">Uma biblioteca recebe áudios para divulgar suas oficinas. Transforme uma pauta autorizada em rascunho de legenda e descubra quando o fluxo deve parar para revisão.</p>
      <button type="button" class="quiet-button" id="workshop-jump">Ir para a bancada n8n ↓</button>
    </header>
    <div class="workshop-grid">
      <section aria-labelledby="workshop-plan"><h2 id="workshop-plan">Percurso de oficinas</h2>
        <p>Escolha uma oficina e use os desafios para montar seu portfólio no GitHub. As aulas vinculadas contam no progresso da formação.</p>
        ${workshops.map((item, index) => workshopMarkup(item, index, courseById, completed)).join('')}
      </section>
      <section class="editorial-lab" aria-labelledby="editorial-title">
        <p class="eyebrow">LABORATÓRIO N8N</p><h2 id="editorial-title" tabindex="-1">Triagem de pautas</h2>
        <p>Experimente a regra no navegador. Altere a entrada e preveja a próxima tarefa da equipe.</p>
        <form id="editorial-form">
          <label for="editorial-permission">Autorização de uso</label>
          <select id="editorial-permission" name="permission"><option value="pendente">Pendente</option><option value="confirmada">Confirmada</option></select>
          <label for="editorial-text">Transcrição da pauta</label>
          <textarea id="editorial-text" name="transcript" rows="2" maxlength="600" placeholder="Deixe em branco para testar uma pauta sem texto.">A oficina de fotografia será no sábado, às 14h.</textarea>
          <label for="editorial-prediction">Que tarefa deve sair?</label>
          <select id="editorial-prediction" name="prediction" required><option value="">Escolha um destino</option>${Object.entries(outcomes).map(([key, [label]]) => `<option value="${key}">${label}</option>`).join('')}</select>
          <button type="submit">Testar fluxo</button>
          <output id="editorial-output" role="status" aria-live="polite"></output>
        </form>
        <details class="workshop-download"><summary>Executar no n8n</summary><p>Baixe o JSON e escolha <strong>Import from File</strong> no menu do editor n8n. Execute o fluxo, abra “Pauta de exemplo” e troque a autorização entre <code>pendente</code> e <code>confirmada</code>. Experimente também apagar o texto.</p><a href="./triagem-de-pautas.json" download>Baixar fluxo n8n (.json)</a></details>
      </section>
    </div>
    <section class="workshop-resources" aria-labelledby="external-study"><h2 id="external-study">Cursos complementares de IA</h2>
      <p>Inscrições, avaliações e credenciais seguem as condições de cada instituição.</p>
      <ul>${resources.map(([provider, title, note, href]) => `<li><small>${provider}</small><a href="${href}">${title}</a><p>${note}</p></li>`).join('')}</ul>
    </section>
  </article>`;
}

export function bindEditorialLab(form) {
  const output = form.querySelector('output');
  form.addEventListener('input', () => { output.replaceChildren(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const answers = new FormData(form);
    const route = editorialRoute(answers.get('permission'), answers.get('transcript'));
    const [label, explanation] = outcomes[route];
    const verdict = document.createElement('strong');
    verdict.textContent = (route === answers.get('prediction') ? 'Previsão correta. ' : 'O fluxo escolheu outro destino. ') + label + '.';
    output.replaceChildren(verdict, document.createTextNode(explanation));
  });
}
