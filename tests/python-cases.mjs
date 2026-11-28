import { pythonGrader } from "../python-grader.js";
import { spawnSync } from "node:child_process";

import { lessons } from "../data.js";
import { buildPythonCriteria } from "../python-criteria.js";
import { getPythonStarter } from "../python-projects.js";

const lessonsAndCriteria = lessons.map(lesson => ({
  id: lesson.id,
  code: lesson.code,
  starter: getPythonStarter(lesson),
  inputs: lesson.inputs,
  criteria: buildPythonCriteria(lesson),
}));
const filename = new URL("./python-cases.py", import.meta.url);
const { fileURLToPath } = await import("node:url");
const result = spawnSync(process.env.BRAVACODE_PYTHON || "python", [fileURLToPath(filename)], {
  input: JSON.stringify({ grader: pythonGrader, lessons: lessonsAndCriteria }),
  encoding: "utf8",
  stdio: ["pipe", "inherit", "inherit"],
  timeout: 30_000,
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
