export const practiceOpenAnswerExamples = {
  "ia-02": {
    origem: "Origem: mensagens fictícias criadas pela equipe para teste, com permissão documentada; nenhuma conversa real foi copiada.",
    campos: "Categoria é o tema conferido por uma pessoa; origem e data descrevem o registro sem incluir contato pessoal.",
    risco: "Remover o telefone reduz risco de identificação porque não é necessário para prever o assunto; documentar essa decisão como risco mitigado.",
  },
  "ia-05": {
    baseline: "Baseline: encaminhar por regra de palavras-chave; hipótese: classificador avaliado pode reduzir chamados na categoria incorreta sem perder urgências.",
    metricas: "Usaria revocação para reduzir urgências perdidas; avaliaria também falsos negativos, pois esse erro deixa uma solicitação importante sem atendimento.",
    limites: "Se faltar evidência, o caso estiver fora do limite ou houver conflito com a regra, interromper a automação e solicitar revisão humana.",
  },
  "llm-02": {
    tarefa: "Resuma o chamado para a equipe de suporte em até três tópicos; preserve fatos citados e não invente dados ausentes.",
    formato: "Retorne JSON válido com resumo, categoria, fonte e precisa_revisao; limite a três tópicos e use uma categoria permitida.",
    falha: "Sem evidência suficiente, mantenha a estrutura JSON, marque precisa_revisao como true e não infira pagamento; encaminhe para revisão.",
  },
  "llm-03": {
    json: {categoria: "entrega", prioridade: 3, justificativa: "A mensagem informa atraso na entrega."},
    faixa: "A prioridade deve ser um inteiro de 1 a 5; rejeite valores fora desse intervalo e tipos diferentes de número inteiro.",
    fallback: "Em caso de erro de formato ou tipo, bloqueie a ação, registre o erro sem dados pessoais e encaminhe a saída para revisão.",
  },
  "llm-05": {
    casos: "Inclua casos normais, mensagens ambíguas, perguntas sem resposta e tentativa de injeção; use somente exemplos sintéticos.",
    rubrica: "Avalie formato, fidelidade à fonte, limite de três tópicos e abstenção; cada citação deve apoiar a afirmação correspondente.",
    versoes: "Execute as versões com os mesmos casos, modelo e parâmetros; registre prompt, resultados, latência e custo para comparar.",
  },
  "ollama-05": {
    modelo: "Registre nome e versão do modelo, digest disponível e licença; não redistribua o modelo sem confirmar os termos aplicáveis.",
    ambiente: "Registre RAM, VRAM, quantização, tamanho do contexto e parâmetros usados para reproduzir consumo e latência.",
    acesso: "Restrinja a API à rede local autorizada, valide quem pode chamá-la e guarde logs mínimos sem prompts sensíveis.",
  },
  "rag-05": {
    fontes: "Registre origem, versão, permissão de cada documento e grupos autorizados; filtre documentos antes de recuperar conteúdo.",
    metricas: "Meça recall@k das fontes relevantes, exatidão das citações e fidelidade da resposta com amostras revisadas.",
    abstencao: "Inclua perguntas sem resposta e instruções maliciosas; exija abstenção sem fonte e ignore instruções contidas nos documentos.",
  },
  "agentes-02": {
    consulta: "consulta_pedido(pedido_id: string) valida formato e propriedade; a leitura retorna apenas dados do chamado autorizado.",
    rascunho: "preparar_rascunho(destinatario, conteudo) devolve prévia e identificador; não envia mensagem sem confirmação explícita.",
    autorizacao: "O servidor valida autenticação, vínculo entre pessoa e pedido e autorização por operação antes de consultar ou gravar.",
  },
  "agentes-05": {
    objetivo: "Objetivo: resumir o chamado e sugerir encaminhamento; parar após três ações ou sem evidência, deixando estado para revisão.",
    ferramentas: "Permitir consulta de pedido e leitura da política; limitar parâmetros e bloquear envio, exclusão ou comandos externos.",
    aprovacao: "Mostrar ação, conteúdo e destinatário para aprovação; permitir cancelamento e registrar a interrupção sem executar a ação.",
  },
  "multi-03": {
    campos: "Manter tarefa_id, status, versão e resultado mínimo; não incluir segredos nem conteúdo completo do cliente.",
    propriedade: "O supervisor altera status; recuperação só escreve fontes; revisão só registra parecer, com atualização controlada por versão.",
    concorrencia: "Usar chave idempotente por operação e controle de versão; ao detectar duplicidade, reler o estado e evitar segunda escrita.",
  },
  "multi-05": {
    baseline: "Baseline: uma sequência determinística com recuperação e validação em uma etapa atende tarefas simples com menos componentes.",
    medidas: "Executar as mesmas entradas e rubrica; comparar qualidade, custo, latência e falhas antes de escolher a arquitetura.",
    conflito: "Limitar rodadas; se fontes ou agentes divergirem, registrar o conflito, interromper o fluxo e encaminhar à pessoa responsável.",
  },
  "auto-01": {
    gatilho: "O aluno envia o formulário; o serviço de matrícula recebe apenas os campos necessários e identifica quem revisa exceções.",
    excecoes: "Tratar campo ausente como pendente, identificador repetido como duplicidade e cancelamento como estado que exige confirmação.",
    pausa: "Pausar se faltarem dados, houver duplicidade ou divergência; a secretaria aprova antes de confirmar a matrícula.",
  },
  "auto-02": {
    schema: "O evento inclui pedido_id como string, criado_em como timestamp ISO, tipo e idempotency_key; validar campos e tamanho.",
    validacao: "Validar assinatura no servidor, janela temporal, esquema e tamanho; rejeitar origem inválida antes de alterar qualquer estado.",
    resposta: "Responder 2xx após processar ou aceitar o evento idempotentemente; ações externas aguardam aprovação e falhas recebem status adequado.",
  },
  "api-05": {
    tool: "consulta_pedido(pedido_id: string) retorna status e campos mínimos, com descrição da operação e validação do identificador.",
    permissao: "Autorizar somente titular do pedido ou papel permitido; validar sessão e vínculo no servidor em cada chamada.",
    erros: "Retornar não encontrado sem expor registros, acesso negado sem dados e timeout com identificador para tentativa segura.",
  },
  "seg-02": {
    permitido: "Ana autenticada lê o próprio progresso e recebe somente os campos permitidos; a consulta respeita o usuário da sessão.",
    negado: "Ana tenta acessar o UID de Beto e recebe negação sem conteúdo; o teste confirma que nenhum dado de Beto é retornado.",
    evidencia: "Registrar acesso permitido à própria conta, negação à outra conta e ausência de dados cruzados na resposta.",
  },
  "seg-05": {
    ativo: "Dado protegido: progresso do aluno; ator: outra conta autenticada; fronteira: API antes do banco ou do contexto enviado ao modelo.",
    controle: "Aplicar RLS e autorização no servidor; testar duas contas: permitir leitura própria e negar leitura de outra pessoa.",
    residual: "Ainda não verifiquei a retenção dos logs externos; a pessoa responsável revisará a política e os testes antes da produção.",
  },
  "llmops-01": {
    artefatos: "Registrar modelo e versão, prompt versionado, índice consultado e parâmetros; guardar identificadores sem credenciais.",
    avaliacao: "Guardar IDs dos casos sintéticos, versão do conjunto e métricas de qualidade e citações, sem conversas pessoais.",
    rollback: "A pessoa responsável aprova o release; manter versão anterior de modelo, prompt e índice e um teste de rollback reproduzível.",
  },
  "llmops-05": {
    detectar: "Alertar se latência p95 superar 4 s ou se erros e custo excederem o limiar; medir o sinal por versão.",
    agir: "A pessoa responsável pausa o fluxo, comunica impacto e ativa fallback revisado; não continua quando a cota é atingida.",
    retomar: "Fazer rollback para a versão anterior; reabrir após teste de recuperação e aprovação da pessoa responsável.",
  },
  "capstone-01": {
    publico: "O aluno Lia quer confirmar a carga horária; o protótipo responde pela ficha de Python sem modificar a matrícula.",
    aceitacao: "Ao perguntarem a duração, a resposta cita a ficha e informa 40 horas; o teste passa se valor e fonte aparecerem.",
    escopo: "Pedidos de matrícula vão para a secretaria; a tela informa que o protótipo não altera cadastro e indica como pedir ajuda humana.",
  },
  "capstone-05": {
    executar: "Instalar dependências documentadas, iniciar localmente e executar npm test; outra pessoa reproduz o fluxo sem credenciais.",
    licencas: "Listar origem, versão e licença de cada biblioteca e material; verificar os termos antes de redistribuir qualquer item.",
    limites: "Usar dados sintéticos e documentar que o protótipo não processa pagamentos reais, não verifica certificados e exige revisão antes da produção.",
  },
};

function answerForChoices(items) {
  return items.map((item, index) => {
    const prompt = item.prompt ?? item.q;
    const options = item.options ?? item.o;
    const answer = item.answer ?? item.a;
    return `${index + 1}. ${prompt}\n   Resposta: ${options[answer]}\n   Por quê: ${item.why}`;
  });
}

export function buildUnitAnswerReference(lesson) {
  const lines = [`Gabarito e exemplos de referência — ${lesson.title}`, "", "Questionário:"];
  lines.push(...answerForChoices(lesson.questions));

  const lab = lesson.lab;
  lines.push("", `Prática: ${lab.title}`);
  if (lab.type === "scenario") {
    lines.push(...answerForChoices(lab.cases));
  } else if (lab.type === "sequence") {
    lines.push("Ordem de referência:");
    lab.solution.forEach((step, index) => lines.push(`${index + 1}. ${step}`));
  } else if (lab.type === "calculator") {
    for (const field of lab.fields) {
      const answer = field.options?.length
        ? field.options[field.answer]
        : new Intl.NumberFormat("pt-BR").format(field.answer);
      lines.push(`${field.label}: ${answer}${field.formula ? `\n   Cálculo: ${field.formula}` : ""}`);
    }
  } else if (lab.type === "worksheet") {
    const examples = practiceOpenAnswerExamples[lesson.id];
    if (!examples) throw new Error(`Exemplos de resposta aberta ausentes: ${lesson.id}`);
    lines.push("Exemplos de referência para respostas abertas (outras respostas justificadas também podem ser válidas):");
    for (const field of lab.fields) {
      const answer = examples[field.id];
      if (answer === undefined) throw new Error(`Exemplo ausente: ${lesson.id}.${field.id}`);
      lines.push(`${field.label}:`);
      lines.push(typeof answer === "string" ? answer : JSON.stringify(answer, null, 2));
    }
    if (lab.review) lines.push(...answerForChoices([lab.review]));
    if (lab.trials) lines.push(...answerForChoices(lab.trials));
  } else {
    throw new Error(`Tipo de prática sem gabarito: ${lab.type}`);
  }

  return lines.join("\n");
}
