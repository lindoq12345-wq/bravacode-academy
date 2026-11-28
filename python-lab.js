import { loadPythonEditor, suggestPython } from "./python-editor.js?v=0.4.0-lab2";
import { createTerminalInput, writeTerminalInput } from "./python-stdin.js?v=0.4.0-lab2";

const LOADING_LIMIT = 120_000;
const RUN_LIMIT = 12_000;
const INPUT_LIMIT = 180_000;

export function attachPythonLab(root, { criteria, starter, initialInputs, theme, filename, saveDraft, onVerified }) {
  const get = id => root.querySelector("#" + id);
  const form = get("python-lab");
  const codeArea = get("python-code");
  const inputArea = get("python-inputs");
  const terminalForm = get("terminal-input-form");
  const terminalInput = get("terminal-input");
  const output = get("python-output");
  const status = get("python-status");
  const runButton = get("run-python");
  const stopButton = get("stop-python");
  const verifyButton = get("verify-python");
  const suggestionButton = get("suggest-python");
  const feedback = get("check-result");
  const rows = [...root.querySelectorAll(".check-row")];

  let worker;
  let editor;
  let disposed = false;
  let restoring = false;
  let currentTheme = theme;
  let healthTimer;
  let sequence = 0;
  let revision = 0;
  let run;
  let lastResults;

  const code = () => editor?.getValue() ?? codeArea.value;
  function setCode(value) {
    if (editor) {
      if (editor.getValue() !== value) editor.setValue(value);
    } else {
      codeArea.value = value;
    }
  }

  function append(text) {
    output.append(document.createTextNode(text));
    output.scrollTop = output.scrollHeight;
  }

  function hideInput() {
    terminalForm.hidden = true;
    terminalInput.value = "";
  }

  function controls(active) {
    runButton.disabled = active;
    stopButton.hidden = !active;
    verifyButton.disabled = active || !lastResults;
  }

  function armTimer(timeout, explanation) {
    clearTimeout(healthTimer);
    healthTimer = setTimeout(() => cancel(explanation), timeout);
  }

  function invalidate(message = "") {
    revision++;
    lastResults = undefined;
    verifyButton.disabled = true;
    feedback.textContent = message;
    for (const row of rows) {
      row.classList.remove("passed", "failed");
      row.querySelector(".check-icon").textContent = "○";
      row.querySelector(".check-state").textContent = "";
    }
    onVerified(false);
  }

  function discard() {
    clearTimeout(healthTimer);
    worker?.terminate();
    worker = undefined;
    run = undefined;
    hideInput();
    controls(false);
  }

  function cancel(message) {
    discard();
    invalidate();
    status.textContent = message;
    append("\n" + message + "\n");
  }

  function finish() {
    const finished = run;
    clearTimeout(healthTimer);
    run = undefined;
    hideInput();
    if (finished.revision === revision) {
      let index = 0;
      lastResults = criteria.map(item => !finished.error && (
        item.kind === "output" ? finished.output.includes(item.expected) : finished.checks[index++] === true
      ));
    }
    controls(false);
    if (!finished.error) {
      status.textContent = lastResults
        ? "Execução concluída. Selecione Verificar para conferir os critérios."
        : "O rascunho mudou durante a execução. Execute novamente para verificar.";
    }
  }

  function receive({ data }) {
    if (!run || data.runId !== run.id) return;
    switch (data.type) {
      case "ready":
        status.textContent = "Python executando no navegador.";
        armTimer(RUN_LIMIT, "A execução passou de 12 segundos e foi interrompida.");
        break;
      case "output":
        run.output += data.text;
        append(data.text);
        break;
      case "input":
        terminalForm.hidden = false;
        status.textContent = "O programa aguardou input(). Digite uma resposta ou encerre a entrada.";
        terminalInput.focus();
        armTimer(INPUT_LIMIT, "A execução foi interrompida após três minutos aguardando uma entrada.");
        break;
      case "checks":
        run.checks = data.checks;
        break;
      case "error":
        run.error = true;
        append("\nErro Python:\n" + data.message + "\n");
        status.textContent = run.inputBuffer || !data.message.includes("EOFError")
          ? "A execução terminou com erro. Confira a mensagem no terminal."
          : "O programa pediu mais entradas. Complete as respostas e execute novamente.";
        break;
      case "done":
        finish();
        break;
    }
  }

  function getWorker() {
    if (!worker) {
      worker = new Worker(new URL("./python-worker.js?v=0.4.0-lab2", import.meta.url), { type: "module" });
      worker.addEventListener("message", receive);
      worker.addEventListener("error", () => {
        if (run) cancel("Não foi possível carregar o ambiente Python. Confira a conexão e tente de novo.");
      });
    }
    return worker;
  }

  function start(event) {
    event.preventDefault();
    if (run) return;
    invalidate();
    output.textContent = "";
    status.textContent = "Preparando Python. A primeira execução precisa de internet.";
    run = { id: ++sequence, revision, inputBuffer: createTerminalInput(), output: "", checks: [], error: false };
    const inputs = inputArea.value ? inputArea.value.split(/\r?\n/) : [];
    controls(true);
    armTimer(LOADING_LIMIT, "O ambiente Python demorou para carregar. Confira a conexão e tente novamente.");
    try {
      getWorker().postMessage({
        type: "run",
        runId: run.id,
        code: code(),
        inputs,
        inputBuffer: run.inputBuffer,
        expressions: criteria.filter(item => item.kind === "python").map(item => item.expression),
      });
    } catch {
      cancel("Não foi possível iniciar o ambiente Python neste navegador.");
    }
  }

  function submitTerminal(value) {
    if (!run?.inputBuffer || terminalForm.hidden) return;
    if (!writeTerminalInput(run.inputBuffer, value)) {
      status.textContent = "A resposta tem mais de 4 KiB. Reduza o texto e tente de novo.";
      return;
    }
    append(value === null ? "[Fim da entrada]\n" : "› " + value + "\n");
    hideInput();
    status.textContent = "Python executando no navegador.";
    armTimer(RUN_LIMIT, "A execução passou de 12 segundos e foi interrompida.");
    stopButton.focus();
  }

  function verify() {
    if (!lastResults) return;
    let passed = 0;
    rows.forEach((row, index) => {
      const ok = lastResults[index];
      if (ok) passed++;
      row.classList.toggle("passed", ok);
      row.classList.toggle("failed", !ok);
      row.querySelector(".check-icon").textContent = ok ? "✓" : "×";
      row.querySelector(".check-state").textContent = ok ? "Aprovado" : "Falhou";
    });
    const approved = passed === rows.length;
    feedback.textContent = passed + " de " + rows.length + " critérios atendidos." + (approved ? " Laboratório aprovado." : "");
    onVerified(approved);
  }

  function saveEdit(field, value) {
    if (restoring) return;
    saveDraft(field, value);
    invalidate("Execute novamente para atualizar os critérios.");
  }

  form.addEventListener("submit", start);
  codeArea.addEventListener("input", () => saveEdit("code", codeArea.value));
  inputArea.addEventListener("input", () => saveEdit("inputs", inputArea.value));
  verifyButton.addEventListener("click", verify);
  stopButton.addEventListener("click", () => cancel("Execução interrompida."));
  terminalForm.addEventListener("submit", event => {
    event.preventDefault();
    submitTerminal(terminalInput.value);
  });
  get("terminal-input-eof").addEventListener("click", () => submitTerminal(null));
  get("clear-output").addEventListener("click", () => { output.textContent = ""; });
  get("download-python").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([code()], { type: "text/x-python;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  get("restart-python").addEventListener("click", () => {
    discard();
    invalidate();
    output.textContent = "";
    status.textContent = "Ambiente reiniciado. Execute para iniciar uma sessão Python.";
  });
  get("reset-code").addEventListener("click", () => {
    discard();
    restoring = true;
    setCode(starter);
    inputArea.value = initialInputs;
    restoring = false;
    saveDraft("code", starter);
    saveDraft("inputs", initialInputs);
    invalidate();
    output.textContent = "";
    status.textContent = "Código inicial e entradas restaurados.";
  });

  function shortcuts(event) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key !== "Enter") return;
    event.preventDefault();
    if (event.shiftKey) verifyButton.click();
    else form.requestSubmit();
  }
  window.addEventListener("keydown", shortcuts);

  loadPythonEditor().then(CodeMirror => {
    if (!CodeMirror || disposed) return;
    editor = CodeMirror.fromTextArea(codeArea, {
      mode: "python",
      lineNumbers: true,
      indentUnit: 4,
      tabSize: 4,
      lineWrapping: true,
      extraKeys: { "Ctrl-Space": suggestPython, Tab: false, "Shift-Tab": false },
      theme: currentTheme === "dark" ? "material-darker" : "default",
    });
    editor.setSize("100%", "auto");
    editor.getInputField().setAttribute("aria-label", "Editor de código Python");
    editor.getInputField().setAttribute("aria-describedby", "python-shortcuts");
    editor.on("change", cm => saveEdit("code", cm.getValue()));
    suggestionButton.hidden = false;
    suggestionButton.addEventListener("click", () => {
      editor.focus();
      suggestPython(editor);
    });
    get("editor-host").classList.add("editor-ready");
  });

  return {
    setTheme(value) {
      currentTheme = value;
      editor?.setOption("theme", value === "dark" ? "material-darker" : "default");
    },
    restore(draft) {
      const changed = (typeof draft.code === "string" && draft.code !== code())
        || (typeof draft.inputs === "string" && draft.inputs !== inputArea.value);
      if (!changed) return;
      restoring = true;
      if (typeof draft.code === "string") setCode(draft.code);
      if (typeof draft.inputs === "string") inputArea.value = draft.inputs;
      restoring = false;
      invalidate("Rascunho sincronizado. Execute novamente para verificar.");
    },
    dispose() {
      disposed = true;
      discard();
      editor?.toTextArea();
      window.removeEventListener("keydown", shortcuts);
    },
  };
}
