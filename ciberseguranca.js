import { bindTheme } from "./theme.js";
import { scenarios, evaluateDecision, scoreDecisions, modules, normalizeProgress, checkAnswer } from "./ciberseguranca-core.js";

const $ = id => document.getElementById(id);
const format = n => n.toLocaleString("pt-BR");
const theme = $("sd-theme");
const toggleTheme = bindTheme(current => {
  const light = current === "light";
  theme.textContent = light ? "🌙 Tema escuro" : "☀️ Tema claro";
  theme.setAttribute("aria-pressed", String(light));
});
theme.addEventListener("click", toggleTheme);

const select = $("cs-case");
const labels = {allow: "Permitir", review: "Investigar", contain: "Conter / bloquear"};
const decisions = Object.create(null);
select.replaceChildren(...scenarios.map((scenario,index) => new Option(`${index+1}. ${scenario.title}`, scenario.id)));
function renderSimulation() {
  const index = scenarios.findIndex(s => s.id === select.value);
  const scenario = scenarios[index];
  if (!scenario) return;
  $("cs-icon").textContent = scenario.icon;
  $("cs-case-label").textContent = `CENÁRIO ${String(index+1).padStart(2,"0")} DE 08`;
  $("cs-case-title").textContent = scenario.title;
  $("cs-detail").textContent = scenario.detail;
  $("cs-evidence").textContent = scenario.evidence;
  const feedback = $("cs-feedback");
  const prior = decisions[scenario.id];
  for (const button of document.querySelectorAll("[data-action]")) {
    button.setAttribute("aria-pressed",String(button.dataset.action === prior));
  }
  if (prior) {
    const result = evaluateDecision(scenario.id,prior);
    feedback.dataset.result = result.correct ? "correct" : "incorrect";
    feedback.textContent = result.correct ? `Correto! ${result.reason}` : `Reconsidere: neste cenário, a melhor decisão é ${labels[result.expected]}. ${result.reason}`;
  } else {
    delete feedback.dataset.result;
    feedback.textContent = "Selecione uma ação para avaliar.";
  }
  const score = scoreDecisions(decisions);
  $("cs-reviewed").textContent = format(score.reviewed);
  $("cs-correct").textContent = format(score.correct);
  $("cs-pending").textContent = format(score.pending);
}
select.addEventListener("change",renderSimulation);
document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
  decisions[select.value] = button.dataset.action;
  renderSimulation();
}));
$("cs-next").addEventListener("click", () => { select.selectedIndex = (select.selectedIndex+1)%scenarios.length; renderSimulation(); });
$("cs-reset").addEventListener("click", () => { for (const id of Object.keys(decisions)) delete decisions[id]; select.selectedIndex = 0; renderSimulation(); });
renderSimulation();

const progressKey = "bravacode.ciberseguranca.v1";
let completed = [];
try { completed = normalizeProgress(JSON.parse(localStorage.getItem(progressKey))); } catch { /* Progresso funciona na sessão. */ }
function updateProgress() {
  $("sd-progress").value = completed.length;
  $("sd-progress-label").textContent = `${completed.length} de ${modules.length} módulos`;
  modules.forEach(m => {
    const mark = $(`sd-mark-${m.id}`);
    if (mark) mark.textContent = completed.includes(m.id) ? "✓ Concluído" : m.duration;
  });
}
function renderLessons() {
  // Todo conteúdo aqui é autoral, estático e controlado pelo próprio módulo.
  $("sd-lessons").innerHTML = modules.map((m, i) => `<details class="sd-lesson" id="sd-lesson-${m.id}">
    <summary><span aria-hidden="true">${m.icon}</span><span class="sd-lesson-title">${String(i + 1).padStart(2, "0")} · ${m.title}</span><span class="sd-complete" id="sd-mark-${m.id}"></span></summary>
    <div class="sd-lesson-body"><p>${m.lesson}</p><h3>Exemplo prático</h3><p>${m.example}</p>
    <div class="sd-practice"><h3>🧪 Desafio</h3><p>${m.practice}</p></div>
    <form id="sd-form-${m.id}"><fieldset class="sd-quiz"><legend>${m.question}</legend>
    ${m.options.map((option, index) => `<label><input name="answer" type="radio" value="${index}" required> ${option}</label>`).join("")}
    <button type="submit">Verificar resposta</button></fieldset><p class="sd-feedback" id="sd-feedback-${m.id}" role="status" aria-live="polite"></p></form></div></details>`).join("");
  modules.forEach(m => {
    $(`sd-form-${m.id}`).addEventListener("submit", event => {
      event.preventDefault();
      const selected = new FormData(event.currentTarget).get("answer");
      const correct = selected !== null && checkAnswer(m.id, Number(selected));
      const feedback = $(`sd-feedback-${m.id}`);
      feedback.dataset.result = correct ? "correct" : "incorrect";
      if (!correct) {
        feedback.textContent = "Ainda não. Releia o exemplo e tente novamente.";
        return;
      }
      feedback.textContent = `Correto! ${m.explanation}`;
      completed = normalizeProgress([...completed, m.id]);
      try { localStorage.setItem(progressKey, JSON.stringify(completed)); } catch { /* Continua na sessão. */ }
      updateProgress();
    });
  });
  updateProgress();
}
renderLessons();
