function choiceResult(item, answer) {
  const hasAnswer = typeof answer === "number" && Number.isInteger(answer)
    || typeof answer === "string" && /^\d+$/.test(answer);
  const passed = hasAnswer && Number(answer) === item.answer;
  return {passed, feedback: !hasAnswer ? "Escolha uma opção para testar sua decisão." :
    (passed ? "Correto. " : "Revise sua decisão. ") + item.why};
}

function reviewField(field, raw) {
  const value = String(raw ?? "").trim();
  if (field.jsonKeys?.length) {
    let data;
    try { data = JSON.parse(value); }
    catch { return {passed: false, feedback: "O texto ainda não forma um JSON válido. Confira aspas, chaves e vírgulas."}; }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return {passed: false, feedback: "Entregue um objeto JSON com os campos pedidos."};
    }
    for (const key of field.jsonKeys) {
      if (!Object.hasOwn(data, key)) return {passed: false, feedback: "Inclua o campo " + key + "."};
      if (key === "prioridade") {
        if (!Number.isInteger(data[key]) || data[key] < 1 || data[key] > 5) {
          return {passed: false, feedback: "prioridade deve ser um inteiro de 1 a 5."};
        }
      } else if (typeof data[key] !== "string" || !data[key].trim()) {
        return {passed: false, feedback: "Preencha " + key + " com texto."};
      }
    }
    return {passed: true, feedback: "A estrutura e os tipos do JSON atendem ao contrato."};
  }
  const words = value.toLocaleLowerCase("pt-BR").match(/[\p{L}\p{N}_]+/gu) ?? [];
  const passed = value.length >= field.minLength && new Set(words).size >= 4;
  return {passed, feedback: passed ? "Registro escrito recebido. Confira se o exemplo sustenta sua decisão." :
    "Explique sua escolha com um exemplo em uma frase. Use pelo menos " + field.minLength + " caracteres e quatro palavras diferentes."};
}

export function evaluatePractice(lab, submission = {}) {
  if (!lab) return {passed: false, results: []};
  let results;
  switch (lab.type) {
    case "scenario":
      results = lab.cases.map((item, index) => choiceResult(item, submission.answers?.[index]));
      break;
    case "worksheet":
      results = lab.fields.map(field => reviewField(field, submission.values?.[field.id]));
      if (lab.review) results.push(choiceResult(lab.review, submission.review));
      for (const [index, trial] of (lab.trials ?? []).entries()) {
        results.push(choiceResult(trial, submission.trials?.[index]));
      }
      break;
    case "sequence": {
      const order = Array.isArray(submission.order) ? submission.order : [];
      const first = lab.solution.findIndex((step, index) => order[index] !== step);
      const passed = first === -1 && order.length === lab.solution.length;
      results = [{passed, feedback: passed ? "Fluxo correto. Cada etapa respeita a dependência anterior." :
        first < 0 ? "Use cada etapa uma única vez." : "Confira a etapa " + (first + 1) + ". Aqui o fluxo precisa de “" + lab.solution[first] + "”."}];
      break;
    }
    case "calculator":
      results = lab.fields.map(field => {
        const raw = String(submission.answers?.[field.id] ?? "").trim();
        const answer = Number(raw.replace(",", "."));
        const passed = raw !== "" && Number.isFinite(answer) && Math.abs(answer - field.answer) <= (field.tolerance ?? 0);
        return {passed, feedback: !raw ? "Preencha este resultado." : (passed ? "Correto. " : "Revise o cálculo. ") + field.formula};
      });
      break;
    default:
      return {passed: false, results: []};
  }
  return {passed: results.length > 0 && results.every(item => item.passed), results};
}
