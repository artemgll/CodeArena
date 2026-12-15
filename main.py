"""CodeArena. Из этой папки запустите python main.py."""
from contextlib import asynccontextmanager, closing, nullcontext
import os
from pathlib import Path
import sqlite3
import subprocess
from tempfile import TemporaryDirectory
from threading import BoundedSemaphore
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

import judge

ROOT = Path(__file__).resolve().parent
render_host = os.environ.get("RENDER_EXTERNAL_HOSTNAME")
# На бесплатном Render две проверки по 256 МБ могут занять всю память сервиса.
slots = BoundedSemaphore(1 if render_host else 2)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    # В SQLite только каталог. Историю и черновики хранит вкладка браузера.
    with closing(sqlite3.connect(":memory:", check_same_thread=False)) as db:
        db.executescript((ROOT / "catalog.sql").read_text(encoding="utf-8"))
        db.execute("PRAGMA query_only = ON")
        db.row_factory = sqlite3.Row
        app.state.db = db
        # На Render интерпретатор уже подготовлен во время сборки.
        prepared = render_host and (judge.BUILD_DIR / "python.cwasm").is_file()
        with (nullcontext(judge.BUILD_DIR) if prepared else TemporaryDirectory()) as folder:
            app.state.runtime = Path(folder)
            if not prepared:
                judge.prepare(app.state.runtime)
            yield


app = FastAPI(title="CodeArena", lifespan=lifespan)
allowed_hosts = ["localhost", "127.0.0.1", "testserver"]
if render_host:
    allowed_hosts.append(render_host)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts)


@app.get("/api/tasks")
def get_tasks() -> list[dict]:
    db = app.state.db
    tasks = [dict(row, examples=[]) for row in db.execute("SELECT * FROM tasks ORDER BY id")]
    by_id = {task["id"]: task for task in tasks}
    for task_id, data, answer in db.execute(
        "SELECT task_id, data, answer FROM tests WHERE hidden = 0 ORDER BY task_id, number"
    ):
        by_id[task_id]["examples"].append([data, answer])
    return tasks


class Solution(BaseModel):
    code: str = Field(min_length=1, max_length=65536)
    submit: bool = False


@app.post("/api/tasks/{task_id}/check")
def check_solution(task_id: int, solution: Solution) -> dict:
    code = solution.code
    if "\x00" in code or not any(line.strip() and not line.lstrip().startswith("#")
                                for line in code.splitlines()):
        raise HTTPException(422, "Введите решение на Python")
    tests = app.state.db.execute(
        "SELECT number, data, answer, hidden FROM tests WHERE task_id = ? ORDER BY number",
        (task_id,),
    ).fetchall()
    if not tests:
        raise HTTPException(404, "Задача не найдена")
    if not slots.acquire(blocking=False):
        raise HTTPException(429, "Все проверки заняты. Повторите через несколько секунд.")
    try:
        return judge.check(app.state.runtime, code, tests, solution.submit)
    except (OSError, subprocess.CalledProcessError, ValueError) as exc:
        raise HTTPException(503, "Не удалось запустить проверку. Повторите попытку.") from exc
    finally:
        slots.release()


# Раздаём только файлы интерфейса, без базы тестов и интерпретатора.
app.mount("/assets", StaticFiles(directory=ROOT / "assets"))
app.mount("/js", StaticFiles(directory=ROOT / "js"))


@app.get("/", include_in_schema=False)
def index() -> FileResponse:
    return FileResponse(ROOT / "index.html")


@app.get("/{file_name}", include_in_schema=False)
def styles(file_name: str) -> FileResponse:
    if file_name not in {"style.css", "workspace.css"}:
        raise HTTPException(404)
    return FileResponse(ROOT / file_name)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
