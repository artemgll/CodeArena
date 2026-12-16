// Даты считаем по календарю браузера. Черновики и закладки храним во вкладке.
const dayKey = date => [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join('-')
function pad(n) { return String(n).padStart(2, '0') }
function offsetDay(n, date = new Date()) {
  const day = new Date(date)
  day.setDate(day.getDate() + n)
  return day
}
const dateText = (date, opts = {day:'numeric',month:'short'}) => new Date(date).toLocaleDateString('ru-RU', opts).replace(/\.$/,'')
const timeText = date => new Date(date).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})
function plural(n, a, b, c) {
  if (n%100 >= 11 && n%100 <= 14) return c
  return n%10 === 1 ? a : (n%10 >= 2 && n%10 <= 4 ? b : c)
}
const verdicts = {ok:'Принято', wa:'Неверный ответ', tle:'Превышено время', re:'Ошибка выполнения'}
const key = 'codearena.session.v1'
let saved = true
function readSession() {
  try { return JSON.parse(sessionStorage.getItem(key)) }
  catch { return null }
}
const state = {stars:[], drafts:{}, font:15, ...readSession(), history:[]}
let historyUnavailable = false
function historyLabel() {
  if (historyUnavailable) return 'История загружена не полностью'
  return 'Все отправки на сервере'
}
async function loadHistory() {
  // В интерфейсе id — номер задачи, в таблице submissions — номер отправки.
  // CURRENT_TIMESTAMP в SQLite хранит время в UTC.
  state.history = []
  try {
    const response = await fetch('/api/submissions', {cache:'no-store'})
    if (!response.ok) throw new Error('HTTP ' + response.status)
    const rows = await response.json()
    state.history = rows.filter(row => getTask(row.task_id)).map(row => ({
      ...row,
      submissionId: row.id,
      id: row.task_id,
      at: Date.parse(row.created_at.replace(' ', 'T') + 'Z')
    }))
    historyUnavailable = false
  } catch (error) {
    historyUnavailable = true
    console.warn('Не удалось загрузить историю отправок', error)
  }
}
function save() {
  try {
    // Не дублируем исходный код всех решений из базы в хранилище вкладки.
    const {stars, drafts, font} = state
    sessionStorage.setItem(key,JSON.stringify({stars, drafts, font}))
    saved=true
  } catch { saved=false }
  return saved
}
function summary() {
  const days = {}, done = new Set(), tried = new Set()
  for (const r of state.history) {
    const date = dayKey(new Date(r.at))
    days[date] = (days[date] || 0) + 1
    tried.add(r.id)
    if (r.result === 'ok') done.add(r.id)
  }
  let streak = 0
  while (days[dayKey(offsetDay(-streak))]) streak++
  for (const task of tasks) {
    const attempts = state.history.filter(r=>r.id===task.id)
    task.rate = attempts.length ? 100*attempts.filter(r=>r.result==='ok').length/attempts.length : null
  }
  return {days, done, tried, streak}
}
function taskStatus(id) {
  if (stats.done.has(id)) return 'done'
  if (stats.tried.has(id) || state.drafts[id]?.trim()) return 'started'
  return 'new'
}
function dailyTask() {
  const days = (Date.parse(dayKey(new Date())) - Date.parse('2026-12-15')) / 86400000
  return tasks[Math.abs(days) % tasks.length]
}
let stats = summary()
save()
