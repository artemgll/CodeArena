from pathlib import Path
from tempfile import TemporaryDirectory

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from my_database import (
    get_all_tasks,
    get_submissions,
    get_tests,
    init_database,
    save_submission,
)
from my_judge import check, prepare, root


app = FastAPI()

# Публикуем только интерфейс. Исходники и тесты остаются на сервере.
app.mount("/assets", StaticFiles(directory=root / "assets"))
app.mount("/js", StaticFiles(directory=root / "js"))


@app.get("/", include_in_schema=False)
def index():
    return FileResponse(root / "index.html")


@app.get("/style.css", include_in_schema=False)
def styles():
    return FileResponse(root / "style.css")


@app.get("/workspace.css", include_in_schema=False)
def workspace_styles():
    return FileResponse(root / "workspace.css")


class Solution(BaseModel):
    code: str = Field(min_length=1, max_length=65000)


@app.post("/api/tasks/{task_id}/check")
def check_solution(task_id: int, payload: Solution) -> dict:
    code = payload.code
    if not code.strip():
        raise HTTPException(status_code=422, detail="Пустой код")
    tests = get_tests(task_id)
    if not tests:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    result = check(app.state.runtime, code, tests)
    save_submission(task_id=task_id, code=code, result=result)
    return result


@app.get("/api/tasks")
def get_tasks() -> list[dict]:
    return get_all_tasks()


@app.get("/api/submissions")
def get_history() -> list[dict]:
    return get_submissions()


if __name__ == "__main__":
    init_database()
    with TemporaryDirectory() as file:
        directory = Path(root / file)
        prepare(directory)
        app.state.runtime = directory
        uvicorn.run(app, host="127.0.0.1", port=8767)
