import { bindTheme } from "./theme.js";
import { distributeLoad, modules, normalizeProgress, checkAnswer } from "./system-design-core.js";

const $ = id => document.getElementById(id);
const format = n => n.toLocaleString("pt-BR");
const theme = $("sd-theme");
const toggleTheme = bindTheme(current => {
  const light = current === "light";
  theme.textContent = light ? "🌙 Tema escuro" : "☀️ Tema claro";
  theme.setAttribute("aria-pressed", String(light));
});
theme.addEventListener("click", toggleTheme);

function updateSimulation() {
  const users = Number($("sd-users").value);
  const servers = Number($("sd-servers").value);
  const strategy = $("sd-strategy").value;
  const failure = $("sd-failure").checked;
  const result = distributeLoad(users, servers, 1000, strategy, failure);
  $("sd-users-value").textContent = format(users);
  $("sd-servers-value").textContent = format(servers);
  $("sd-request-users").textContent = format(users);
  $("sd-router").textContent = strategy === "single" ? "➡️ Rota única" : "⚖️ Balanceador";
  $("sd-served").textContent = format(result.served);
  $("sd-queued").textContent = format(result.queued);
  $("sd-capacity").textContent = format(result.capacity);
  $("sd-nodes").replaceChildren(...result.nodes.map(node => {
    const card = document.createElement("article");
    const state = node.online ? node.queued ? "overloaded" : "online" : "offline";
    const status = state === "overloaded" ? "Saturado" : state === "offline" ? "Indisponível" : "Ativo";
    card.className = "sd-node";
    card.innerHTML = `<span>Servidor ${node.id}</span><strong>${format(node.assigned)}</strong><progress value="${node.served}" max="1000" aria-label="Ocupação do servidor ${node.id}"></progress><span class="sd-node-state" data-state="${state}">${status}</span><span>Fila: ${format(node.queued)}</span>`;
    return card;
  }));
}
["sd-users", "sd-servers", "sd-strategy", "sd-failure"].forEach(id => $(id).addEventListener("input", updateSimulation));
$("sd-reset").addEventListener("click", () => {
  $("sd-users").value = 3000;
  $("sd-servers").value = 3;
  $("sd-strategy").value = "balanced";
  $("sd-failure").checked = false;
  updateSimulation();
});
updateSimulation();

const progressKey = "bravacode.system-design.v1";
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
