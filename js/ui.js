const $ = (q, root = document) => root.querySelector(q)
const $$ = (q, root = document) => [...root.querySelectorAll(q)]
const main = $('#main')
const modal = $('#modal')
const escapeText = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths = {
  moon:'M20.8 14A9.1 9.1 0 0 1 10 3.2 9.1 9.1 0 1 0 20.8 14Z',
  stack:'M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17',
  history:'M3 11a9 9 0 1 1 2 7M3 4v7h6m3-4v5l3 2',
  chart:'M4 20V11M11 20V4M18 20V8',
  down:'m6 9 6 6 6-6', prev:'m15 18-6-6 6-6', next:'m9 18 6-6-6-6',
  arrow:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7-7-7 7 7 7',
  upRight:'M5 19 19 5H6m13 0v13',
  shuffle:'M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.5 5-3.5M14 9c2-2 3-3 5-3h2m-3-3 3 3-3 3',
  search:'M17 10.5a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 0 1 13.6 0ZM15.2 15.5l5.3 5.3',
  star:'M6.5 3h11Q19 3 19 4.5V21l-7-4.6L5 21V4.5Q5 3 6.5 3Z',
  check:'m5 12 4.5 4.5 9-10',
  done:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7.5 12l3 3 6-6',
  started:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l3.5 2',
  new:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  timer:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  close:'M6 6l12 12M6 18 18 6',
  sort:'M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2M12 21v2M1 12h2m18 0h2M4 4l1.6 1.6M18.4 18.4 20 20M20 4l-1.6 1.6M5.6 18.4 4 20',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7.5 3v4m9-4v4M3 10h18m-13 5 2.5 2.5L16 13',
  copy:'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Zm7-4V3H5a2 2 0 0 0-2 2v11',
  expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  play:'M6 4.6q0-2 2-1l13 8q.8.4 0 1L8 20.5q-2 1-2-1Z',
  send:'m3 10 18-7-7 18-3-8Zm8 3L21 3',
  text:'M5 20h14M3 8V4h18v4m-9-4v16',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 16v-5h-1m1-3h.01',
  memory:'M6 6h12v12H6ZM9 2v4m6-4v4m-6 12v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4',
  doc:'M6 3h8l5 5v13H5V3ZM9 12h6m-6 4h5M14 3v5h5',
  reset:'M3 11a9 9 0 1 1 2 7M3 4v7h6',
  filter:'M3 6h10m4 0h4M3 18h5m4 0h9M13 4h4v4h-4ZM8 16h4v4H8Z'
}
function icon(name, size=18, fill=false) {
  return `<svg aria-hidden="true" class="icon i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
function iconButton(name, action, label, extra='', size=18) {
  return `<button class="icon-btn" data-action="${action}" title="${label}" aria-label="${label}" ${extra}>${icon(name,size)}</button>`
}
function difficulty(level) {
  return `<span class="level l${level}"><i aria-hidden="true"><b></b><b></b><b></b></i>${levels[level]}</span>`
}
function starButton(id) {
  const marked = state.stars.includes(id)
  return iconButton('star','star',marked?'Убрать из закладок':'В закладки',`data-id="${id}" aria-pressed="${marked}"`,19)
}
function dropdown(name, label, values, selected, control = '') {
  const current = values.find(([key])=>key===selected)
  return `<div class="dropdown" data-name="${name}">
    <button class="control ${selected!==''?'selected':''}" aria-expanded="false" data-action="menu" aria-label="${label} · ${current?.[1] || label}">${control || `<span>${selected!=='' && current?current[1]:label}</span>`}${icon('down',15)}</button>
    <div class="options" hidden>${values.map(([key,text])=>`<button data-action="option" data-value="${key}" class="${selected===key?'picked':''}">${text}${selected===key?icon('check',16):''}</button>`).join('')}</div>
  </div>`
}
function closeMenus() {
  for (const menu of $$('.options:not([hidden])')) {
    menu.hidden = true
    menu.previousElementSibling.setAttribute('aria-expanded','false')
  }
}
function toggleMenu(button) {
  const menu = button.nextElementSibling
  const show = menu.hidden
  closeMenus()
  if (!show) return
  menu.hidden = false
  button.setAttribute('aria-expanded','true')
  menu.style.removeProperty('left')
  menu.style.removeProperty('right')
  if (menu.getBoundingClientRect().left<10) {
    menu.style.left = '0'
    menu.style.right = 'auto'
  }
  if (menu.getBoundingClientRect().right>innerWidth-10) {
    menu.style.left = `${innerWidth-12-menu.offsetWidth-button.getBoundingClientRect().left}px`
  }
}
function toast(message) {
  const el = $('#toast')
  clearTimeout(toast.timer)
  el.textContent = message
  el.classList.add('show')
  toast.timer = setTimeout(()=>el.classList.remove('show'),2500)
}
function showDialog(title, html) {
  modal.innerHTML = `<div class="between dialog-top"><h2 id="modal-title">${title}</h2>${iconButton('close','close','Закрыть')}</div>${html}`
  modal.showModal()
}
function empty(title, detail, action='', button='Сбросить фильтры') {
  return `<div class="empty">${icon('search',26)}<h3>${title}</h3><p>${detail}</p>${action?`<button class="light" data-action="${action}">${button}</button>`:''}</div>`
}
function searchBox(input, placeholder) {
  return `<div class="search">${icon('search',19)}<input type="text" id="query" autocomplete="off" aria-label="${placeholder}" placeholder="${placeholder}" value="${escapeText(input)}">
    <kbd ${input?'hidden':''}>/</kbd>${iconButton('close','clear','Очистить поиск',input?'':'hidden',16)}</div>`
}
function paging(page, total, count) {
  const last = Math.ceil(total/count)
  if (last<2) return ''
  return `<nav class="pager" aria-label="Страницы">
    ${iconButton('prev','page','Назад',`data-p="${page-1}" ${page===1?'disabled':''}`,16)}
    ${Array.from({length:last},(_,i)=>i+1).filter(i=>i===1 || i===last || Math.abs(page-i)<=1).map((n,i,arr)=>`${n-arr[i-1]>1?'<span>…</span>':''}<button class="icon-btn" data-action="page" data-p="${n}" ${page===n?'aria-current="page"':''}>${n}</button>`).join('')}
    ${iconButton('next','page','Далее',`data-p="${page+1}" ${page===last?'disabled':''}`,16)}</nav>`
}
