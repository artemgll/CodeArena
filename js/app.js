const pages = {tasks:'Задачи', history:'Отправки', stats:'Статистика'}
let route, current
let catalogScroll = 0
function header() {
  $('#header').innerHTML = `<div class="shell topbar">
    <a class="logo" href="#tasks"><img width="36" height="34" src="assets/mark.svg" alt="">CodeArena</a>
    <nav aria-label="Основная навигация">${Object.entries(pages).map(([key,name],i)=>`<a href="#${key}" ${route===key?'aria-current="page"':''}>${icon(['stack','history','chart'][i],19)}${name}</a>`).join('')}</nav>
    <div class="user">
      <button class="icon-btn theme-toggle" data-action="theme" aria-label="Тёмная тема">${icon('moon',19)}${icon('sun',20)}</button>
      <a class="streak" href="#stats" title="Дней подряд с отправками">
        <svg width="20" height="23" viewBox="0 0 20 24" aria-hidden="true"><path fill="#486bff" d="M9 0c2 5-3 8-4 11-.8-.6-1.6-2-1.6-3.4C-3 16 2 23 10 23c8.9 0 12.4-10 6.4-16.7.2 2-.7 3.4-1.3 3.7C15.4 6 12.9 2.1 9 0Z"/><path fill="#a9d4ff" d="M10 22c-5 0-5.4-5.5-2-9.1.1 1.5.8 2.3 1.3 2.6 1.1-1 1.8-2.6 1.6-4.1 4.6 5 3.7 10.6-.9 10.6Z"/></svg>
        ${stats.streak} ${plural(stats.streak,'день','дня','дней')}
      </a>
      <div class="guest" title="История общая для всех пользователей сервера"><img class="avatar" src="assets/avatar.svg" alt=""><span>Гость</span></div>
    </div>
  </div>`
  applyTheme()
}
function renderPage() {
  const wasSolving = !!current
  if (route==='tasks' && !current) catalogScroll = window.scrollY
  destroyEditor()
  chartObserver?.disconnect()
  modal.close()
  stats = summary()
  const [name,id] = location.hash.slice(1).split('/')
  current = name==='task' ? getTask(id) : null
  route = Object.hasOwn(pages,name) ? name : 'tasks'
  header()
  main.classList.toggle('workspace',!!current)
  document.title = (current?current.title:pages[route])+' · CodeArena'
  if (current) renderEditor()
  else if (route==='history') renderHistory()
  else if (route==='stats') renderStats()
  else renderCatalog()
  window.scrollTo(0,wasSolving && !current && route==='tasks'?catalogScroll:0)
  main.focus({preventScroll:true})
  if(!saved) toast('Хранилище браузера недоступно. Черновики и закладки видны до обновления страницы.')
}
function go(hash) {
  if(location.hash==='#'+hash) renderPage()
  else location.hash=hash
}
function option(name,value) {
  if(current) {
    editorOption(name,value)
  } else if(route==='history') {
    historyFilters.result=value
    historyFilters.page=1
    renderHistory()
  } else {
    filters[name]=value
    filters.page=1
    renderCatalog()
  }
}
function onSearch(field) {
  const history = route==='history'
  const f = history?historyFilters:filters
  f.page=1
  f.q=field.value
  $('.search kbd').hidden=!!f.q
  $('.search button').hidden=!f.q
  if(history) historyRows()
  else renderRows()
}
function toggleStar(button) {
  const id=Number(button.dataset.id)
  const remove=state.stars.includes(id)
  if(remove) state.stars=state.stars.filter(n=>n!==id)
  else state.stars.push(id)
  if(!save()) toast('Закладки доступны только до обновления страницы')
  if(filters.starred && !current) renderRows()
  else {
    button.setAttribute('aria-pressed',!remove)
    button.title=remove?'В закладки':'Убрать из закладок'
    button.setAttribute('aria-label',button.title)
  }
}
document.addEventListener('input', e=>{
  if(e.target.id==='query') onSearch(e.target)
})
document.addEventListener('change', e=>{
  if(e.target.id==='date') {
    historyFilters.date=e.target.value
    historyFilters.page=1
    historyRows()
  }
})
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]')
  if(b?.dataset.action!=='menu') closeMenus()
  const a = e.target.closest('a')
  if(a && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    if(a.hash==='#main') {
      e.preventDefault()
      main.focus()
      return
    }
    if(a.closest('dialog')) modal.close()
    if(a.hash==='#history') historyFilters=initialHistory()
    if(a.hash===location.hash) {
      e.preventDefault()
      if(a.hash==='#tasks') filters=initialFilters()
      renderPage()
    }
  }
  if(!b) return
  const d=b.dataset
  switch(d.action) {
    case 'theme':toggleTheme();break
    case 'close':modal.close();break
    case 'menu':toggleMenu(b);break
    case 'option':option(b.closest('.dropdown').dataset.name,d.value);break
    case 'star':toggleStar(b);break
    case 'random':{
      const choices = filteredTasks()
      if(choices.length) go('task/'+choices[Math.floor(Math.random()*choices.length)].id)
      break
    }
    case 'reset-catalog':filters=initialFilters();renderCatalog();break
    case 'reset-history':historyFilters=initialHistory();renderHistory();break
    case 'only-stars':
      filters.starred=!filters.starred
      filters.page=1
      b.setAttribute('aria-pressed',filters.starred)
      renderRows()
      break
    case 'sort':
      filters.asc=filters.sort===d.key?!filters.asc:true
      filters.sort=d.key
      filters.page=1
      renderRows()
      break
    case 'clear':
      $('#query').value=''
      onSearch($('#query'))
      $('#query').focus()
      break
    case 'page':
      if(route==='history') {historyFilters.page=+d.p;historyRows()}
      else {filters.page=+d.p;renderRows()}
      $('.toolbar').scrollIntoView({block:'start'})
      break
    case 'period':period=+d.days;renderStats();break
    case 'topic':filters={...initialFilters(),topic:d.topic};go('tasks');break
    case 'solved':filters={...initialFilters(),status:'done'};go('tasks');break
    case 'day':historyFilters={...initialHistory(),date:d.date};go('history');break
    default:editorAction(d,b)
  }
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') {
    if($('.options:not([hidden])')) {
      e.preventDefault()
      $('.options:not([hidden])').previousElementSibling.focus()
      closeMenus()
    } else if(current && main.classList.contains('expanded') && !modal.open) toggleEditorSize()
  }
  if(modal.open) return
  if(e.key==='/' && $('#query') && !e.target.closest('input,textarea')) {
    e.preventDefault()
    $('#query').focus()
  }
  if(e.target.matches('g[data-action]') && ['Enter',' '].includes(e.key)) {
    e.preventDefault()
    e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))
  }
})
startApp()
