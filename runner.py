"""Один тест в отдельном процессе. Код решения получает только гостевой Python."""
import json
import sys
from pathlib import Path

import wasmtime as wasm


def run(directory: Path, input_file: str, code: str) -> dict:
    engine = wasm.Engine()
    module = wasm.Module.deserialize_file(engine, str(directory / "python.cwasm"))
    linker = wasm.Linker(engine)
    linker.define_wasi()

    # Суммарно сохраняем не более 16 КиБ вывода на тест.
    output = bytearray()
    errors = bytearray()
    overflow = False

    def capture(target: bytearray, chunk: bytes) -> int:
        nonlocal overflow
        if len(output) + len(errors) + len(chunk) > 16384:
            overflow = True
        else:
            target.extend(chunk)
        return len(chunk)

    wasi = wasm.WasiConfig()
    wasi.argv = ["python", "-B", "-S", "-P", "-X", "utf8", "-c", code]
    wasi.env = [("PYTHONHOME", "/python")]
    wasi.preopen_dir(str(directory / "lib"), "/python/lib", fs_mutable=False)
    wasi.stdin_file = input_file
    wasi.stdout_custom = lambda data: capture(output, data)
    wasi.stderr_custom = lambda data: capture(errors, data)

    failed = False
    with wasm.Store(engine) as store:
        store.set_limits(memory_size=256 * 1024 * 1024)
        store.set_wasi(wasi)
        instance = linker.instantiate(store, module)
        try:
            instance.exports(store)["_start"](store)
        except wasm.ExitTrap as exit_status:
            failed = exit_status.code != 0
        except wasm.Trap:
            failed = True

    if overflow:
        return {"result": "re", "output": "Превышен лимит вывода 16 КиБ"}
    if failed:
        message = errors.decode("utf-8", "replace").strip().replace('File "<string>"', 'File "main.py"')
        return {"result": "re", "output": message[-1500:] or "Программа завершилась с ошибкой"}
    return {"result": "ok", "output": output.decode("utf-8", "replace").rstrip()}


if __name__ == "__main__":
    solution = sys.stdin.buffer.read().decode("utf-8")
    print(json.dumps(run(Path(sys.argv[1]), sys.argv[2], solution)))
