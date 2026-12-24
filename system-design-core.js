// Simulação determinística de concorrência; não é previsão de produção.
export function distributeLoad(users, servers, capacity = 1000, strategy = "balanced", failed = false) {
  if (!Number.isSafeInteger(users) || users < 0 || users > 100000) throw new RangeError("Usuários fora do intervalo");
  if (!Number.isInteger(servers) || servers < 1 || servers > 6) throw new RangeError("Quantidade de servidores inválida");
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000) throw new RangeError("Capacidade inválida");
  if (!["balanced", "single"].includes(strategy)) throw new RangeError("Estratégia inválida");
  const active = servers - Number(failed);
  const nodes = Array.from({length: servers}, (_, i) => {
    const online = i < active;
    const assigned = !online ? 0 : strategy === "single" ? (i === 0 ? users : 0)
      : Math.floor(users / active) + Number(i < users % active);
    return { id: i + 1, online, assigned, served: Math.min(assigned, capacity), queued: Math.max(0, assigned - capacity) };
  });
  const served = nodes.reduce((sum, node) => sum + node.served, 0);
  return { nodes, served, queued: users - served, capacity: active * capacity };
}

export const modules = [
  {
    id: "arquitetura", title: "Fundamentos de arquitetura", icon: "🏗️", duration: "15 min",
    lesson: "Antes de escolher tecnologias, descreva o que o sistema precisa fazer e quais restrições deve respeitar. Uma aplicação web costuma separar interface, lógica de negócio e persistência. Requisitos funcionais descrevem ações; os não funcionais definem metas como latência, disponibilidade e segurança.",
    example: "Uma loja precisa registrar pedidos sem perder registros e responder ao catálogo rapidamente. Defina os dois requisitos separadamente antes de escolher o banco de dados.",
    practice: "Desenhe cliente → API → banco de dados. Onde você validaria o pedido e onde guardaria o resultado?",
    question: "Qual é um requisito não funcional?", options: ["Cadastrar um produto", "Responder em até 300 ms no percentil 95", "Excluir um item do carrinho"], correct: 1,
    explanation: "Latência é uma qualidade mensurável do sistema; cadastro e exclusão descrevem funcionalidades."
  },
  {
    id: "balanceamento", title: "Balanceamento de carga", icon: "⚖️", duration: "20 min",
    lesson: "Um balanceador distribui solicitações entre instâncias saudáveis. Round robin divide em rotação; outras estratégias consideram conexões ativas ou pesos. O balanceador não aumenta sozinho a capacidade disponível: servidores saturados ainda podem gerar filas.",
    example: "Com três servidores de capacidade 1.000 e 3.000 usuários simultâneos, a divisão uniforme coloca 1.000 em cada. Com apenas um servidor ativo, 2.000 ficam na fila do modelo.",
    practice: "No simulador, configure 3.000 usuários e três servidores. Compare distribuição uniforme e servidor único; desligue um servidor e anote a fila.",
    question: "Com 3.000 usuários, três servidores idênticos saudáveis e divisão uniforme, quantos usuários ficam atribuídos a cada um?", options: ["1.000", "3.000", "9.000"], correct: 0,
    explanation: "Dividir 3.000 por três produz 1.000. A capacidade de processamento é uma hipótese didática, não medição real."
  },
  {
    id: "cache", title: "Cache e Redis", icon: "⚡", duration: "20 min",
    lesson: "Um cache guarda resultados que podem ser reutilizados. Em cache-aside, a aplicação procura primeiro no cache e consulta a fonte na ausência do dado. TTL limita a validade, mas dados podem ficar desatualizados; atualizações precisam de uma estratégia de invalidação.",
    example: "De 100 consultas iguais, 80 acertos no cache poupam 80 leituras da origem, se toda ausência for lida uma vez. Redis é uma tecnologia possível, não um requisito universal.",
    practice: "Esboce a leitura de um preço com cache. Como evitar divulgar um preço antigo quando a loja altera o catálogo?",
    question: "O que um TTL controla?", options: ["O número de servidores físicos", "O algoritmo de criptografia", "O tempo de validade de uma entrada"], correct: 2,
    explanation: "A expiração limita o tempo de permanência; consistência exige também invalidar ou atualizar entradas quando necessário."
  },
  {
    id: "bancos", title: "SQL e NoSQL", icon: "🗃️", duration: "20 min",
    lesson: "Bancos relacionais organizam registros em tabelas e oferecem relações e transações. NoSQL engloba modelos como documentos, chave-valor e grafos. Escolha considerando consultas, integridade, volume e evolução dos dados, não por moda.",
    example: "Uma venda com estoque e pagamento pode exigir transação consistente; um catálogo de leitura pode usar documentos com atributos variados.",
    practice: "Liste entidades Cliente, Pedido e Item. Desenhe os relacionamentos e escolha qual consulta precisa de índice.",
    question: "Para debitar estoque e registrar o pedido como uma operação indivisível, qual recurso é central?", options: ["Uma transação atômica", "Uma animação na interface", "Um cache sem expiração"], correct: 0,
    explanation: "A transação atômica impede ficar com somente uma parte das mudanças confirmada."
  },
  {
    id: "replicacao", title: "Replicação e sharding", icon: "🧩", duration: "20 min",
    lesson: "Replicação mantém cópias de dados em nós diferentes, favorecendo disponibilidade e leituras. Sharding divide registros entre partições, distribuindo volume e trabalho. Réplicas assíncronas podem atrasar; chaves de partição ruins geram concentração de carga.",
    example: "Separar pedidos por uma chave de cliente espalha registros, mas uma conta muito ativa pode criar uma partição quente. Uma réplica de leitura pode ainda não ver uma alteração recém-confirmada.",
    practice: "Proponha uma chave de partição para pedidos e explique o que faria para evitar partições desbalanceadas.",
    question: "Qual opção divide registros entre partições?", options: ["Replicação", "Sharding", "TLS"], correct: 1,
    explanation: "Sharding separa os dados. Replicação cria cópias dos dados de uma partição ou base."
  },
  {
    id: "microsservicos", title: "Microsserviços", icon: "🧱", duration: "20 min",
    lesson: "Microsserviços são unidades implantáveis com responsabilidade clara. A separação pode dar autonomia, mas introduz rede, observabilidade, versionamento de contrato e falhas parciais. Um monólito modular costuma ser uma boa escolha para pequenas equipes.",
    example: "Em um serviço de pedidos, uma notificação pode falhar mesmo após a venda. Usar fila com eventos persistidos ajuda a tentar a entrega de novo.",
    practice: "Decida quais responsabilidades manter juntas numa aplicação pequena de assistência técnica; justifique quando separá-las.",
    question: "Qual custo adicional costuma surgir ao separar serviços?", options: ["Eliminação de todas as falhas", "Fim da necessidade de testes", "Comunicação de rede e falhas parciais"], correct: 2,
    explanation: "Uma chamada remota pode falhar ou atrasar independentemente de outros serviços."
  },
  {
    id: "distribuidos", title: "Sistemas distribuídos", icon: "🌐", duration: "25 min",
    lesson: "Nós distribuídos se comunicam por rede e podem divergir temporariamente. Quando a comunicação é particionada, há um compromisso entre disponibilidade e consistência forte. Timeouts, repetição com atraso e chaves de idempotência ajudam a tratar entregas incertas.",
    example: "Se um cliente não recebe confirmação de uma operação, pode reenviar o pedido. Uma chave de idempotência evita registrar a mesma compra duas vezes.",
    practice: "Descreva o comportamento de uma API de pedidos se a resposta se perder, incluindo a chave usada para detectar repetição.",
    question: "Qual medida reduz efeitos duplicados em tentativas repetidas de uma mesma operação?", options: ["Idempotência", "Remover validações", "Aumentar o tamanho dos botões"], correct: 0,
    explanation: "Uma operação idempotente repetida com a mesma chave não deve produzir um novo efeito lógico."
  },
  {
    id: "seguranca", title: "Segurança", icon: "🛡️", duration: "20 min",
    lesson: "Autenticação identifica; autorização verifica se uma ação é permitida. Use TLS em trânsito, privilégios mínimos e validação no servidor. Não exponha segredos em código cliente ou logs e monitore tentativas de abuso.",
    example: "Um cliente autenticado não pode consultar pedidos de outro cliente só alterando um identificador na URL; a API deve verificar a propriedade.",
    practice: "Faça uma lista de ameaças para um portal de pedidos: acesso indevido, vazamento em logs e indisponibilidade. Proponha um controle por ameaça.",
    question: "Onde uma API deve validar se o usuário pode acessar um pedido?", options: ["Apenas na cor do botão", "No servidor, em cada operação protegida", "Apenas na primeira visita"], correct: 1,
    explanation: "A autorização no servidor protege os dados mesmo quando alguém ignora a interface."
  },
  {
    id: "escala", title: "Escalabilidade", icon: "📈", duration: "25 min",
    lesson: "Escala vertical adiciona recursos a uma máquina; horizontal adiciona instâncias. Gargalos podem estar no banco, na rede ou no processamento. Monitore taxa de solicitações, erros, saturação e latência antes de mudar a arquitetura.",
    example: "No simulador, aumentar de três para quatro servidores muda a capacidade nominal de 3.000 para 4.000. Em produção, dependências compartilhadas e sincronização podem limitar o ganho.",
    practice: "Simule 4.500 usuários com três e com cinco servidores. Registre fila e carga por nó; liste dois gargalos que a simulação não considera.",
    question: "Qual é um exemplo de escalabilidade horizontal?", options: ["Trocar apenas a cor da página", "Aumentar a RAM da mesma máquina", "Adicionar outra instância do serviço"], correct: 2,
    explanation: "Horizontal adiciona instâncias; vertical amplia recursos de uma instância."
  },
  {
    id: "entrevistas", title: "Entrevistas de System Design", icon: "🎯", duration: "30 min",
    lesson: "Em uma entrevista, clarifique escopo, estime carga com hipóteses, desenhe componentes e explique os trade-offs. Evolua o rascunho ao discutir falhas e métricas. Não tente adivinhar uma única arquitetura correta.",
    example: "Projetar uma plataforma de notícias: comece por leitura e publicação, estime tráfego, escolha armazenamento e explique como cache, balanceador, filas e segurança entram no plano.",
    practice: "Em 15 minutos projete um Radar de Notícias para 3.000 usuários simultâneos. Entregue desenho, hipóteses, dados, risco principal e métrica.",
    question: "Qual é uma boa primeira ação na entrevista?", options: ["Clarificar requisitos e restrições", "Começar escolhendo um fornecedor", "Prometer disponibilidade de 100%"], correct: 0,
    explanation: "Requisitos e restrições dão base para comparar decisões e defender os trade-offs."
  }
];

export function normalizeProgress(value) {
  if (!Array.isArray(value)) return [];
  return modules.filter(m => value.includes(m.id)).map(m => m.id);
}
export function checkAnswer(id, selected) {
  const module = modules.find(m => m.id === id);
  return Boolean(module && Number.isInteger(selected) && module.correct === selected);
}
