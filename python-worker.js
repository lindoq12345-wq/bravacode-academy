import { pythonGrader } from "./python-grader.js?v=0.4.0-pratica4";
import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";
import { readTerminalInput } from "./python-stdin.js?v=0.4.0-lab2";

const VERSION = "314.0.8";
const INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v" + VERSION + "/full/";
const OUTPUT_LIMIT = 30_000;
const FLUSH_SIZE = 512;
const FLUSH_INTERVAL = 60;
let runtimePromise;
let running = false;

function createOutput(send) {
  let pending = "";
  let length = 0;
  let truncated = false;
  let lastFlush = -Infinity;
  function flush() {
    if (!pending) return;
    send("output", { text: pending });
    pending = "";
    lastFlush = performance.now();
  }
  function append(value) {
    const text = String(value);
    const remaining = OUTPUT_LIMIT - length;
    const part = text.slice(0, remaining);
    pending += part;
    length += part.length;
    if (text.length > remaining && !truncated) {
      truncated = true;
      pending += "\n[Saída limitada a 30.000 caracteres.]\n";
    }
    if (pending.length >= FLUSH_SIZE || performance.now() - lastFlush >= FLUSH_INTERVAL) flush();
  }
  return { append, flush };
}

function displayResult(value) {
  if (value === undefined || value === null) return "";
  try {
    return String(value);
  } catch {
    return "<resultado Python>";
  }
}

async function run(message) {
  running = true;
  const send = (type, data = {}) => self.postMessage({ type, runId: message.runId, ...data });
  const output = createOutput(send);
  let namespace;
  try {
    send("loading");
    // The educational exercises are Python-only. The JS bridge receives no browser APIs.
    runtimePromise ??= loadPyodide({ indexURL: INDEX_URL, jsglobals: Object.create(null) }).catch(error => {
      runtimePromise = undefined;
      throw error;
    });
    const runtime = await runtimePromise;
    if (message.type === "verify") {
      namespace = runtime.runPython("dict()");
      runtime.runPython(pythonGrader, { globals: namespace });
      namespace.set("source", String(message.code ?? ""));
      namespace.set("default_json", JSON.stringify(message.inputs));
      send("ready", { version: VERSION });
      const checks = [];
      for (const criterion of message.criteria) {
        namespace.set("case_json", JSON.stringify(criterion));
        const mark = runtime.runPython(
          "json.dumps(grade_case(source, json.loads(case_json), json.loads(default_json)))",
          { globals: namespace }
        );
        checks.push(JSON.parse(mark));
      }
      send("checks", { checks });
      return;
    }
    const lines = Array.isArray(message.inputs) ? message.inputs.map(String) : [];
    let nextLine = 0;
    const stdin = () => {
      if (nextLine < lines.length) {
        const answer = lines[nextLine++];
        output.append("› " + answer + "\n");
        return answer;
      }
      if (!message.inputBuffer) return null;
      return readTerminalInput(message.inputBuffer, () => {
        output.flush();
        send("input");
      });
    };

    runtime.setStdin({ stdin });
    function streamToTerminal() {
      const decoder = new TextDecoder();
      return { write(bytes) {
        output.append(decoder.decode(bytes, { stream: true }));
        return bytes.length;
      }};
    }
    runtime.setStdout(streamToTerminal());
    runtime.setStderr(streamToTerminal());
    namespace = runtime.runPython("dict(__name__='__main__')");
    send("ready", { version: VERSION });
    const result = await runtime.runPythonAsync(String(message.code ?? ""), { globals: namespace });
    try {
      const display = displayResult(result);
      if (display) output.append(display + "\n");
    } finally {
      result?.destroy?.();
    }
    output.flush();

  } catch (error) {
    output.flush();
    send("error", { message: String(error?.message ?? error).slice(0, OUTPUT_LIMIT) });
  } finally {
    namespace?.destroy();
    send("done");
    running = false;
  }
}

self.addEventListener("message", ({ data }) => {
  if (["run", "verify"].includes(data?.type) && !running) void run(data);
});
