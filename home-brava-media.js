const dock = document.getElementById("radio-brava");
const radio = dock?.querySelector("audio");
const toggle = document.getElementById("brava-volume-toggle");
const panel = document.getElementById("brava-volume-panel");
const level = document.getElementById("brava-volume-level");
const tv = document.getElementById("brava-tv");

if (radio && toggle && panel && level) {
  const icon = toggle.querySelector("span");
  const label = panel.querySelector("output");
  const search = dock.querySelector("#radio-brava-options");

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) level.focus({ preventScroll: true });
  }

  toggle.addEventListener("click", () => {
    if (panel.hidden && search && !search.hidden) search.querySelector("[data-radio-close]")?.click();
    setOpen(panel.hidden);
  });
  level.addEventListener("input", () => {
    const volume = level.valueAsNumber;
    radio.volume = volume / 100;
    tv?.dispatchEvent(new CustomEvent("brava-volume-change", { detail: volume }));
    level.setAttribute("aria-valuetext", `${volume}%`);
    label.value = `${volume}%`;
    icon.textContent = volume === 0 ? "🔇" : volume < 50 ? "🔉" : "🔊";
  });
  document.addEventListener("click", (event) => {
    if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || panel.hidden) return;
    const focusInside = panel.contains(document.activeElement);
    setOpen(false);
    if (focusInside) toggle.focus({ preventScroll: true });
  });
  toggle.hidden = false;
}
