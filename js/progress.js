function progressCard() {
  const count = stats.done.size
  let angle = 0, segments = ''
  const legend = ['Лёгкие','Средние','Сложные'].map((label,i) => {
    const group = tasks.filter(t=>t.level===i)
    const n = group.filter(t=>stats.done.has(t.id)).length
    const percent = 100*n/tasks.length
    if (n) segments+=`<circle cx="60" cy="60" r="54" class="l${i}" pathLength="100" stroke="currentColor" stroke-dasharray="${Math.max(.5,percent-.65)} 100" stroke-dashoffset="${-angle}" />`
    angle+=percent
    return `<div><i class="dot l${i}"></i>${label}<span><b>${n}</b> / ${group.length}</span></div>`
  }).join('')
  return `<section class="panel side progress">
    <div class="between"><h3>Общий прогресс</h3>${route==='stats'?
      iconButton('upRight','solved','Открыть решённые задачи'):
      `<a class="corner" href="#stats" aria-label="Открыть статистику">${icon('upRight',19)}</a>`}</div>
    <div class="progress-row">
      <div class="donut" role="img" aria-label="Решено ${count} из ${tasks.length} задач">
        <svg viewBox="0 0 120 120" fill="none" stroke-width="10" aria-hidden="true">
          <circle cx="60" cy="60" r="54" stroke="var(--track)"/>${segments}
        </svg>
        <div><strong>${count}<span> / ${tasks.length}</span></strong><small>решено</small></div>
      </div>
      <div class="legend">${legend}</div>
    </div>
  </section>`
}
function activityCard() {
  const cols = 16
  const lastDay = (new Date().getDay()+6)%7
  let grid='',months='',total=0, active=0
  for(let w=0; w<cols; w++) {
    const monday = offsetDay((w+1-cols)*7-lastDay)
    if((monday.getDate()<=7 || w===0 && offsetDay(14,monday).getMonth()===monday.getMonth()) && w<cols-1)
      months+=`<span style="grid-column:${w+1} / span 2">${['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'][monday.getMonth()]}</span>`
    for(let i=0;i<7;i++) {
      if(w===cols-1 && i>lastDay) break
      const day = offsetDay(i,monday)
      const key = dayKey(day)
      const n = stats.days[key]||0
      total += n
      if(n) active++
      const title = `${dateText(day,{day:'numeric',month:'long'})} · ${n} ${plural(n,'отправка','отправки','отправок')}`
      grid+=n ? `<button class="cell c${Math.min(n,4)}" data-action="day" data-date="${key}" aria-label="${title}" title="${title}"></button>` : `<i class="cell" title="${title}"></i>`
    }
  }
  return `<section class="panel side activity">
    <div class="between"><h3>Активность</h3><a class="corner" href="#history" aria-label="Открыть историю отправок">${icon('upRight',19)}</a></div>
    <div class="heat-title">${total ? `${total} ${plural(total,'отправка','отправки','отправок')} за ${active} ${plural(active,'день','дня','дней')}` : 'Здесь появятся ваши отправки'}</div>
    <div class="heat">
      <div class="months">${months}</div>
      <div class="weekdays"><span>Пн</span><span>Ср</span><span>Пт</span><span>Вс</span></div>
      <div class="cells">${grid}</div>
    </div>
    <div class="scale">Меньше ${[0,1,2,3,4].map(n=>`<i class="cell c${n}"></i>`).join('')} Больше</div>
  </section>`
}
let period = 7
function renderStats() {
  const records = state.history
  const accepted = records.filter(r=>r.result==='ok').length
  const metrics = [
    ['Всего отправок', records.length], ['Принято',accepted],
    ['Успешность',records.length?(100*accepted/records.length).toLocaleString('ru-RU',{maximumFractionDigits:1})+'%':'—'],
    ['Серия дней',stats.streak]
  ]
  main.innerHTML = `<div class="between page-title"><h1>Статистика</h1><span class="hint">${historyLabel()}</span></div>
    <div class="columns"><div class="stack">
      <section class="panel metrics">${metrics.map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</section>
      <section class="panel chart">
        <div class="between"><h3>Динамика отправок</h3>
          <div class="switch">${[7,30].map(n=>`<button data-action="period" data-days="${n}" aria-pressed="${period===n}">${n} дней</button>`).join('')}</div></div>
        <div class="plot"></div>
        <div class="series"><span><i class="dot"></i>Принято</span><span><i class="dot"></i>С ошибкой</span></div>
      </section>
      <section class="panel topics"><h3>Решено по темам</h3>
      ${[...new Set(tasks.map(t=>t.topic))].sort().map(topic=>{
        const group = tasks.filter(t=>t.topic===topic)
        const n = group.filter(t=>stats.done.has(t.id)).length
        return `<button data-action="topic" data-topic="${topic}">${topic}<span><i style="width:${n/group.length*100}%"></i></span><b>${n} / ${group.length}</b>${icon('next',15)}</button>`
      }).join('')}</section>
    </div><aside>${progressCard()}${activityCard()}</aside></div>`
  const plot = $('.plot')
  function resizePlot() {
    plot.innerHTML = barChart(Math.max(285,plot.clientWidth))
  }
  resizePlot()
  chartObserver?.disconnect()
  chartObserver = new ResizeObserver(resizePlot)
  chartObserver.observe(plot)
}
let chartObserver
function barChart(viewWidth) {
  const data = Array.from({length:period},(_,i) => {
    const date = offsetDay(i-period+1)
    const key = dayKey(date)
    return {date,key,n:stats.days[key]||0,ok:state.history.filter(r=>r.result==='ok' && dayKey(new Date(r.at))===key).length}
  })
  const max = Math.max(4,...data.map(x=>x.n))
  const step = Math.ceil(max/4), unit=46/step, width=(viewWidth-56)/period, bar=Math.min(42,width*.63)
  const lines = [0,1,2,3,4].map(i=>`<text x="19" y="${213-i*46}" text-anchor="end">${step*i}</text><path stroke="var(--chart-grid)" d="M28 ${208-i*46}h${viewWidth-56}"/>`).join('')
  const bars = data.map(({date,key,n,ok},i)=>{
    const x = 28 + width*(i+.5)
    const label = `${dateText(date)} · принято ${ok} из ${n}`
    return `<g ${n?`data-action="day" data-date="${key}" role="button" tabindex="0"`:''} aria-label="${label}"><title>${label}</title>
      <rect x="${x-width/2}" y="20" width="${width}" height="190" fill="transparent"/>
      <rect x="${x-bar/2}" y="${208-n*unit}" width="${bar}" height="${n*unit}" rx="4" fill="var(--bar-error)"/>
      <rect x="${x-bar/2}" y="${208-ok*unit}" width="${bar}" height="${ok*unit}" rx="4" fill="var(--bar)"/>
      ${period===7 || i%6===0 || i===period-1 ?`<text x="${x}" y="235" text-anchor="middle">${viewWidth<460?pad(date.getDate()):period===7?dateText(date):pad(date.getDate())+'.'+pad(date.getMonth()+1)}</text>`:''}
    </g>`
  }).join('')
  return `<svg viewBox="0 0 ${viewWidth} 250" aria-label="Отправки за ${period} дней">${lines+bars}</svg>`
}
const initialHistory = () => ({q:'', result:'', date:'', page:1})
let historyFilters = initialHistory()
function renderHistory() {
  if(!state.history.length) {
    main.innerHTML = historyUnavailable
      ? '<div class="page-title"><h1>Отправки</h1></div><div class="panel empty"><h3>История недоступна</h3><p>Проверьте соединение с сервером и обновите страницу.</p></div>'
      : '<div class="page-title"><h1>Отправки</h1></div><div class="panel empty"><h3>Отправок пока нет</h3><p>Откройте задачу и отправьте решение на проверку.</p><a href="#tasks" class="light" style="margin-top:18px">К задачам</a></div>'
    return
  }
  const f = historyFilters
  main.innerHTML = `<div class="between page-title"><h1>Отправки</h1><span class="hint">${historyLabel()}</span></div>
    <div class="toolbar journal">
      ${searchBox(f.q,'Название или номер задачи')}
      ${dropdown('result','Вердикт',[['','Все вердикты'], ...Object.entries(verdicts)],f.result)}
      <label class="control"><input type="date" id="date" aria-label="Дата отправки" value="${f.date}" max="${dayKey(new Date())}"></label>
      <button data-action="reset-history" class="link">Сбросить</button>
    </div><div id="results"></div>`
  historyRows()
}
function historyRows() {
  const f = historyFilters, size=12
  const query = f.q.trim().toLowerCase().replace(/^#|^№/,'')
  const list = state.history.map((r,i)=>({...r,i})).filter(r=>
    (!f.result || f.result===r.result) && (!f.date || dayKey(new Date(r.at))===f.date) &&
    (getTask(r.id).title.toLowerCase().includes(query) || String(r.id)===query || pad(r.id)===query))
  const rows = list.slice((f.page-1)*size,f.page*size).map(r=>`
    <button class="history-row" data-action="record" data-index="${r.i}">
      <span class="date">${dateText(r.at)}, ${timeText(r.at)}</span>
      <span class="strong">${getTask(r.id).title}</span><span>Python 3</span>
      <span class="result ${r.result}">${verdicts[r.result]}</span>${icon('next',16)}
    </button>`)
  $('#results').innerHTML = list.length?`<div class="panel table">
    <div class="history-row thead"><span>Отправлено</span><span>Задача</span><span>Язык</span><span>Вердикт</span></div>
    ${rows.join('')}</div>${paging(f.page,list.length,size)}`:
    `<div class="panel">${empty('Отправок не найдено', 'Измените условия поиска или выберите другую дату.', 'reset-history')}</div>`
}
