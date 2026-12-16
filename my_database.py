import json
import sqlite3
from contextlib import closing
from pathlib import Path

root = Path(__file__).resolve().parent


def init_database() -> None:
    # Каталог можно загрузить повторно. История отправок сохраняется.
    sql = (root / "my_catalog.sql").read_text(encoding="utf-8")
    with closing(sqlite3.connect(root / "codearena.sqlite")) as connection:
        connection.executescript(sql)


def get_tests(task_id: int) -> list[tuple]:
    connection = sqlite3.connect(root / "codearena.sqlite")
    cursor = connection.execute(
        "SELECT number, data, answer, hidden FROM tests WHERE task_id = ? ORDER BY number ASC",
        (task_id,),
    )
    result = cursor.fetchall()  # list of tuples
    connection.close()
    return result


def get_all_tasks() -> list[dict]:
    connection = sqlite3.connect(root / "codearena.sqlite")
    connection.row_factory = (
        sqlite3.Row
    )  # чтобы можно было обращаться по именам столбцов
    cursor1 = connection.execute("SELECT * FROM tasks ORDER BY id ASC")
    cursor2 = connection.execute(
        "SELECT task_id, data, answer FROM tests WHERE hidden = 0 ORDER BY task_id, number"
    )
    result = cursor1.fetchall()
    open_tests = cursor2.fetchall()
    connection.close()
    result = [dict(el, examples=[]) for el in result]
    by_id = {task["id"]: task for task in result}

    for test in open_tests:
        task_id, data, answer = test
        by_id[task_id]["examples"].append({"input": data, "output": answer})

    return result


def save_submission(task_id: int, code: str, result: dict) -> None:
    verdict = result["result"]
    passed = result["passed"]
    total = result["total"]
    failed = result["failed"]
    examples = json.dumps(result["examples"])
    connection = sqlite3.connect(root / "codearena.sqlite")
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute(
        "INSERT INTO submissions (task_id, code, result, passed, total, failed, examples) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (task_id, code, verdict, passed, total, failed, examples),
    )
    connection.commit()
    connection.close()


def get_submissions() -> list[dict]:
    result = []
    connection = sqlite3.connect(root / "codearena.sqlite")
    connection.row_factory = sqlite3.Row
    cursor = connection.execute(
        "SELECT * FROM submissions ORDER BY created_at DESC, id DESC"
    )
    submissions = cursor.fetchall()
    connection.close()
    for submission in submissions:
        submission = dict(submission)
        submission["examples"] = json.loads(submission["examples"])
        result.append(submission)
    return result
