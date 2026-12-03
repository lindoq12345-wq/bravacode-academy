export const openCourses = [
  {
    id: 'stanford-cs329a',
    provider: 'BravaCode Academy · Referência Stanford CS329A',
    title: 'Agentes de IA em português',
    subject: 'agentes de IA',
    format: 'Curso gratuito · 9 aulas com exercícios em português',
    description: 'Descubra como um agente consulta ferramentas, muda de plano e verifica se cumpriu uma tarefa. Estude em português e aprofunde cada tema com um vídeo de Stanford em inglês.',
    keywords: 'Self-Improving AI Agents inteligência artificial curso grátis gratuito agentes autônomos LLM aprendizado por reforço',
    officialUrl: 'https://cs329a.stanford.edu/'
  },
  {
    id: 'cs50',
    subject: 'cibersegurança',
    provider: 'Harvard OpenCourseWare',
    title: 'CS50 de Harvard · Introdução à cibersegurança',
    format: '5 aulas em inglês · Guia da BravaCode em português',
    description: 'Aprenda a proteger contas, dados, sistemas e aplicativos. No projeto final do CS50, você analisa um incidente real.',
    keywords: "CS50's Introduction to Cybersecurity segurança digital segurança da informação privacidade",
    officialUrl: 'https://cs50.harvard.edu/cybersecurity/'
  },
  {
    id: 'freecodecamp-html',
    subject: 'HTML',
    provider: 'freeCodeCamp.org',
    title: 'Introdução ao HTML com Nielda Karla',
    format: 'Videoaula em português · Para iniciantes',
    description: 'Crie sua primeira página com títulos, parágrafos e links. Assista à aula do freeCodeCamp e pratique HTML aqui na Academy.',
    keywords: 'free code camp html5 programação web português brasil',
    officialUrl: 'https://www.freecodecamp.org/portuguese/learn/'
  }
];

const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');

export function findOpenCourses(term) {
  const words = normalize(term).trim().split(/\s+/);
  return openCourses.filter(course => {
    const text = normalize([course.provider, course.title, course.format, course.description, course.keywords].join(' '));
    return words.every(word => text.includes(word));
  });
}

export const cs50Lessons = [
  {
    title: 'Proteção de contas',
    guide: 'Ao entrar no e-mail, você prova quem é. Já a permissão para abrir uma pasta depende do que aquela conta pode fazer. Observe essa diferença entre autenticação e autorização durante a aula.',
    question: 'Se a senha do seu e-mail vazasse hoje, o que ainda impediria outra pessoa de entrar?',
    video: 'kUovJpWqEMk?screen=OMn51NJ5s1g'
  },
  {
    title: 'Proteção de dados',
    guide: 'Imagine que você perdeu o notebook. A criptografia do disco ajuda a manter os arquivos em sigilo. Uma cópia de segurança ajuda a recuperá-los. Cada medida resolve uma parte diferente do problema.',
    question: 'Se a única cópia de um arquivo estiver no disco criptografado que você perdeu, como vai recuperá-lo?',
    video: 'X3DVaMnl5n8?screen=wX596_AIFf8'
  },
  {
    title: 'Proteção de sistemas',
    guide: 'Pense em um computador compartilhado. Quem precisa instalar programas? Quem precisa apenas abrir documentos? Acompanhe a aula procurando maneiras de limitar o acesso de cada conta às tarefas que ela executa.',
    question: 'Quais tarefas do seu dia realmente precisam de uma conta de administrador?',
    video: '9phdZjF8qOk?screen=fJ9GD9jOhdQ'
  },
  {
    title: 'Proteção de software',
    guide: 'Um formulário de matrícula pede uma quantidade de vagas. O que deve acontecer se alguém digitar letras ou um número negativo? Use esse exemplo para pensar em como o programa verifica os dados que recebe.',
    question: 'Que mensagem ajudaria alguém a corrigir uma entrada inválida sem expor dados de outra pessoa?',
    video: '5rsKrTh3fAo?screen=HFXNKld32Cs'
  },
  {
    title: 'Privacidade',
    guide: 'Um aplicativo de mapas pode usar sua localização para mostrar um trajeto. Guardar o histórico desse trajeto é uma decisão separada. Durante a aula, identifique quem coleta cada informação, para qual finalidade e por quanto tempo.',
    question: 'Quais permissões um aplicativo de mapas precisa enquanto você navega? E depois que você chega?',
    video: '6IeqJtudKnk?screen=Zw5RQJ1B-4s'
  }
];

export const stanfordLessons = [
  {
    title: 'Do modelo de linguagem ao agente',
    video: '6YnLB0XbTnI',
    explanation: 'Um modelo de linguagem recebe uma entrada e gera uma resposta. Em um agente, o programa também pode oferecer ferramentas ao modelo e usar o resultado de uma ação para decidir a próxima. O ciclo precisa de um objetivo e de uma condição de parada. Para recomendar uma aula, por exemplo, o ciclo pode terminar quando houver uma sugestão compatível com o nível e o tempo do aluno.',
    guide: 'Imagine um assistente que recomenda a próxima aula. Para levar em conta o que você já estudou, ele precisa consultar seu progresso. Identifique o objetivo, a ferramenta e a informação que volta para o modelo.',
    question: 'Que informação o assistente deveria pedir se encontrasse seu histórico vazio?',
    example: 'Ele poderia perguntar o que você já sabe e qual assunto quer aprender antes de indicar uma aula.'
  },
  {
    title: 'Mais tempo para escolher uma resposta',
    video: '-Ggc37xLj_Y',
    explanation: 'Na hora de responder, um sistema pode gastar mais tempo gerando alternativas e conferindo cada uma. Isso se chama aumentar o esforço de inferência. Os parâmetros do modelo continuam os mesmos durante essa busca. O ganho depende do critério de escolha. Se o critério for ruim, o sistema pode gastar mais tempo para escolher uma resposta pior.',
    guide: 'Um agente pode gerar várias soluções antes de responder. Pense em três planos de estudo para uma semana e em como escolher entre eles. Cada tentativa consome tempo.',
    question: 'Se você só tem quatro horas livres, que critério eliminaria um plano logo de saída?',
    example: 'Some a duração das atividades. Um plano de seis horas ultrapassa o tempo disponível, mesmo que aborde todos os temas.'
  },
  {
    title: 'Como verificar uma solução',
    video: 'p7TdPUcPoik',
    explanation: 'Um verificador avalia se uma solução atende a uma condição. Uma calculadora confere um resultado numérico. Para saber se o cálculo representa o pedido, é preciso conferir também como as quantidades foram interpretadas. Em tarefas com várias etapas, localizar a primeira etapa incorreta permite corrigir o restante da solução.',
    guide: 'Um verificador pode conferir a resposta final ou examinar as etapas. Use uma compra de três cadernos a R$ 8 cada para experimentar as duas ideias.',
    question: 'Uma conta chegou a R$ 24 somando 20 + 4. O total basta para saber se a conta representa a compra?',
    example: 'O total coincide. Para conferir o raciocínio, procure onde aparecem os três itens e o preço de R$ 8 por unidade.'
  },
  {
    title: 'Aprender com ferramentas e código',
    video: 'Lxh9RF5S-K0',
    explanation: 'Uma ferramenta devolve informação do mundo fora do modelo. Ao consultar uma tabela ou executar um teste, o agente recebe uma observação que pode orientar a próxima tentativa. Corrigir uma resposta usando esse retorno é possível na própria conversa. Para transformar exemplos de correção em uma mudança duradoura nos parâmetros do modelo, é necessária uma etapa de treinamento.',
    guide: 'Imagine que um agente escreve uma função para calcular a média de notas. Ao executar um teste, ele recebe o resultado real e pode compará-lo com o esperado.',
    question: 'Com as notas 6 e 8, que retorno do teste ajudaria o agente a corrigir uma função que só soma?',
    example: '“Esperado 7, recebido 14” mostra que a soma está certa e indica qual operação ainda falta.'
  },
  {
    title: 'Planejamento em várias etapas',
    video: 'Ml_fp9XkB8Y',
    explanation: 'Planejar consiste em dividir um objetivo em ações e identificar o que cada ação exige. Se um passo depende de uma confirmação, tentar executá-lo antes dela pode invalidar todo o plano. Um agente pode registrar quais etapas já terminaram e, a cada retorno da ferramenta, decidir se deve prosseguir, rever a etapa anterior ou pedir ajuda.',
    guide: 'Para reservar uma sala, um agente precisa saber o horário, consultar a disponibilidade e confirmar a reserva. Observe como uma resposta da ferramenta pode exigir uma mudança de plano.',
    question: 'Se a sala ficou ocupada antes da confirmação, qual passo precisa ser repetido?',
    example: 'Consulte a disponibilidade de novo e apresente as alternativas antes de confirmar uma delas.'
  },
  {
    title: 'Treinamento por reforço',
    video: 'yVnmHSAy3ck',
    explanation: 'No aprendizado por reforço, o treinamento usa um sinal de recompensa para tornar certas escolhas mais prováveis. Quando o sinal mede apenas uma aproximação do objetivo, o agente pode aprender um atalho que rende pontos. Por isso, vale avaliar o resultado também em situações novas e com uma medida que reflita o que a pessoa realmente queria alcançar.',
    guide: 'Durante o treinamento, uma recompensa favorece certos comportamentos. Imagine um tutor que ganha pontos pelo número de exercícios sugeridos.',
    question: 'Que comportamento daria muitos pontos sem ajudar o aluno a aprender?',
    example: 'O tutor poderia repetir dezenas de questões fáceis. Um exercício novo, resolvido sem ajuda, seria um sinal melhor de aprendizagem.'
  },
  {
    title: 'Agentes de pesquisa',
    video: 'Uni9dqyuuDM',
    explanation: 'Uma pesquisa pode começar com uma pergunta ampla. O agente consulta fontes, compara o que encontrou e transforma as lacunas em buscas mais específicas. Para sustentar uma afirmação, registre o documento, a data e o trecho que a fundamenta. Duas páginas que repetem a mesma notícia podem ter uma única origem.',
    guide: 'Um agente de pesquisa pode reformular uma busca ao perceber uma lacuna. Pense em um relatório sobre a evasão escolar em Goiás que só encontrou dados nacionais.',
    question: 'O que você pediria ao agente antes de aceitar uma conclusão sobre Goiás?',
    example: 'Busque dados do estado para o mesmo período e registre a fonte. Se a busca falhar, deixe explícita a lacuna no relatório.'
  },
  {
    title: 'Avaliação de tarefas longas',
    video: '8JAqLnTaZu4',
    explanation: 'Em uma sequência longa, um pequeno erro pode afetar todas as etapas seguintes. Uma avaliação precisa descrever as condições de sucesso antes da execução e conferir o resultado final. Registrar os passos intermediários ajuda a localizar a causa de uma falha, como um horário lido com o fuso errado.',
    guide: 'Considere um agente encarregado de agendar cinco reuniões. Contar os convites enviados mede atividade. Verificar datas, participantes e conflitos ajuda a medir se a tarefa foi cumprida.',
    question: 'Como você detectaria uma falha se o agente tivesse enviado os cinco convites?',
    example: 'Compare cada convite com o pedido original e a disponibilidade de cada pessoa. Dois convites no mesmo horário podem esconder um conflito.'
  },
  {
    title: 'Questões abertas de pesquisa',
    video: 'AyO6wyu4DEg',
    explanation: 'Um sistema pode propor desafios, tentar resolvê-los e usar as tentativas para melhorar. Para medir se houve progresso, os pesquisadores reservam tarefas que o sistema ainda não viu. Também registram os recursos usados. Um aumento nos acertos pode ter vindo de uma estratégia melhor ou de mais tempo disponível para tentar.',
    guide: 'Quando um agente propõe tarefas para treinar a si mesmo, surge uma questão de avaliação. Ele aprendeu algo que também funciona em problemas escolhidos por outra pessoa?',
    question: 'Que comparação ajudaria a distinguir melhoria real de familiaridade com as tarefas?',
    example: 'Teste as versões anterior e posterior no mesmo conjunto de problemas inéditos, com critérios definidos antes de ver as respostas.'
  }
];
