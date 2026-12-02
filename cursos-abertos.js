export const openCourses = [
  {
    id: 'cs50',
    provider: 'Harvard OpenCourseWare',
    title: 'CS50 de Harvard · Introdução à cibersegurança',
    format: '5 aulas em inglês · Guia da BravaCode em português',
    description: 'Aprenda a proteger contas, dados, sistemas e aplicativos. No projeto final do CS50, você analisa um incidente real.',
    keywords: "CS50's Introduction to Cybersecurity segurança digital segurança da informação privacidade",
    officialUrl: 'https://cs50.harvard.edu/cybersecurity/'
  },
  {
    id: 'freecodecamp-html',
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
