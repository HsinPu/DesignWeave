const find = selector => document.querySelector(selector)
const draft = find('#draft')
const reply = find('#reply')
const statusLine = find('#status')
const source = find('#source')
const stopButton = find('#stop')
const notes = find('#notes')
const overview = ['這週有兩件事。', '\n週四　小原試走河岸路線。', '\n週五　安和清點耳機和電池。']
let clock
let turn = 0

if (matchMedia('(max-width:750px)').matches) notes.open = false

function finish(message, completed) {
  const restore = document.activeElement === stopButton
  clearTimeout(clock)
  clock = undefined
  statusLine.textContent = message
  source.hidden = !completed
  find('#save').hidden = find('#task-link').hidden = !completed
  find('#save').disabled = false
  find('#save').textContent = '存到整理紀錄'
  stopButton.hidden = true
  find('#send').hidden = false
  find('#retry').hidden = false
  if (restore && completed) find('#retry').focus({ preventScroll: true })
}

function stream(isRetry) {
  if (clock !== undefined) return
  const run = ++turn
  find('article').hidden = false
  find('#intro').hidden = true
  find('#send').hidden = true
  find('#retry').hidden = true
  source.hidden = true
  find('#save').hidden = find('#task-link').hidden = true
  source.open = false
  stopButton.hidden = false
  stopButton.focus({ preventScroll: true })
  statusLine.textContent = isRetry ? '重新生成中…' : '正在整理…'
  const question = find('#question').textContent
  const chunks = question === '河岸試走由誰負責？'
    ? ['小原負責試走。', '\n週四傍晚，先沿河岸走一圈。', '\n記下聲音，再選三個停留點。']
    : question === '週五要整理什麼？'
      ? ['安和負責整理器材。', '\n清點耳機、電池和錄音筆。', '\n分裝六副耳機，備用電池放進藍袋。']
      : overview
  reply.textContent = chunks[0]
  let position = 1
  function append() {
    if (run !== turn) return
    reply.textContent += chunks[position++]
    if (position === chunks.length) finish('已完成', true)
    else clock = setTimeout(append, 500)
  }
  clock = setTimeout(append, isRetry ? 950 : 2200)
}

draft.oninput = () => draft.setCustomValidity('')
find('form').onsubmit = event => {
  event.preventDefault()
  if (clock !== undefined) return
  if (!draft.value.trim()) {
    draft.setCustomValidity('請輸入問題')
    draft.reportValidity()
    return
  }
  find('#question').hidden = false
  find('#question').textContent = draft.value.trim()
  draft.value = ''
  stream(false)
}
stopButton.onclick = () => {
  ++turn
  finish('已停止，保留目前的內容。', false)
  draft.focus()
}
find('#retry').onclick = () => stream(true)

const docs=find('#documents')
const search=find('#search')
function filter() {
  let n=0
  for (const row of docs.children) {
    row.hidden=!row.textContent.includes(search.value.trim())
    if (!row.hidden) n++
  }
  find('#hits').textContent=n?'找到 '+n+' 則':'沒有相符的筆記。'
}
search.oninput=filter
filter()
for (const link of document.querySelectorAll('[data-ask]')) {
  link.onclick=()=>{
    draft.value=link.dataset.ask
    if (link.tagName === 'BUTTON') draft.focus()
    draft.setCustomValidity('')
  }
}
const note=find('#note')
note.oninput=()=>note.setCustomValidity('')
find('#new-note').onsubmit=e=>{
  e.preventDefault()
  if (!note.value.trim()) {
    note.setCustomValidity('請填寫便條。')
    note.reportValidity()
    return
  }
  const row=document.createElement('details')
  const heading=document.createElement('summary')
  heading.textContent='私人便條 · '+note.value.trim().slice(0,22)
  const text=document.createElement('p')
  text.textContent=note.value.trim()
  const remove=document.createElement('button')
  remove.textContent='移除便條'
  remove.onclick=()=>{row.remove();filter();note.focus()}
  row.append(heading,text,remove)
  row.open=true
  docs.append(row)
  search.value=note.value=''
  filter()
}
function progress() {
  const n=document.querySelectorAll('.task input:checked').length
  find('#progress').value=n
  find('#completed').textContent='已完成 '+n+' / 2 件'
}
for (const item of document.querySelectorAll('.task input')) item.onchange=progress
progress()

const records=find('#history')
function count() {
  find('#count').textContent=records.childElementCount?'已保存 '+records.childElementCount+' 份整理。':'還沒有紀錄。待整理助手完成回覆後，可以把整段內容存到這裡。'
}
find('#save').onclick=()=>{
  if (clock!==undefined || source.hidden) return
  const row=document.createElement('div')
  row.className='memo'
  const content=document.createElement('div')
  const question=document.createElement('b')
  question.textContent=find('#question').textContent
  const text=document.createElement('p')
  text.textContent=reply.textContent
  const link=document.createElement('a')
  link.href='#library'
  link.textContent='來源筆記　↗'
  content.append(question,text,link)
  const remove=document.createElement('button')
  remove.textContent='移除'
  remove.onclick=()=>{
    row.remove()
    count()
    if (find('#save').savedRow===row) {
      find('#save').textContent='存到整理紀錄'
      find('#save').disabled=false
    }
    ;(find('.memo button') || find('[data-page=saved] a.shortcut')).focus()
  }
  row.append(content,remove)
  records.prepend(row)
  count()
  find('#save').savedRow=row
  find('#save').textContent='已保存'
  find('#save').disabled=true
  location.hash='saved'
}
count()
