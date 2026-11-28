// Shared by the browser worker and the curriculum regression suite.
export const pythonGrader = String.raw`
import ast
import builtins
import contextlib
import io
import json
import os
import tempfile
import traceback
import unittest
from unittest.mock import patch


class Transcript(io.StringIO):
    def write(self, text):
        if self.tell() + len(text) > 30000:
            raise ValueError("A saída do teste passou de 30.000 caracteres.")
        return super().write(text)


def compile_case(source, fixture):
    if not fixture:
        return compile(source, "<seu código>", "exec")
    tree = ast.parse(source, "<seu código>")
    for statement in tree.body:
        if isinstance(statement, (ast.Assign, ast.AnnAssign)):
            targets = statement.targets if isinstance(statement, ast.Assign) else [statement.target]
            if any(isinstance(target, ast.Name) and target.id == fixture["variable"] for target in targets):
                replacement = ast.parse(repr(fixture["data"]), mode="eval").body
                statement.value = ast.copy_location(replacement, statement)
                return compile(ast.fix_missing_locations(tree), "<seu código>", "exec")
    raise ValueError("Mantenha a atribuição inicial de " + fixture["variable"] + " para receber a segunda amostra.")


def grade_case(source, case, default_inputs):
    namespace = {"__name__": "__main__"}
    answers = iter(case.get("inputs", default_inputs))
    console = Transcript()

    def read_input(prompt=""):
        try:
            return next(answers)
        except StopIteration:
            raise EOFError("O programa pediu mais entradas do que o exercício prevê.") from None

    def printed(function, *args):
        capture = Transcript()
        with contextlib.redirect_stdout(capture):
            function(*args)
        return capture.getvalue().strip()

    def error_type(function, *args):
        try:
            function(*args)
        except Exception as error:
            return type(error).__name__
        return "sem exceção"

    def detects_wrong_sum(test_class):
        suite = unittest.defaultTestLoader.loadTestsFromTestCase(test_class)
        with patch.dict(namespace, {"somar": lambda a, b: 0}):
            result = unittest.TestResult()
            suite.run(result)
        return bool(result.failures) and not result.errors

    original_dir = os.getcwd()
    try:
        with tempfile.TemporaryDirectory() as directory:
            os.chdir(directory)
            try:
                with patch.object(builtins, "input", read_input), contextlib.redirect_stdout(console), contextlib.redirect_stderr(console):
                    exec(compile_case(source, case.get("fixture")), namespace)
                    scope = dict(namespace, saida=console.getvalue().strip(), impresso=printed, tipo_de_erro=error_type, detecta_soma_incorreta=detects_wrong_sum)
                    actual = eval(case["expression"], scope)
                    expected = case["expected"]
                    passed = actual == expected
                    if case.get("message"):
                        passed = isinstance(actual, str) and (actual == expected or (
                            actual.startswith(expected + ":") and "\n" not in actual))
                    if type(expected) in (int, float) and isinstance(actual, bool):
                        passed = False
                    if isinstance(expected, bool):
                        passed = type(actual) is bool and passed
                    received = actual if isinstance(actual, str) else repr(actual)
                    return {"passed": bool(passed), "actual": received[:240] or "(sem saída)"}
            finally:
                os.chdir(original_dir)
    except (Exception, SystemExit) as error:
        frames = [frame for frame in traceback.extract_tb(error.__traceback__) if frame.filename == "<seu código>"]
        line = frames[-1].lineno if frames else getattr(error, "lineno", None)
        where = f" na linha {line}" if line else ""
        return {"passed": False, "actual": f"{type(error).__name__}{where}: {error}"[:240].rstrip(": ")}
`;
