// Данные одного сеанса вкладки. Даты считаем по календарю браузера.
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
const state = readSession() || {history:[], stars:[], drafts:{}, font:15}
function save() {
  try {
    sessionStorage.setItem(key,JSON.stringify(state))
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
  return getTask([8,23,13,25,27][Math.abs(days)%5])
}
let stats = summary()
save()
