function normalizeQuestion(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasTerm(question, term) {
  return term.includes(" ")
    ? question.includes(term)
    : new RegExp(`\\b${term}\\b`).test(question);
}

function hasAny(question, terms) {
  return terms.some(term => hasTerm(question, term));
}

export function answerAssistantQuestion(value) {
  const question = normalizeQuestion(value);
  if (!question) return "Escreva uma dúvida sobre cursos, estudos ou recursos do Radar em Foco.";

  if (hasAny(question, ["certificado", "comprovante", "diploma"])) {
    return "O comprovante de conclusão é gratuito e local. O Radar em Foco oferece cursos livres: ele não tem validação pública e não equivale a diploma reconhecido pelo MEC.";
  }

  if (hasAny(question, ["pix", "apoio", "contribuir", "doar", "preco", "pagar", "pagamento", "gratuito", "gratuita", "gratuitos", "gratuitas", "gratis"])) {
    return "O curso Radar Code Academy custa R$ 97 no lançamento (na Hotmart ou na Kiwify), com 119 aulas em 18 módulos e certificado. As notícias do Radar continuam gratuitas. Se quiser, você pode apoiar voluntariamente por Pix nos valores sugeridos de R$ 10, R$ 20 ou R$ 50. A contribuição é manual e não libera o curso.";
  }

  if (hasAny(question, ["progresso", "salvar", "sincronizar", "sincronizacao", "conta", "dispositivo"])) {
    return "Seu progresso fica salvo neste navegador. A sincronização entre dispositivos depende de uma conta e de um projeto Supabase configurado; se essa opção não estiver ativa, os dados não serão sincronizados.";
  }

  if (hasAny(question, ["projeto", "ideia"])) {
    return "Uma ideia para praticar é criar uma lista de tarefas: permita adicionar, concluir e filtrar atividades. Depois, acrescente categorias e uma forma de salvar a lista no próprio navegador.";
  }

  if (hasAny(question, ["n8n", "automacao", "oficina"])) {
    return "O Radar em Foco tem oficinas de automação com IA e n8n. Abra a seção Cursos e procure pelas oficinas para ver as atividades e os materiais disponíveis.";
  }

  if (hasAny(question, ["arquitetura", "sistema"])) {
    return "A trilha de Arquitetura de Software com IA aborda decisões de projeto, documentação e uso responsável de IA. Você a encontra na seção Cursos.";
  }

  if (hasAny(question, ["python", "comecando", "comecar", "iniciante", "primeiro"])) {
    return "Se está começando, siga a trilha de Python, que tem 40 aulas, na ordem e pratique os exercícios antes de avançar. Depois, você pode explorar os módulos de IA e as oficinas.";
  }

  if (hasAny(question, ["curso", "cursos", "trilha", "trilhas", "estudar", "aprender"])) {
    return "A plataforma reúne 40 aulas de Python, conteúdos de Fundamentos de IA e LLMs e prompts, além de uma trilha de Arquitetura de Software com IA e oficinas de automação com n8n. Abra Cursos para explorar o currículo.";
  }

  if (hasAny(question, ["ola", "oi", "bom dia", "boa tarde", "boa noite"])) {
    return "Olá! Posso responder dúvidas comuns sobre cursos, Python, projetos, certificados, Pix e progresso. O que você gostaria de saber?";
  }

  return "Ainda não tenho uma resposta pronta para essa pergunta. Posso ajudar com cursos, Python, ideias de projeto, certificado, Pix ou progresso. Evite enviar dados pessoais.";
}
