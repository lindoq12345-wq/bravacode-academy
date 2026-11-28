"""Exercise the same reference code and criteria used by the browser."""
import contextlib
import io
import json
import os
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.stdin.reconfigure(encoding="utf-8")
LESSONS = json.load(sys.stdin)


def run_lesson(code, inputs, criteria):
    namespace = {"__name__": "__main__"}
    replies = iter(inputs.splitlines() if inputs else [])
    output = io.StringIO()

    def user_input(_prompt=""):
        try:
            return next(replies)
        except StopIteration as error:
            raise EOFError("Sem entradas de teste") from error

    cwd = os.getcwd()
    with tempfile.TemporaryDirectory() as directory:
        try:
            os.chdir(directory)
            with patch("builtins.input", side_effect=user_input), contextlib.redirect_stdout(output):
                exec(compile(code, "<aula>", "exec"), namespace)
                printed = output.getvalue()
                marks = []
                for criterion in criteria:
                    try:
                        passed = (
                            bool(eval(criterion["expression"], namespace))
                            if criterion["kind"] == "python" else criterion["expected"] in printed
                        )
                    except Exception:
                        passed = False
                    marks.append(passed)
            return marks
        finally:
            os.chdir(cwd)


class PythonCurriculumTest(unittest.TestCase):
    def test_reference_programs(self):
        self.assertEqual(len(LESSONS), 40)
        for lesson in LESSONS:
            with self.subTest(lesson=lesson["id"]):
                marks = run_lesson(lesson["code"], lesson["inputs"], lesson["criteria"])
                for mark, criterion in zip(marks, lesson["criteria"], strict=True):
                    self.assertTrue(mark, criterion["label"])

    def test_rejects_print_only(self):
        for lesson in LESSONS:
            with self.subTest(lesson=lesson["id"]):
                output = "\n".join(item.get("expected", "") for item in lesson["criteria"])
                marks = run_lesson("print(" + repr(output) + ")", "", lesson["criteria"])
                self.assertFalse(marks[0])

    def test_project_starters_require_work(self):
        projects = [lesson for lesson in LESSONS if lesson["starter"] != lesson["code"]]
        self.assertEqual(len(projects), 6)
        for lesson in projects:
            with self.subTest(lesson=lesson["id"]):
                try:
                    marks = run_lesson(lesson["starter"], lesson["inputs"], lesson["criteria"])
                except NotImplementedError:
                    continue
                self.assertFalse(all(marks))


if __name__ == "__main__":
    unittest.main()
