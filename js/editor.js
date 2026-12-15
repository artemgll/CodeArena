let cm = null
const compactEditor = matchMedia('(max-width:860px)')
compactEditor.addEventListener('change', () => {
  if (!cm) return
  cm.setOption('lineWrapping', compactEditor.matches)
  if (!compactEditor.matches && panel==='editor') selectPanel('statement')
  if (compactEditor.matches && main.classList.contains('expanded')) selectPanel('editor')
  cm.refresh()
})
let selectedExample = 0, panel = 'statement', preview = null, pending = null
function destroyEditor() {
  pending = null
  if (cm) cm.toTextArea()
  cm = null
  main.classList.remove('expanded')
}
function exampleBlock(label, content, index, side) {
  return `<div class="sample"><div class="between"><span>${label}</span>${iconButton('copy','copy-example','Скопировать',`data-row="${index}" data-side="${side}"`,15)}</div><pre>${escapeText(content)}</pre></div>`
}
function statement(t) {
  return `<div class="between task-title"><h1>${t.title}</h1>${starButton(t.id)}</div>
    <div class="meta">${difficulty(t.level)}<span class="bullet"></span>${t.topic}</div>
    <div class="limits"><span>${icon('timer',15)} 2 секунды</span><span>${icon('memory',16)} 256 МБ</span></div>
    ${t.description.split('\n').map(s=>`<p>${s}</p>`).join('')}
    <h3>Формат ввода</h3><p>${t.input}</p>
    <h3>Формат вывода</h3><p>${t.output}</p>
    <h3>Примеры</h3>
    ${t.examples.map(([input,output],i)=>`<div class="samples">${exampleBlock('Ввод', input,i,0)}${exampleBlock('Вывод', output,i,1)}</div>`).join('')}
    <button class="light mobile-only" data-action="tab" data-tab="editor">К решению ${icon('arrow')}</button>`
}
function taskAttempts() {
  const records=state.history.map((r,i)=>({...r,i})).filter(r=>r.id===current.id)
  $('#attempts').innerHTML = `<h3>${current.title}</h3>`+(records.length?
    `<p class="hint">Текущий сеанс · Python 3.13</p>`+records.map(r=>`<button class="attempt" data-action="record" data-index="${r.i}">
      <span>${dateText(r.at)}, ${timeText(r.at)}</span><span class="result ${r.result}">${verdicts[r.result]}</span>${icon('next',16)}
    </button>`).join(''):empty('Пока нет отправок','После отправки здесь появится результат проверки.'))
}
function renderEditor() {
  const t=current
  selectedExample=0
  panel='statement'
  preview=null
  main.innerHTML=`
    <div class="between task-bar">
      <div><a class="link" href="#tasks">${icon('back',17)}Все задачи</a><span>/</span>Задача №${pad(t.id)}</div>
      <div class="stepper">
        <a class="icon-btn" href="#task/${t.id===1?tasks.length:t.id-1}" title="Предыдущая задача" aria-label="Предыдущая задача">${icon('prev',17)}</a>
        <a class="icon-btn" href="#task/${t.id%tasks.length+1}" title="Следующая задача" aria-label="Следующая задача">${icon('next',17)}</a>
      </div>
    </div>
    <div class="desk" data-tab="statement">
      <div class="panel reading">
        <div class="tabs">
         ${[['statement','doc','Условие'],['editor','code','Редактор'],['attempts','history','Отправки']].map(([key,pic,label])=>`<button data-action="tab" data-tab="${key}" class="${key==='editor'?'mobile-only':''}" aria-pressed="${key===panel}">${icon(pic,16)}${label}</button>`).join('')}
        </div>
        <div id="statement" class="read" tabindex="0">${statement(t)}</div>
        <div id="attempts" class="read" hidden></div>
      </div>
      <section class="panel coding" aria-label="Редактор кода">
        <div class="between tools">
          <div class="filename">${icon('code',20)}main.py<span>Python 3.13</span></div>
          <div class="tool-group">
            ${dropdown('font','Размер шрифта',[13,14,15,16,18,20].map(n=>[String(n),n+' пкс']),String(state.font),icon('text'))}
            ${iconButton('copy','copy-code','Скопировать код')}
            ${iconButton('reset','reset-code','Вернуть начальный код')}
            ${iconButton('expand','expand','Развернуть редактор')}
          </div>
        </div>
        <div class="editing"><textarea id="source" aria-label="Код на Python"></textarea></div>
        <div class="between statusbar"><span id="save-note"></span><span id="position"></span></div>
        <div class="tests">
          <div class="between test-head">
            <h4>Тесты</h4>
            <span class="hint">Открытые примеры</span>
          </div>
          <div id="test-body" aria-live="polite"></div>
        </div>
        <div class="actions">
          <span class="session-note" title="Отправить — проверить все тесты и сохранить результат в истории">${icon('info',16)}До закрытия вкладки</span>
          <button class="light" data-action="run" title="Проверить примеры (Ctrl / ⌘ + Enter)">${icon('play',16)} Проверить</button>
          <button class="primary" data-action="submit" title="Проверить все тесты и сохранить в истории">${icon('send',17)} Отправить</button>
        </div>
      </section>
    </div>`
  taskAttempts()
  renderExamples()
  const source = $('#source')
  source.value=state.drafts[t.id] ?? t.starter
  cm = CodeMirror.fromTextArea(source,{
    mode:{name:'python',version:3},lineNumbers:true,indentUnit:4,tabSize:4,
    lineWrapping:compactEditor.matches,styleActiveLine:true,autoCloseBrackets:true,matchBrackets:true,
    screenReaderLabel:'Редактор решения на Python',
    extraKeys:{
      Tab: editor=>editor.somethingSelected()?editor.indentSelection('add'):editor.execCommand('insertSoftTab'),
      'Shift-Tab':editor=>editor.indentSelection('subtract'),
      'Cmd-Enter':()=>runSolution(false),'Ctrl-Enter':()=>runSolution(false),
      Esc:()=>$('.tool-group button').focus()
    }
  })
  cm.setCursor(cm.lineCount()-1, cm.getLine(cm.lineCount()-1).length)
  cm.on('cursorActivity',showCursor)
  cm.on('change',()=>{
    state.drafts[t.id]=cm.getValue()
    if(state.drafts[t.id]===t.starter) delete state.drafts[t.id]
    save()
    showSaved()
    if(preview) {
      preview=null
      renderExamples()
    }
  })
  setFont()
  showSaved()
  showCursor()
}
function showSaved(){
  $('#save-note').textContent = !saved?'До перезагрузки':state.drafts[current.id]!==undefined?'Черновик сохранён':'Автосохранение включено'
}
function showCursor(){
  const pos=cm.getCursor()
  $('#position').textContent=`Стр. ${pos.line+1}, ст. ${pos.ch+1}`
}
function setFont() {
  cm.getWrapperElement().style.fontSize=state.font+'px'
  cm.refresh()
}
function selectPanel(name) {
  panel=name
  $('.desk').dataset.tab=name
  $('#attempts').hidden=name!=='attempts'
  $('#statement').hidden=name==='attempts'
  for(const button of $$('.tabs button')) button.setAttribute('aria-pressed',button.dataset.tab===name)
  if(name==='editor') {
    cm.refresh()
    cm.focus()
  }
}
function toggleEditorSize() {
  const full=main.classList.toggle('expanded')
  const btn=$('[data-action=expand]')
  btn.title=full?'Свернуть редактор':'Развернуть редактор'
  btn.setAttribute('aria-label',btn.title)
  btn.innerHTML=icon(full?'shrink':'expand')
  cm.refresh()
  cm.focus()
}

function editorOption(name,value) {
  if(name==='font') {
    state.font=Number(value)
    setFont()
    save()
  }
}

function renderExamples() {
  const test = preview?.examples[selectedExample]
  const [input,expected] = current.examples[selectedExample]
  const status = preview ? verdicts[preview.result] : ''
  $('#test-body').innerHTML=`
    <div class="cases">${current.examples.map((_,i)=>`<button data-action="test" data-index="${i}" aria-pressed="${i===selectedExample}" class="${preview?.examples[i]?.result || ''}">Тест ${i+1}</button>`).join('')}
      ${preview?`<span class="result ${preview.result}">${status}</span>`:''}
    </div>
    <div class="example-data">
      <div>Ввод<pre>${escapeText(input)}</pre></div>
      <div>Ожидается<pre>${escapeText(expected)}</pre></div>
      ${test?`<div>${test.result==='re'?'Ошибка':'Ваш вывод'}<pre class="output ${test.result}">${escapeText(test.output || 'Нет вывода')}</pre></div>`:preview?'<div>Тест не запускался</div>':''}
    </div>`
  $('.test-head .hint').textContent = preview && preview.failed>current.examples.length ?
    'Ошибка на скрытом тесте №'+preview.failed : 'Открытые примеры'
}

async function runSolution(submit) {
  if(pending) return
  const code=cm.getValue()
  const id=current.id
  if (!code.split('\n').some(line=>line.trim() && !line.trim().startsWith('#')) || code.trim()===current.starter.trim()) {
    toast('Сначала напишите решение в редакторе')
    cm.focus()
    return
  }
  if(code.length>65536) return toast('Сократите решение до 65 536 символов')
  const job = new AbortController()
  const timeout = setTimeout(()=>job.abort(),25000)
  pending=job
  preview=null
  for(const b of $$('.actions button')) b.disabled=true
  $('.test-head .hint').textContent = ''
  $('#test-body').innerHTML = `<div class="checking"><i></i>${submit?'Проверяем решение…':'Запускаем примеры…'}</div>`
  try {
    const response=await fetch(`/api/tasks/${id}/check`, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({code, submit}), signal:job.signal
    })
    const result=await response.json()
    if(!response.ok) {
      toast(typeof result.detail==='string'?result.detail:'Не удалось проверить решение')
      return
    }
    if(pending===job && cm.getValue()===code) {
      preview=result
      selectedExample=Math.max(0,result.examples.findIndex(test=>test.result!=='ok'))
    }
    if(submit) {
      state.history.unshift({at:Date.now(),id,code,...result})
      save()
      stats=summary()
      header()
      if(current) taskAttempts()
      else if(route==='tasks') renderCatalog()
      else if(route==='history') renderHistory()
      else renderStats()
      if(preview===result && !modal.open) showRecord(0)
      else toast(getTask(id).title+' · '+verdicts[result.result])
    }
  } catch (error) {
    if(pending===job || submit) {
      toast(error.name==='AbortError'?'Сервер не ответил вовремя. Повторите проверку.':'Проверка недоступна. Проверьте подключение к серверу.')
    }
  } finally {
    clearTimeout(timeout)
    if(pending===job) {
      pending=null
      renderExamples()
      for(const b of $$('.actions button')) b.disabled=false
    }
  }
}

function showRecord(index) {
  const r=state.history[index], t=getTask(r.id)
  const failed=r.failed
  const hidden=failed>t.examples.length
  const wrong=failed && !hidden ? r.examples[failed-1] : null
  const passedExamples=r.examples.filter(test=>test.result==='ok').length
  const exampleCount=t.examples.length
  const examplesOk=passedExamples===exampleCount
  const description = failed ?
    `Пройдено ${r.passed} из ${r.total}. Ошибка на ${hidden?'скрытом тесте':'примере'} №${failed}.` :
    `Пройдены все тесты (${r.total} из ${r.total}).`
  showDialog(`<span class="result ${r.result}">${verdicts[r.result]}</span>`,`
    <div class="record">
      <p class="hint">${dateText(r.at)}, ${timeText(r.at)} · Python 3.13</p>
      <h3>${t.title}</h3>
      <p>${description}</p>
      <div class="outcomes">
        <span class="${examplesOk?'ok':'failed'}">${icon(examplesOk?'done':'close')}Примеры ${passedExamples}/${exampleCount}</span>
        ${examplesOk?`<span class="${r.result}">${icon(failed?'close':'done')}Скрытые ${r.passed-exampleCount}/${r.total-exampleCount}</span>`:'<span class="skipped">Скрытые не запускались</span>'}
      </div>
      ${wrong?`<div class="example-data"><div>Ввод<pre>${escapeText(t.examples[failed-1][0])}</pre></div><div>Ожидается<pre>${escapeText(t.examples[failed-1][1])}</pre></div><div class="${r.result==='re'?'traceback':''}">${r.result==='re'?'Ошибка':'Ваш вывод'}<pre>${escapeText(wrong.output||'Нет вывода')}</pre></div></div>`:''}
      <details><summary>Код отправки</summary><pre>${escapeText(r.code)}</pre><button class="link" data-action="reuse" data-index="${index}">Открыть код в редакторе</button></details>
      <p class="disclaimer">${icon('info',17)}${saved?'История сохраняется до закрытия вкладки.':'Хранилище недоступно. Запись видна до перезагрузки страницы.'}</p>
      <div class="dialog-actions">
        ${current?`<a class="light" href="#history">Все отправки</a><button class="primary" data-action="close">К решению</button>`:`<a class="primary" href="#task/${r.id}">Открыть задачу ${icon('arrow')}</a>`}
      </div>
    </div>`)
}

function confirmChange(message,action,index='') {
  showDialog('Заменить код?',`<p>${message}</p><div class="dialog-actions">
    <button class="light" data-action="close">Отмена</button>
    <button class="primary" data-action="${action}" data-index="${index}">Заменить</button></div>`)
}
function restoreCode(index) {
  const r=state.history[index]
  modal.close()
  if(current?.id===r.id) {
    cm.setValue(r.code)
    if(compactEditor.matches) selectPanel('editor')
    cm.focus()
  } else {
    state.drafts[r.id]=r.code
    save()
    go('task/'+r.id)
  }
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Скопировано')
  } catch {toast('Буфер недоступен. Выделите текст и скопируйте вручную.')}
}
function editorAction(data) {
  switch(data.action) {
    case 'tab':selectPanel(data.tab);break
    case 'test':selectedExample=+data.index;renderExamples();break
    case 'run':runSolution(false);break
    case 'submit':runSolution(true);break
    case 'record':showRecord(+data.index);break
    case 'expand':toggleEditorSize();break
    case 'copy-example':copyText(current.examples[data.row][data.side]);break
    case 'copy-code':copyText(cm.getValue());break
    case 'reset-code':confirmChange('В редактор вернётся исходный шаблон задачи. Текущий черновик будет заменён.','restore');break
    case 'restore':modal.close();cm.setValue(current.starter);cm.focus();break
    case 'reuse':{
      const r=state.history[data.index]
      if(state.drafts[r.id] && state.drafts[r.id]!==r.code) confirmChange('Код из отправки заменит текущий черновик задачи.','accept-code',data.index)
      else restoreCode(data.index)
      break
    }
    case 'accept-code':restoreCode(data.index);break
  }
}
