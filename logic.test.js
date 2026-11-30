import test from "node:test";
import assert from "node:assert/strict";
import { modules, lessons, lessonKinds } from "./data.js";
import { courseTracks, courseLessons } from "./courses.js";
import { practiceLabs, practiceLabIds } from "./practice-labs.js";
import { evaluatePractice } from "./practice-logic.js";
import { score, classify, validProgress, evaluateOutput } from "./logic.js";
import { mergeStudentProgress } from "./sync-utils.js";
import { normalizePixSettings, pixSuggestedAmounts } from "./config.js";
import { readFileSync } from "node:fs";
import { supportedLocales, normalizeLocale, directionForLocale, hasCompleteTranslations } from "./i18n.js";
import { buildCertificateCourses, completedUnitCount, isCertificateEligible } from "./certificates.js";
import { academyPricing, estimateMonthlyRevenue, isPartnerCertificationConfigured } from "./monetization.js";
import { buildUnitAnswerReference, practiceOpenAnswerExamples } from "./practice-answer-key.js";

test("formação mantém 480 horas planejadas em 12 módulos", () => {
  assert.equal(modules.length, 12);
  assert.equal(modules.reduce((sum, item) => sum + item[1], 0), 480);
});

test("40 aulas originais em português mantêm IDs antigos e identificadores únicos", () => {
  assert.equal(lessons.length, 40);
  assert.deepEqual(lessons.slice(0, 10).map((lesson) => lesson.id), Array.from({ length: 10 }, (_, i) => "python-" + String(i + 1).padStart(2, "0")));
  assert.equal(new Set(lessons.map((lesson) => lesson.id)).size, 40);
});

test("os 11 cursos complementares cobrem 440 horas e têm avaliações e projetos", () => {
  assert.equal(courseTracks.length, 11);
  assert.equal(courseLessons.length, 55);
  assert.equal(new Set([...lessons, ...courseLessons].map((lesson) => lesson.id)).size, 95);
  assert.equal(courseTracks.reduce((sum, track) => sum + track.hours, 0), 440);
  for (const track of courseTracks) {
    const module = modules[track.number - 1];
    assert.equal(track.title, module[0]);
    assert.equal(track.hours, module[1]);
    assert.equal(track.units.reduce((sum, item) => sum + item.hours, 0), track.hours, track.title);
    assert.equal(track.units.length, 5, track.title);
    assert.equal(track.units.filter((item) => item.requiredProject).length, 1, track.title);
    assert.ok(track.reading.length >= 2, track.title);
    for (const item of track.units) {
      assert.ok(item.title && item.intro && item.practice && item.sections.length >= 2, item.id);
      assert.ok(item.hints.length >= 2 && item.questions.length === 2, item.id);
      for (const question of item.questions) {
        assert.ok(question.q && question.why, item.id);
        assert.equal(question.o.length, 3, item.id);
        assert.ok(question.a >= 0 && question.a < question.o.length, item.id);
      }
      if (item.requiredProject) assert.ok(item.criteria.length >= 3, item.id);
    }
  }
});

test("currículo tem formatos pedidos e cinco projetos obrigatórios", () => {
  for (const kind of ["theory", "workshop", "lab", "revision", "project", "review", "exam"]) {
    assert.ok(lessonKinds[kind]);
    assert.ok(lessons.some((lesson) => lesson.kind === kind), "formato ausente: " + kind);
  }
  assert.equal(lessons.filter((lesson) => lesson.requiredProject).length, 5);
  assert.deepEqual(lessons.filter((lesson) => lesson.requiredProject).map((lesson) => lesson.id), ["python-33", "python-34", "python-35", "python-36", "python-37"]);
  assert.equal(lessons.at(-1).isFinalExam, true);
});

test("cada aula tem conteúdo, critérios de saída, dicas e questões válidas", () => {
  for (const lesson of lessons) {
    assert.ok(lesson.title && lesson.intro && lesson.practice, lesson.id);
    assert.ok(lesson.code.trim(), lesson.id);
    assert.ok(lesson.sections.length >= 2, lesson.id);
    assert.ok(lesson.expected.length >= 1, lesson.id);
    assert.ok(lesson.hints.length >= 2, lesson.id);
    assert.equal(lesson.questions.length, 3, lesson.id);
    for (const question of lesson.questions) {
      assert.ok(question.q && question.why);
      assert.equal(question.o.length, 3);
      assert.ok(question.a >= 0 && question.a < question.o.length);
    }
  }
});

test("correção calcula quantidade de respostas certas", () => {
  const questions = lessons[0].questions;
  assert.equal(score(questions, questions.map((question) => question.a)), questions.length);
  assert.equal(score(questions, []), 0);
});

test("critérios do laboratório são avaliados individualmente", () => {
  assert.deepEqual(evaluateOutput("Olá\nPrazo: 30/11/2026", ["Olá", "Prazo: 30/11/2026", "ausente"]), [
    { expected: "Olá", passed: true },
    { expected: "Prazo: 30/11/2026", passed: true },
    { expected: "ausente", passed: false },
  ]);
});

test("classificação de mensagens não diferencia maiúsculas", () => {
  assert.equal(classify("PAGAMENTO atrasado"), "Revisão humana");
  assert.equal(classify("atraso"), "Entrega");
  assert.equal(classify("oi"), "Atendimento geral");
});

test("progresso deduplica e descarta IDs inválidos preservando IDs anteriores", () => {
  assert.deepEqual(validProgress(["python-01", "python-10", "ia-01", "python-01", "inexistente"], [...lessons, ...courseLessons].map((lesson) => lesson.id)), ["python-01", "python-10", "ia-01"]);
});

test("progresso inválido começa vazio", () => {
  assert.deepEqual(validProgress({ lesson: "python-01" }, lessons.map((lesson) => lesson.id)), []);
});

test("aula de datas, projetos e exame final têm critérios corretos", () => {
  assert.ok(lessons.find((lesson) => lesson.id === "python-20").expected.includes("Prazo: 30/11/2026"));
  assert.equal(lessons.filter((lesson) => lesson.requiredProject).length, 5);
  assert.ok(lessons.at(-1).expected.includes("Exame: verificações aprovadas."));
});
test("sincronização une aulas concluídas e descarta IDs desconhecidos", async () => {
  assert.deepEqual(mergeStudentProgress(
    { completed_lessons: ["python-01", "inválida"] },
    { completed_lessons: ["python-02"] },
    ["python-01", "python-02"],
  ).completed_lessons, ["python-02", "python-01"]);
});

test("sincronização mantém o rascunho mais recente por aula", async () => {
  const merged = mergeStudentProgress(
    { lesson_drafts: { "python-01": { code: "novo", updated_at: "2026-11-27T12:00:00.000Z" } } },
    { lesson_drafts: { "python-01": { code: "antigo", inputs: "legado", updated_at: "2026-11-26T12:00:00.000Z" }, "python-99": { code: "inválido" } } },
    ["python-01"],
  );
  assert.deepEqual(merged.lesson_drafts["python-01"], { code: "novo", inputs: "legado", updated_at: "2026-11-27T12:00:00.000Z" });
  assert.equal(merged.lesson_drafts["python-99"], undefined);
});

test("rascunho legado sem data não substitui rascunho sincronizado com data", async () => {
  const merged = mergeStudentProgress(
    { lesson_drafts: { "python-01": { code: "legado" } } },
    { lesson_drafts: { "python-01": { code: "nuvem", updated_at: "2026-11-26T12:00:00.000Z" } } },
    ["python-01"],
  );
  assert.equal(merged.lesson_drafts["python-01"].code, "nuvem");
});

test("55 unidades complementares têm laboratórios práticos originais e válidos", () => {
  assert.equal(courseLessons.length, 55);
  assert.equal(practiceLabIds.length, 55);
  assert.equal(new Set(practiceLabIds).size, 55);
  const answerPositions = new Set(courseLessons.filter((lesson) => practiceLabs[lesson.id].type === "scenario").flatMap((lesson) => practiceLabs[lesson.id].cases.map((item) => item.answer)));
  assert.ok(answerPositions.size > 1, "as respostas certas devem ocupar posições variadas");
  for (const lesson of courseLessons) {
    const lab = practiceLabs[lesson.id];
    assert.ok(lab, "laboratório ausente: " + lesson.id);
    assert.ok(["scenario", "worksheet", "sequence", "calculator"].includes(lab.type), lesson.id);
    assert.ok(lab.title && lab.context, lesson.id);
    assert.equal(lesson.lab.type, lab.type);
    if (lab.type === "scenario") {
      assert.ok(lab.cases.length >= 2, lesson.id);
      for (const item of lab.cases) assert.ok(item.prompt && item.why && item.options.length >= 2 && item.answer >= 0 && item.answer < item.options.length, lesson.id);
    }
    if (lab.type === "worksheet" || lab.type === "calculator") assert.ok(lab.fields.length >= 1, lesson.id);
    if (lab.type === "sequence") assert.deepEqual([...lab.steps].sort(), [...lab.solution].sort(), lesson.id);
  }
});

test("cada tipo de laboratório aprova entregas completas e reprova uma resposta vazia", () => {
  const buildSubmission = (lab) => {
    if (lab.type === "scenario") return {answers: lab.cases.map((item) => item.answer)};
    if (lab.type === "sequence") return {order: lab.solution};
    if (lab.type === "calculator") return {answers: Object.fromEntries(lab.fields.map((field) => [field.id, field.answer]))};
    return {review: lab.review.answer, trials:lab.trials?.map(item=>item.answer), values: Object.fromEntries(lab.fields.map(field => {
      if (field.jsonKeys?.length) return [field.id, JSON.stringify({categoria: "entrega", prioridade: 3, justificativa: "O prazo do pedido terminou ontem."})];
      return [field.id, "Eu documentaria a decisão do atendimento usando um registro fictício e revisaria seu resultado com a equipe."];
    }))};
  };
  for (const lesson of courseLessons) {
    const lab = lesson.lab;
    const valid = evaluatePractice(lab, buildSubmission(lab));
    assert.equal(valid.passed, true, lesson.id + ": " + JSON.stringify(valid.results));
    assert.ok(valid.results.every((result) => result.passed), lesson.id);
    const empty = lab.type === "scenario" ? {answers: []} : lab.type === "sequence" ? {order: []} : lab.type === "calculator" ? {answers: {}} : {values: {}};
    assert.equal(evaluatePractice(lab, empty).passed, false, lesson.id);
  }
});

test("as 55 unidades têm gabaritos objetivos e exemplos abertos que passam na avaliação", () => {
  assert.equal(courseLessons.length, 55);
  for (const lesson of courseLessons) {
    const reference = buildUnitAnswerReference(lesson);
    for (const question of lesson.questions) {
      assert.ok(reference.includes(question.o[question.a]), lesson.id + ": resposta do questionário ausente");
    }
    const lab = lesson.lab;
    if (lab.type !== "worksheet") continue;
    const examples = practiceOpenAnswerExamples[lesson.id];
    assert.ok(examples, lesson.id + ": exemplos de respostas abertas ausentes");
    const values = Object.fromEntries(lab.fields.map((field) => {
      const answer = examples[field.id];
      assert.notEqual(answer, undefined, lesson.id + "." + field.id);
      return [field.id, typeof answer === "string" ? answer : JSON.stringify(answer)];
    }));
    const submission = {
      values,
      review: lab.review?.answer,
      trials: lab.trials?.map((item) => item.answer),
    };
    assert.equal(evaluatePractice(lab, submission).passed, true, lesson.id);
  }
});

test("verificação de laboratório não pré-seleciona cenário e exige JSON bem-formado", () => {
  const scenario = evaluatePractice({type: "scenario", cases: [{answer: 0, why: "critério", options: ["a", "b"]}]}, {answers: [null]});
  assert.equal(scenario.passed, false);
  const json = evaluatePractice({type: "worksheet", fields: [{id: "item", minLength: 2, terms: [], jsonKeys: ["nome"]}]}, {values: {item: "{}"}});
  assert.equal(json.passed, false);
});
test("rascunhos dos laboratórios entram na mesclagem para sincronização futura", () => {
  const ids = [...lessons, ...courseLessons].map((lesson) => lesson.id);
  const local = {completed_lessons: ["ia-01"], lesson_drafts: {"ia-02": {practice: {values: {origem: "rascunho mais novo"}}, updated_at: "2026-11-26T12:00:00.000Z"}}};
  const remote = {completed_lessons: ["llm-01"], lesson_drafts: {"ia-02": {practice: {values: {origem: "rascunho anterior"}}, updated_at: "2026-11-25T12:00:00.000Z"}}};
  const merged = mergeStudentProgress(local, remote, ids);
  assert.deepEqual(merged.completed_lessons, ["llm-01", "ia-01"]);
  assert.deepEqual(merged.lesson_drafts["ia-02"].practice, {values: {origem: "rascunho mais novo"}});
});

test("apoio Pix é voluntário, oferece valores sugeridos e aceita chave por e-mail", () => {
  assert.deepEqual(normalizePixSettings({key:" teste@example.com ",recipient:" AcademIa ",qrImage:true}),
    {key:"teste@example.com",recipient:"AcademIa",qrImage:true});
  assert.equal(normalizePixSettings({key:"",recipient:"Teste"}), null);
  assert.deepEqual(pixSuggestedAmounts, [5, 10, 20, 50]);
});

test("simulador usa preços sugeridos em centavos e reproduz a estimativa de referência", () => {
  assert.equal(academyPricing.ownCertificateCents, 1990);
  assert.equal(academyPricing.partnerCertificateCents, 4990);
  assert.equal(academyPricing.premiumMonthlyCents, 2990);
  assert.equal(isPartnerCertificationConfigured(academyPricing.partnerCertification), false);
  assert.equal(isPartnerCertificationConfigured({
    formalAgreementConfirmed: true,
    institutionName: "Universidade exemplo",
    courseTitle: "Curso exemplo",
    termsUrl: "https://example.com/termos",
  }), true);
  assert.equal(isPartnerCertificationConfigured({
    formalAgreementConfirmed: true,
    institutionName: "Universidade exemplo",
    courseTitle: "Curso exemplo",
    termsUrl: "",
  }), false);
  assert.deepEqual(estimateMonthlyRevenue({
    activeStudents: 5000,
    buyerPercentage: 10,
    certificatePriceCents: academyPricing.ownCertificateCents,
  }), {
    certificatesSold: 500,
    grossRevenueCents: 995000,
    estimatedFeeCents: 19900,
    revenueAfterEstimatedFeesCents: 975100,
  });
});

test("simulador rejeita entradas inválidas e calcula zero compradores sem arredondamento para cima", () => {
  assert.equal(estimateMonthlyRevenue({
    activeStudents: 1,
    buyerPercentage: 10,
    certificatePriceCents: academyPricing.ownCertificateCents,
  }).certificatesSold, 0);
  assert.throws(() => estimateMonthlyRevenue({
    activeStudents: -1,
    buyerPercentage: 10,
    certificatePriceCents: academyPricing.ownCertificateCents,
  }), TypeError);
  assert.throws(() => estimateMonthlyRevenue({
    activeStudents: 100,
    buyerPercentage: 101,
    certificatePriceCents: academyPricing.ownCertificateCents,
  }), TypeError);
});

test("interface oferece dez idiomas e traduções completas para os rótulos globais", () => {
  assert.deepEqual(supportedLocales.map(({code}) => code), ["pt-BR", "en", "es", "ru", "hi", "zh-CN", "ar", "fa", "id", "am"]);
  assert.equal(new Set(supportedLocales.map(({code}) => code)).size, 10);
  assert.equal(hasCompleteTranslations(), true);
  assert.equal(normalizeLocale("xx"), "pt-BR");
  assert.equal(directionForLocale("ar"), "rtl");
  assert.equal(directionForLocale("fa"), "rtl");
});

test("PWA declara instalação, ícones válidos e cache do app shell", () => {
  const manifest = JSON.parse(readFileSync(new URL("./manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.scope, "./");
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512" && icon.purpose === "maskable"));
  for (const icon of manifest.icons) assert.equal(readFileSync(new URL(icon.src.slice(2), import.meta.url)).subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  const worker = readFileSync(new URL("./service-worker.js", import.meta.url), "utf8");
  assert.match(worker, /caches\.open\(CACHE_NAME\).*addAll/);
  assert.doesNotMatch(worker, /ignoreSearch/);
  assert.match(worker, /certificates\.js\?v=0\.4\.0-intl5/);
});


test("certificados liberam por curso só após todas as unidades e incluem a formação de 480 horas", () => {
  const certificates = buildCertificateCourses(lessons, courseTracks);
  assert.equal(certificates.length, 13);
  const python = certificates.find((item) => item.id === "python");
  const full = certificates.find((item) => item.id === "full-program");
  assert.equal(python.hours, 40);
  assert.equal(python.lessonIds.length, 40);
  assert.equal(full.hours, 480);
  assert.equal(full.lessonIds.length, 95);
  assert.equal(isCertificateEligible(python.lessonIds, python.lessonIds.slice(0, -1)), false);
  assert.equal(completedUnitCount(python.lessonIds, python.lessonIds.slice(0, 12)), 12);
  assert.equal(isCertificateEligible(python.lessonIds, python.lessonIds), true);
  assert.equal(isCertificateEligible(full.lessonIds, [...python.lessonIds, ...courseTracks[0].units.map((unit) => unit.id)]), false);
});

test("prosa livre aceita vocabulário próprio e exige acertar a decisão do cenário", () => {
  for (const lab of Object.values(practiceLabs).filter(lab => lab.type === "worksheet")) {
    const values = Object.fromEntries(lab.fields.map(field => [field.id, field.jsonKeys.length
      ? JSON.stringify({categoria:"troca", prioridade:2, justificativa:"O pedido chegou com defeito."})
      : "Comparo dois registros da mesma turma e documento o efeito previsto para cada escolha."]));
    assert.equal(evaluatePractice(lab, {values}).passed, false);
    assert.equal(evaluatePractice(lab, {values,review:(lab.review.answer+1)%3}).passed, false);
    assert.equal(evaluatePractice(lab, {values,review:lab.review.answer,trials:lab.trials?.map(item=>item.answer)}).passed, true);
  }
  const lab=practiceLabs["llm-03"];
  for (const prioridade of [0, 6, "3", null]) {
    const values={json:JSON.stringify({categoria:"entrega", prioridade, justificativa:"Pedido atrasado"})};
    assert.equal(evaluatePractice(lab, {values}).results[0].passed,false);
  }
});

test("campos em branco e seleções ausentes não equivalem a zero", () => {
  const lab = practiceLabs["ia-01"];
  assert.equal(evaluatePractice(lab,{answers:[" ",false,null]}).results.some(x=>x.passed),false);
  const calc={type:"calculator",fields:[{id:"c",answer:0.5,formula:"metade"}]};
  assert.equal(evaluatePractice(calc,{answers:{c:"0,5"}}).passed,true);
  assert.equal(evaluatePractice(calc,{answers:{c:" "}}).passed,false);
});

test("capstone exige acertar cada teste de aceitação mesmo com os três campos preenchidos", () => {
  const lab = practiceLabs["capstone-01"];
  const values = {
    publico: "Lia quer planejar quando conseguirá terminar o curso de Python.",
    aceitacao: "Ao perguntar pela duração, Lia deve receber as 40 horas e o nome da ficha usada.",
    escopo: "A secretaria recebe os pedidos de mudança de matrícula e confirma a operação.",
  };
  const base = {values, review: lab.review.answer, trials: lab.trials.map(trial => trial.answer)};
  assert.equal(evaluatePractice(lab, base).passed, true);
  for (const [index, trial] of lab.trials.entries()) {
    const trials = [...base.trials];
    trials[index] = (trial.answer + 1) % trial.options.length;
    assert.equal(evaluatePractice(lab, {...base, trials}).passed, false);
  }
});
