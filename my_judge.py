import hashlib
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import wasmtime

root = Path(__file__).resolve().parent


# https://github.com/brettcannon/cpython-wasi-build/releases/tag/v3.13.17
ARCHIVE = root / "runtime/python-3.13.17-wasi.zip"
SHA256 = "ceec2512d4bf2d2377a4791603e9879329c9b6aa0e7514a19ef827cdefe3b274"


def prepare(directory: Path) -> None:
    # Компилируем проверенный интерпретатор один раз для всех задач.
    if hashlib.sha256(ARCHIVE.read_bytes()).hexdigest() != SHA256:
        raise RuntimeError("Повреждён архив Python WASI")
    with ZipFile(ARCHIVE) as archive:
        archive.extractall(directory)
    module = wasmtime.Module.from_file(wasmtime.Engine(), str(directory / "python.wasm"))
    (directory / "python.cwasm").write_bytes(module.serialize())


def compare(output: str, answer: str) -> str:
    clean_output = [line.rstrip() for line in output.splitlines()]
    if clean_output == answer.splitlines():
        return "ok"
    else:
        return "wa"


def check_one(directory: Path, code: str, data: str, answer: str) -> dict:
    with TemporaryDirectory() as folder:
        file = Path(folder) / "input.txt"
        file.write_text(data=data + "\n", encoding="utf-8", newline="\n")
        try:
            worker = subprocess.run(
                [
                    root / ".venv" / "bin" / "python",
                    "-I",
                    root / "runner.py",
                    directory,
                    Path(folder) / "input.txt",
                ],
                input=code.encode("utf-8"),
                capture_output=True,
                check=True,
                timeout=2,
            )
        except subprocess.TimeoutExpired:
            return {"result": "tle", "output": "Превышен лимит времени 2 с"}
    result = json.loads(worker.stdout)
    if result["result"] == "ok":
        result["result"] = compare(result["output"], answer)
    return result


def check(directory: Path, code: str, tests: list[tuple]) -> dict:
    passed = 0
    public = []
    failed = None
    error_type = None
    for test in tests:
        number, data, answer, hidden = test
        if hidden:
            if failed:
                break

        result = check_one(directory, code=code, data=data, answer=answer)
        verdict = result["result"]
        if not hidden:
            public.append(result)
        if verdict == "ok":
            passed += 1
        elif verdict != "ok":
            if not failed:
                failed = number
                error_type = verdict
        if verdict == "tle":
            break

    return {
        "result": error_type if failed else "ok",
        "passed": passed,
        "total": len(tests),
        "failed": failed,
        "examples": public,
    }
