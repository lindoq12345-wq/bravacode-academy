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
    return "O certificado de conclusão do curso Radar Code Academy é liberado ao concluir o curso, pela Hotmart ou pela Kiwify. O Radar em Foco oferece cursos livres: o certificado não equivale a diploma reconhecido pelo MEC.";
  }

  if (hasAny(question, ["pix", "apoio", "contribuir", "doar", "preco", "pagar", "pagamento", "gratuito", "gratuita", "gratuitos", "gratuitas", "gratis"])) {
    return "O curso Radar Code Academy custa R$ 97 no lançamento (na Hotmart ou na Kiwify), com 119 aulas em 18 módulos e certificado. As notícias do Radar continuam gratuitas. Se quiser, você pode apoiar voluntariamente por Pix nos valores sugeridos de R$ 10, R$ 20 ou R$ 50. A contribuição é manual e não libera o curso.";
  }

  if (hasAny(question, ["progresso", "salvar", "sincronizar", "sincronizacao", "conta", "dispositivo"])) {
    return "Depois da compra, seu progresso fica na área de membros da Hotmart ou da Kiwify. Sem compra, não há progresso salvo no site.";
  }

  if (hasAny(question, ["projeto", "ideia"])) {
    return "Uma ideia para praticar é criar uma lista de tarefas: permita adicionar, concluir e filtrar atividades. Depois, acrescente categorias e uma forma de salvar a lista no próprio navegador.";
  }

  if (hasAny(question, ["n8n", "automacao", "oficina"])) {
    return "As oficinas de automação com IA e n8n fazem parte do curso Radar Code Academy. Veja o curso na página de vendas.";
  }

  if (hasAny(question, ["arquitetura", "sistema"])) {
    return "A trilha de Arquitetura de Software com IA faz parte do curso Radar Code Academy. Veja o curso na página de vendas.";
  }

  if (hasAny(question, ["python", "comecando", "comecar", "iniciante", "primeiro"])) {
    return "Se está começando, o curso Radar Code Academy começa pela trilha de Python, com 40 aulas, e segue para os módulos de IA. Custa R$ 97 no lançamento, na Hotmart ou na Kiwify.";
  }

  if (hasAny(question, ["curso", "cursos", "trilha", "trilhas", "estudar", "aprender"])) {
    return "O curso Radar Code Academy tem 119 aulas em 18 módulos: Python, Fundamentos de IA e LLMs, Arquitetura de Software com IA e oficinas de automação com n8n. Custa R$ 97 no lançamento, na Hotmart ou na Kiwify.";
  }

  if (hasAny(question, ["ola", "oi", "bom dia", "boa tarde", "boa noite"])) {
    return "Olá! Posso responder dúvidas comuns sobre o curso, Python, projetos, certificados, Pix e as notícias gratuitas. O que você gostaria de saber?";
  }

  return "Ainda não tenho uma resposta pronta para essa pergunta. Posso ajudar com o curso, Python, ideias de projeto, certificado, Pix ou as notícias gratuitas. Evite enviar dados pessoais.";
}
