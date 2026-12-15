"""Подготовка интерпретатора и сравнение вывода с ответами из каталога."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import wasmtime

ROOT = Path(__file__).resolve().parent
# https://github.com/brettcannon/cpython-wasi-build/releases/tag/v3.13.17
ARCHIVE = ROOT / "runtime/python-3.13.17-wasi.zip"
SHA256 = "ceec2512d4bf2d2377a4791603e9879329c9b6aa0e7514a19ef827cdefe3b274"


def prepare(directory: Path) -> None:
    # Компилируем проверенный интерпретатор один раз при старте сервера.
    if hashlib.sha256(ARCHIVE.read_bytes()).hexdigest() != SHA256:
        raise RuntimeError("Повреждён архив Python WASI")
    with ZipFile(ARCHIVE) as archive:
        archive.extractall(directory)
    module = wasmtime.Module.from_file(wasmtime.Engine(), str(directory / "python.wasm"))
    (directory / "python.cwasm").write_bytes(module.serialize())


def check_one(directory: Path, code: str, data: str, answer: str) -> dict:
    with TemporaryDirectory() as folder:
        input_file = Path(folder) / "input.txt"
        input_file.write_text(data + "\n", encoding="utf-8", newline="\n")
        try:
            worker = subprocess.run(
                [sys.executable, "-I", ROOT / "runner.py", directory, input_file],
                input=code.encode("utf-8"), capture_output=True, check=True, timeout=2,
            )
        except subprocess.TimeoutExpired:
            return {"result": "tle", "output": "Превышен лимит времени 2 с"}
    result = json.loads(worker.stdout)
    if result["result"] == "ok":
        # Пробелы в конце строки не влияют на ответ. Переносы между строками важны.
        lines = [line.rstrip() for line in result["output"].splitlines()]
        if lines != answer.splitlines():
            result["result"] = "wa"
    result["output"] = result["output"][:1500]
    return result


def check(directory: Path, code: str, tests: list[tuple], submit: bool) -> dict:
    public = []
    passed = 0
    verdict = "ok"
    first_error = None
    for number, data, answer, hidden in tests:
        if hidden and (not submit or first_error):
            break
        result = check_one(directory, code, data, answer)
        if not hidden:
            public.append(result)
        if result["result"] == "ok":
            passed += 1
        elif not first_error:
            verdict = result["result"]
            first_error = number
        if result["result"] == "tle":
            break
    return {"result": verdict, "examples": public, "passed": passed,
            "total": len(tests) if submit else sum(not t[3] for t in tests),
            "failed": first_error}
