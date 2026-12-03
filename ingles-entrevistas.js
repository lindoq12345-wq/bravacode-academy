import { bindTheme } from "./theme.js";

const themeButton = document.querySelector("#career-theme");
const toggleTheme = bindTheme((theme) => {
  const next = theme === "dark" ? "claro" : "escuro";
  themeButton.textContent = theme === "dark" ? "☀ Claro" : "☾ Escuro";
  themeButton.setAttribute("aria-label", `Ativar tema ${next}`);
});
themeButton.addEventListener("click", toggleTheme);
themeButton.hidden = false;

const key = "bravacode.english-interviews.progress.v1";
const inputs = [...document.querySelectorAll("input[data-lesson]")];
const allowed = new Set(inputs.map((input) => input.dataset.lesson));
const bar = document.querySelector("#course-progress-bar");
const status = document.querySelector("#course-progress-status");
const note = document.querySelector("#course-progress-note");
const fallback = "O armazenamento está indisponível. O progresso fica nesta página até fechá-la.";
let complete = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(key) || "[]");
  if (Array.isArray(saved)) complete = new Set(saved.filter((value) => allowed.has(value)));
} catch {
  note.textContent = fallback;
}

function render() {
  bar.max = inputs.length;
  bar.value = complete.size;
  status.textContent = `${complete.size} de ${inputs.length} aulas concluídas`;
}

for (const input of inputs) {
  const lesson = input.dataset.lesson;
  input.checked = complete.has(lesson);
  input.closest("label").hidden = false;
  input.addEventListener("change", () => {
    if (input.checked) complete.add(lesson);
    else complete.delete(lesson);
    try {
      localStorage.setItem(key, JSON.stringify([...complete]));
    } catch {
      note.textContent = fallback;
    }
    render();
  });
}
render();
document.querySelector("#course-progress").hidden = false;
