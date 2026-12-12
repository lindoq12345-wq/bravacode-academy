// Progresso da trilha "IA na prática — rumo à certificação".
// Salvo apenas no navegador da pessoa, sem conta e sem envio de dados.
const STORAGE_KEY = "bravacode-certificacao-ia-progresso";
const boxes = [...document.querySelectorAll("[data-semana]")];
const panel = document.getElementById("progresso");
const status = document.getElementById("progresso-status");
const bar = document.getElementById("progresso-barra");

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.map(String) : [];
  } catch {
    return [];
  }
}

function render() {
  const done = boxes.filter((box) => box.checked).length;
  if (status) status.textContent = `${done} de ${boxes.length} semanas concluídas`;
  if (bar) bar.value = done;
}

if (boxes.length && panel) {
  const saved = new Set(load());
  for (const box of boxes) {
    box.checked = saved.has(box.dataset.semana);
    box.closest(".lesson-check")?.removeAttribute("hidden");
    box.addEventListener("change", () => {
      const done = boxes.filter((item) => item.checked).map((item) => item.dataset.semana);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
      } catch {
        // Sem armazenamento disponível, o progresso vale só nesta visita.
      }
      render();
    });
  }
  panel.removeAttribute("hidden");
  render();
}
