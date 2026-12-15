const levels = ['Лёгкая', 'Средняя', 'Сложная']
let tasks = []
const getTask = id => tasks.find(t => t.id === Number(id))

async function startApp() {
  main.innerHTML = '<p class="hint">Загрузка задач…</p>'
  try {
    if (location.protocol === 'file:') throw new Error()
    const response = await fetch('/api/tasks')
    if (!response.ok) throw new Error()
    tasks = await response.json()
  } catch {
    const help = location.protocol==='file:' ?
      'Откройте <a class="link" href="http://127.0.0.1:8000/">CodeArena на локальном сервере</a> после запуска main.py.' :
      'Проверьте, работает ли сервер, и обновите страницу.'
    main.innerHTML = `<section class="panel empty"><h3>Каталог недоступен</h3><p>${help}</p></section>`
    return
  }
  window.addEventListener('hashchange',renderPage)
  renderPage()
}
