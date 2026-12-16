"""Небольшие проверки механизма запуска. Запуск через python -m unittest."""
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from my_judge import check, check_one, prepare


class JudgeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        folder = TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        cls.root = Path(folder.name)
        prepare(cls.root)

    def test_correct(self) -> None:
        run = check_one(self.root, "print(sum(map(int, input().split())))", "2 -7", "-5")
        self.assertEqual(run, {"result": "ok", "output": "-5"})

    def test_examples_and_hidden(self) -> None:
        cases = [(1, "2 3", "5", 0), (2, "1 4", "5", 0), (3, "7 3", "10", 1)]
        code = "print(5)"
        submitted = check(self.root, code, cases)
        self.assertEqual(submitted["passed"], 2)
        self.assertEqual(submitted["total"], 3)
        self.assertEqual(submitted["result"], "wa")
        self.assertEqual(submitted["failed"], 3)
        self.assertEqual(len(submitted["examples"]), 2)

    def test_format(self) -> None:
        self.assertEqual(check_one(self.root, "print('A  ')", "", "A")["result"], "ok")
        self.assertEqual(check_one(self.root, "print('A B')", "", "A\nB")["result"], "wa")

    def test_errors(self) -> None:
        for code in ["print(", "print(1/0)", "print('x'*20000)", "a = bytearray(300*1024**2)"]:
            with self.subTest(code=code):
                self.assertEqual(check_one(self.root, code, "", "42")["result"], "re")

    def test_timeout(self) -> None:
        self.assertEqual(check_one(self.root, "while True: pass", "", "")["result"], "tle")
        self.assertEqual(check_one(self.root, "print(1)", "", "1")["result"], "ok")


if __name__ == "__main__":
    unittest.main()
