export function score(questions, answers) {
  return questions.reduce((total, question, index) => total + Number(answers[index] === question.a), 0);
}
export function classify(message) {
  const text = message.toLowerCase();
  return text.includes("pagamento") ? "Revisão humana" : text.includes("atraso") ? "Entrega" : "Atendimento geral";
}
export function validProgress(value, ids) {
  return Array.isArray(value) ? [...new Set(value.filter((id) => ids.includes(id)))] : [];
}
export function evaluateOutput(output, checks) {
  const text = String(output);
  return checks.map((check) => {
    const expected = typeof check === "string" ? check : check.expected;
    return { expected, passed: text.includes(expected) };
  });
}