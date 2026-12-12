const find = selector => document.querySelector(selector)
const draft = find('#draft')
const reply = find('#reply')
const statusLine = find('#status')
const source = find('#source')
const stopButton = find('#stop')
const notes = find('#notes')
const chunks = ['這週有兩件事。', '\n週四　小原試走河岸路線。', '\n週五　安和清點耳機和電池。']
let clock
let turn = 0

if (matchMedia('(max-width:750px)').matches) notes.open = false

function finish(message, completed) {
  const restore = document.activeElement === stopButton
  clearTimeout(clock)
  clock = undefined
  statusLine.textContent = message
  source.hidden = !completed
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
  source.open = false
  stopButton.hidden = false
  stopButton.focus({ preventScroll: true })
  statusLine.textContent = isRetry ? '重新生成中…' : '正在整理…'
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
