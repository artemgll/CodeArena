const initialFilters = () => ({q:'', level:'', topic:'', status:'', starred:false, sort:'id', asc:true, page:1})
let filters = initialFilters()
const statuses = {done:'Решена', started:'В процессе', new:'Не начата'}
function filteredTasks() {
  const f = filters
  const term = f.q.trim().toLowerCase().replace(/^#|^№/, '')
  return tasks.filter(t =>
    (f.level==='' || t.level===+f.level) && (!f.topic || t.topic===f.topic) &&
    (!f.status || f.status===taskStatus(t.id)) && (!f.starred || state.stars.includes(t.id)) &&
    (`${t.title} ${t.topic}`.toLowerCase().includes(term) || String(t.id)===term || pad(t.id)===term)
  ).sort((a,b) => {
    if (f.sort==='rate' && (a.rate===null || b.rate===null)) return Number(a.rate===null)-Number(b.rate===null)
    return (a[f.sort]-b[f.sort]) * (f.asc?1:-1)
  })
}
function renderCatalog() {
  const task = dailyTask()
  const topics = [...new Set(tasks.map(t=>t.topic))].sort((a,b)=>a.localeCompare(b,'ru'))
  main.innerHTML = `<section class="hero">
    <div class="eyebrow">${icon('sun',19)}Задача дня</div>
    <h1>${task.title}</h1>
    <div class="meta">${difficulty(task.level)}<span class="bullet"></span>${task.topic}</div>
    <a class="primary" href="#task/${task.id}">${stats.done.has(task.id)?'Открыть задачу':state.drafts[task.id]?'Продолжить':'Решить задачу'} ${icon('arrow',19)}</a>
  </section>
  <div class="columns">
    <section id="catalog">
      <div class="between title-row">
        <h2>Каталог задач <span id="count"></span></h2>
        <button class="link shuffle" data-action="random" title="Случайная задача" aria-label="Случайная задача">${icon('shuffle',18)}<span>Случайная задача</span></button>
      </div>
      <div class="toolbar">
        ${searchBox(filters.q, 'Поиск задач')}
        ${dropdown('level','Сложность',[['','Любая сложность'], ...levels.map((l,i)=>[String(i),l])],filters.level)}
        ${dropdown('topic','Тема',[['','Все темы'], ...topics.map(t=>[t,t])],filters.topic)}
        ${dropdown('status','Статус',[['','Все статусы'],...Object.entries(statuses)],filters.status)}
        <button class="control only-stars" data-action="only-stars" aria-pressed="${filters.starred}" aria-label="Только закладки" title="Только закладки">${icon('star',19)}</button>
      </div>
      <div class="filter-note" hidden></div>
      <div id="results"></div>
    </section>
    <aside>${progressCard()}${activityCard()}</aside>
  </div>`
  renderRows()
}
function renderRows() {
  const list = filteredTasks()
  const size = 10
  const f = filters
  f.page = Math.max(1,Math.min(f.page, Math.ceil(list.length / size)))
  $('#count').textContent = list.length
  const active = [f.q && '«'+f.q+'»', levels[f.level], f.topic, statuses[f.status], f.starred && 'Закладки'].filter(Boolean)
  const note = $('.filter-note')
  note.hidden = !active.length || !list.length
  note.innerHTML = `<span>${escapeText(active.join(' · '))}</span><button class="link" data-action="reset-catalog">Сбросить</button>`
  $('.shuffle').disabled = !list.length
  function order(key,text) {
    const symbol = f.sort===key && (key!=='id'|| !f.asc) ? (f.asc?'↑':'↓') : icon('sort',14)
    return `<button class="sort" data-action="sort" data-key="${key}">${text}${symbol}</button>`
  }
  const rows = list.slice((f.page-1)*size,f.page*size).map(t=>{
    const status = taskStatus(t.id)
    return `<div class="task-row">
      <span class="status ${status}" aria-label="${statuses[status]}" title="${statuses[status]}">${icon(status,19)}</span>
      <span class="id">${pad(t.id)}</span>
      <div class="task-name"><a href="#task/${t.id}">${t.title}</a><small>${t.topic}</small></div>
      ${difficulty(t.level)}
      <span class="rate">${t.rate===null?'—':t.rate.toLocaleString('ru-RU',{maximumFractionDigits:1})+'%'}</span>${starButton(t.id)}
    </div>`
  })
  $('#results').innerHTML = list.length?`<div class="panel table"><div class="task-row thead">
    <span>Статус</span>${order('id','№')}<span>Задача</span>${order('level','Сложность')}
    <span title="Доля принятых решений среди ваших отправок по задаче в этой вкладке">${order('rate','Успешность')}</span></div>
    ${rows.join('')}</div>${paging(f.page,list.length,size)}`:
    `<div class="panel">${empty(f.starred?'Нет подходящих закладок':'Задач не найдено','Попробуйте изменить запрос или фильтры.','reset-catalog')}</div>`
}
