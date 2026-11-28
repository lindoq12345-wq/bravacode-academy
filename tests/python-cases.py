"""Exercise the exact same isolated checks that run in the Pyodide worker."""
import json
import sys
import unittest

sys.stdin.reconfigure(encoding="utf-8")
bundle = json.load(sys.stdin)
grader = {}
exec(bundle["grader"], grader)
lessons = bundle["lessons"]


def marks(lesson, source):
    return [grader["grade_case"](source, case, lesson["inputs"].splitlines()) for case in lesson["criteria"]]


class PythonCurriculumTest(unittest.TestCase):
    def test_all_solutions_and_starters(self):
        self.assertEqual(len(lessons), 40)
        for lesson in lessons:
            with self.subTest(lesson=lesson["id"]):
                results = marks(lesson, lesson["code"])
                for case, result in zip(lesson["criteria"], results, strict=True):
                    self.assertTrue(result["passed"], (case["label"], result["actual"]))
                for incomplete in (lesson["starter"], "", 'print("Prioridade")'):
                    self.assertFalse(all(item["passed"] for item in marks(lesson, incomplete)))

    def test_priority_false_positives_and_partial_credit(self):
        lesson = next(item for item in lessons if item["id"] == "python-06")
        empty = "def validar_prioridade(valor): pass\nprint('Prioridade')"
        self.assertFalse(any(item["passed"] for item in marks(lesson, empty)))
        permissive = lesson["code"].replace("1 <= prioridade <= 5", "0 <= prioridade <= 6")
        results = marks(lesson, permissive)
        self.assertEqual([c["label"] for c, r in zip(lesson["criteria"], results) if not r["passed"]],
                         ['validar_prioridade("0")', 'validar_prioridade("6")'])
        alternative = """def validar_prioridade(valor):
    if valor.strip() in ('1', '2', '3', '4', '5'):
        print('Prioridade registrada:', int(valor))
    else:
        print('Prioridade inválida')
validar_prioridade(input())
"""
        self.assertTrue(all(item["passed"] for item in marks(lesson, alternative)))

    def test_hardcoded_totals_and_boundary_conditions(self):
        for lesson_id, original, incorrect in [
            ("python-14", "total += minutos", "total = 25"),
            ("python-37", 'i["quantidade"] < i["minimo"]', 'i["quantidade"] <= i["minimo"]'),
        ]:
            with self.subTest(lesson=lesson_id):
                lesson = next(item for item in lessons if item["id"] == lesson_id)
                results = marks(lesson, lesson["code"].replace(original, incorrect))
                self.assertTrue(all(mark["passed"] for mark in results[:-1]))
                self.assertFalse(results[-1]["passed"])

    def test_wrong_unit_tests_do_not_certify_a_test_suite(self):
        lesson = next(item for item in lessons if item["id"] == "python-19")
        vacuous = lesson["code"].replace("self.assertEqual(somar(2, 3), 5)", "pass").replace("self.assertEqual(somar(-1, -2), -3)", "pass")
        self.assertFalse(marks(lesson, vacuous)[-1]["passed"])


if __name__ == "__main__":
    print(f"{len(lessons)} aulas · {sum(len(l['criteria']) for l in lessons)} casos de comportamento")
    unittest.main()
