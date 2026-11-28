import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

const PYODIDE_VERSION = "314.0.8";
const PYODIDE_BASE = "https://cdn.jsdelivr.net/pyodide/v" + PYODIDE_VERSION + "/full/";
const OUTPUT_LIMIT = 30000;

let pyodidePromise;
let pyodide;
let inputLines = [];
let outputCharacters = 0;
let outputWasTruncated = false;
let activeRunId;

function emit(stream, value) {
  const text = String(value);
  if (!text) return;

  const remaining = OUTPUT_LIMIT - outputCharacters;
  if (remaining > 0) {
    const part = text.slice(0, remaining);
    outputCharacters += part.length;
    self.postMessage({ type: "output", stream, text: part, runId: activeRunId });
  }

  if (text.length > remaining && !outputWasTruncated) {
    outputWasTruncated = true;
    self.postMessage({
      type: "output",
      stream: "notice",
      text: "\n[Saída limitada a 30.000 caracteres.]\n",
      runId: activeRunId,
    });
  }
}

async function getPyodide() {
  if (!pyodidePromise) {
    pyodidePromise = loadPyodide({ indexURL: PYODIDE_BASE });
  }
  pyodide = await pyodidePromise;
  return pyodide;
}

function displayResult(value) {
  if (value === undefined || value === null) return "";
  if (typeof value === "object" && typeof value.toJs === "function") {
    try {
      const converted = value.toJs({ dict_converter: Object.fromEntries });
      const json = JSON.stringify(converted, null, 2);
      if (json !== undefined) return json;
    } catch {
      // Some Python objects cannot be converted to plain JavaScript values.
    }
    try {
      return value.toString();
    } catch {
      return "<resultado Python>";
    }
  }
  return String(value);
}

self.addEventListener("message", async (event) => {
  const message = event.data || {};
  if (message.type !== "run") return;

  activeRunId = message.runId;
  outputCharacters = 0;
  outputWasTruncated = false;

  try {
    self.postMessage({ type: "loading", runId: activeRunId });
    const runtime = await getPyodide();
    inputLines = Array.isArray(message.inputs) ? message.inputs.map(String) : [];
    runtime.setStdin({ stdin: () => inputLines.length ? inputLines.shift() : null });
    runtime.setStdout({ batched: (text) => emit("stdout", String(text) + "\n") });
    runtime.setStderr({ batched: (text) => emit("stderr", String(text) + "\n") });

    self.postMessage({ type: "ready", version: PYODIDE_VERSION, runId: activeRunId });
    const result = await runtime.runPythonAsync(String(message.code || ""));
    const display = displayResult(result);
    if (display) emit("stdout", display + "\n");
    if (result && typeof result.destroy === "function") result.destroy();
    self.postMessage({ type: "done", runId: activeRunId });
  } catch (error) {
    self.postMessage({
      type: "error",
      message: error && error.message ? error.message : String(error),
      runId: activeRunId,
    });
    self.postMessage({ type: "done", runId: activeRunId });
  }
});
