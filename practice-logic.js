function normalizeText(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
}

export function evaluatePractice(lab, submission = {}) {
  if (!lab || !Array.isArray(lab.fields) && !Array.isArray(lab.cases) && !Array.isArray(lab.steps)) {
    return {passed: false, results: [{passed: false, feedback: 'Esta prática ainda não está configurada.'}]};
  }
  let results;
  if (lab.type === 'scenario') {
    results = lab.cases.map((item, index) => {
      const answer = submission.answers?.[index];
      const passed = answer !== null && answer !== undefined && Number(answer) === item.answer;
      return {passed, feedback: (answer === null || answer === undefined ? 'Escolha uma opção. ' : passed ? 'Correto. ' : 'Revise. ') + item.why};
    });
  } else if (lab.type === 'worksheet') {
    results = lab.fields.map((field) => {
      const value = String(submission.values?.[field.id] ?? '').trim();
      const normalized = normalizeText(value);
      const longEnough = value.length >= field.minLength;
      const termsPresent = (field.terms || []).every((term) => normalized.includes(normalizeText(term)));
      let jsonValid = true;
      if (field.jsonKeys?.length) {
        try {
          const parsed = JSON.parse(value);
          jsonValid = Boolean(parsed && typeof parsed === 'object' && !Array.isArray(parsed) && field.jsonKeys.every((key) => Object.hasOwn(parsed, key)));
        } catch { jsonValid = false; }
      }
      const passed = longEnough && termsPresent && jsonValid;
      const feedback = passed
        ? field.jsonKeys?.length ? 'JSON válido com os campos pedidos.' : 'Entrega registrada; os elementos mínimos do roteiro foram encontrados.'
        : field.jsonKeys?.length && !jsonValid ? 'JSON inválido ou sem todos os campos obrigatórios.' : 'Amplie a resposta e inclua os itens indicados no enunciado.';
      return {passed, feedback};
    });
  } else if (lab.type === 'sequence') {
    const order = Array.isArray(submission.order) ? submission.order : [];
    const passed = order.length === lab.solution.length && order.every((step, index) => step === lab.solution[index]);
    return {passed, results: [{passed, feedback: passed ? 'Fluxo correto. Cada etapa respeita a dependência anterior.' : 'Revise as dependências entre etapas e tente outra ordem.'}]};
  } else if (lab.type === 'calculator') {
    results = lab.fields.map((field) => {
      const raw = submission.answers?.[field.id];
      const answer = Number(raw);
      const passed = raw !== undefined && raw !== null && raw !== '' && Number.isFinite(answer) && Math.abs(answer - field.answer) <= (field.tolerance ?? 0);
      return {passed, feedback: (passed ? 'Correto. ' : 'Ainda não. ') + (field.formula || 'Confira a decisão com o cenário.')};
    });
  } else {
    return {passed: false, results: [{passed: false, feedback: 'Tipo de prática não reconhecido.'}]};
  }
  return {passed: results.length > 0 && results.every((result) => result.passed), results};
}