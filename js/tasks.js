const levels = ['Лёгкая', 'Средняя', 'Сложная']
let tasks = []
const getTask = id => tasks.find(t => t.id === Number(id))

function prepareTask(task) {
  const examples = task.examples.map(({input, output}) => [input, output])
  return {...task, examples}
}

async function startApp() {
  main.innerHTML = '<p class="hint">Загрузка задач…</p>'
  try {
    if (location.protocol === 'file:') throw new Error()
    const response = await fetch('/api/tasks')
    if (!response.ok) throw new Error()
    tasks = (await response.json()).map(prepareTask)
    if (!tasks.length) {
      main.innerHTML = '<section class="panel empty"><h3>В каталоге пока нет задач</h3></section>'
      return
    }
  } catch {
    const help = location.protocol==='file:' ?
      'Откройте <a class="link" href="http://127.0.0.1:8767/">CodeArena на локальном сервере</a> после запуска my_main.py.' :
      'Проверьте, работает ли сервер, и обновите страницу.'
    main.innerHTML = `<section class="panel empty"><h3>Каталог недоступен</h3><p>${help}</p></section>`
    return
  }
  await loadHistory()
  window.addEventListener('hashchange',renderPage)
  renderPage()
  if (historyUnavailable) toast('История недоступна. Обновите страницу, чтобы повторить загрузку.')
}
