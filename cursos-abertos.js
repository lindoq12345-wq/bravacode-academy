export const openCourses = [
  {
    id: 'protecao-digital', provider: 'Guia original BravaCode', title: 'Introdução à proteção digital',
    format: '5 guias curtos em português · Exercícios sem conta',
    hours: 10,
    description: 'Pratique escolhas que ajudam a proteger contas, dados, dispositivos e privacidade.',
    keywords: 'segurança digital segurança da informação privacidade'
  },
  {
    id: 'html-inicial', provider: 'Oficina original BravaCode', title: 'Introdução ao HTML na prática',
    format: 'Oficina em português para iniciantes',
    hours: 4,
    description: 'Monte uma página com título, parágrafos e links e teste sua estrutura no navegador.',
    keywords: 'html5 programação web português'
  }
];
export const aprendaMaisCourses = [
  {
    id: 'aprenda-mais-python-3469', provider: 'Aprenda Mais · IFSC', title: 'Python Fundamental 1',
    url: 'https://aprendamais.mec.gov.br/course/info.php?id=3469', hours: 20,
    deadline: '2027-01-31', minCertificateDays: 4,
    description: 'Comece a programar em Python com variáveis, operadores e decisões no código.',
    keywords: 'programação básica python iniciante mec certificado gratuito curso externo'
  },
  {
    id: 'aprenda-mais-ia-3366', provider: 'Aprenda Mais · IFTM', title: 'Inteligência Artificial I',
    url: 'https://aprendamais.mec.gov.br/course/info.php?id=3366', hours: 40,
    deadline: '2027-01-31', minCertificateDays: 6,
    description: 'Conheça como redes neurais artificiais aprendem e compare alguns dos seus modelos básicos.',
    keywords: 'ia redes neurais inteligência artificial perceptron iniciante mec certificado gratuito curso externo'
  }
];
const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
function findCourses(courses, term) {
  const words = normalize(term).trim().split(/\s+/);
  return courses.filter(course => {
    const text = normalize([course.provider, course.title, course.format, course.description, course.keywords].join(' '));
    return words.every(word => text.includes(word));
  });
}

export const findOpenCourses = (term) => findCourses(openCourses, term);
export const findAprendaMaisCourses = (term) => findCourses(aprendaMaisCourses, term);

export const protectionLessons = [
  { title: 'Proteção de contas',
    guide: 'Ao entrar no e-mail, você prova quem é. Já a permissão para abrir uma pasta depende da sua função. Proteja o primeiro passo com uma senha exclusiva e um segundo fator que você controle.',
    question: 'Se alguém descobrisse sua senha, qual proteção ainda barraria o acesso?' },
  { title: 'Proteção de dados',
    guide: 'Se perder um notebook, a criptografia ajuda a proteger o conteúdo e o backup ajuda a recuperá-lo. Faça cópias separadas e teste a restauração antes de precisar dela.',
    question: 'Se a única cópia de um arquivo estiver no notebook perdido, o que a criptografia resolve e o que não resolve?' },
  { title: 'Proteção de sistemas',
    guide: 'Em um computador compartilhado, use uma conta comum no dia a dia. Separe ações administrativas, aplique atualizações verificadas e bloqueie a tela quando sair.',
    question: 'Quais tarefas suas precisam realmente de permissão de administrador?' },
  { title: 'Proteção de software',
    guide: 'Um formulário de matrícula que recebe uma quantidade de vagas precisa aceitar apenas valores válidos. Valide tanto no navegador quanto no servidor e devolva uma mensagem que ajude a pessoa a corrigir o preenchimento.',
    question: 'Como avisar que um número é inválido sem expor informações de outra pessoa?' },
  { title: 'Privacidade',
    guide: 'Um mapa pode usar a localização para mostrar o trajeto. Guardar um histórico desse trajeto é outra decisão. Revise o que o aplicativo coleta, por que precisa disso e quando deve apagar.',
    question: 'Qual permissão de um app de mapas você deixaria ligada só durante o uso?' }
];
