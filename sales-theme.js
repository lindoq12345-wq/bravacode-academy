import { bindTheme } from "./theme.js";

const button = document.querySelector("#sales-theme");
if (button) {
  const toggle = bindTheme(theme => {
    const light = theme === "dark";
    button.textContent = light ? "Claro" : "Escuro";
    button.setAttribute("aria-label", light ? "Ativar tema claro" : "Ativar tema escuro");
  });
  button.hidden = false;
  button.addEventListener("click", toggle);
}
