"use strict";

const arena = document.querySelector("#codearena");
const tabs = arena.querySelectorAll(".arena-tabs button");
const editor = arena.querySelector("#solution");
const lineNumbers = arena.querySelector(".arena-lines");
const submit = arena.querySelector(".arena-submit");
const status = arena.querySelector(".arena-status");
const historyTable = arena.querySelector("table");
const historyBody = historyTable.tBodies[0];
const emptyHistory = arena.querySelector(".arena-empty");
const demo = arena.dataset.mode === "demo";

const task = { id: 1, title: "Сумма двух чисел" };
const starterCode = "a, b = map(int, input().split())\nprint(a + b)\n";
const storageKey = "codearena.demo.submissions";
const verdicts = {
  AC: "Принято",
  WA: "Неверный ответ",
  RE: "Ошибка выполнения",
  TLE: "Превышено время",
  OLE: "Превышен лимит вывода",
  JE: "Проверка недоступна",
};

function readDemoHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isResult).slice(0, 50) : [];
  } catch {
    return [];
  }
}

function isResult(result) {
  return result !== null && typeof result === "object"
    && Object.hasOwn(verdicts, result.verdict)
    && Number.isInteger(result.passed) && result.passed >= 0
    && Number.isInteger(result.total) && result.total > 0
    && result.passed <= result.total;
}

let submissions = demo ? readDemoHistory() : [];

function renderHistory() {
  historyBody.replaceChildren();
  historyTable.hidden = submissions.length === 0;
  emptyHistory.hidden = !historyTable.hidden;

  for (const result of submissions) {
    const row = historyBody.insertRow();
    for (const value of [task.title, verdicts[result.verdict], `${result.passed} / ${result.total}`]) {
      row.insertCell().textContent = value;
    }
  }
}

function saveSubmission(result) {
  submissions = [result, ...submissions].slice(0, 50);
  if (demo) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(submissions));
    } catch {
      // The current session still keeps its history if storage is unavailable.
    }
  }
  renderHistory();
}

for (const tab of tabs) {
  tab.addEventListener("click", () => {
    for (const candidate of tabs) {
      const selected = candidate === tab;
      candidate.setAttribute("aria-pressed", String(selected));
      document.getElementById(candidate.getAttribute("aria-controls")).hidden = !selected;
    }
  });
}

function syncScroll() {
  lineNumbers.scrollTop = editor.scrollTop;
}

function updateLineNumbers() {
  const count = editor.value.split("\n").length;
  lineNumbers.textContent = Array.from({ length: count }, (_, index) => index + 1).join("\n");
  syncScroll();
}

function showStatus(message, kind = "") {
  status.textContent = message;
  status.toggleAttribute("data-done", kind === "success");
  status.toggleAttribute("data-error", kind === "error");
}

async function submitSolution(source) {
  if (demo) {
    return { verdict: "AC", passed: 3, total: 3 };
  }

  const response = await fetch("/api/submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ task_id: task.id, source }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(result?.error || `Сервер вернул ошибку HTTP ${response.status}.`);
  }
  if (!isResult(result)) {
    throw new Error("Сервер вернул результат в неизвестном формате.");
  }
  return result;
}

async function handleSubmit() {
  if (submit.disabled) return;

  const source = editor.value;
  if (!source.trim()) {
    showStatus("Введи код решения.", "error");
    editor.focus();
    return;
  }

  submit.disabled = true;
  showStatus("Отправляем…");
  try {
    const result = await submitSolution(source);
    saveSubmission(result);
    const label = demo ? "Демо · " : "";
    showStatus(`${label}${verdicts[result.verdict]} · ${result.passed} / ${result.total}`,
      result.verdict === "AC" ? "success" : "error");
  } catch (error) {
    showStatus(error.message || "Не удалось отправить решение.", "error");
  } finally {
    submit.disabled = false;
  }
}

editor.value = starterCode;
editor.addEventListener("input", updateLineNumbers);
editor.addEventListener("scroll", syncScroll);
editor.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
    event.preventDefault();
    handleSubmit();
  }
});
submit.addEventListener("click", handleSubmit);
if (!demo) showStatus("");
updateLineNumbers();
renderHistory();
