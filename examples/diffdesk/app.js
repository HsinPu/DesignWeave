'use strict'
const $ = selector => document.querySelector(selector)
const edits = [
  ['標題', '一條河的兩種時間', '潮水與鐘聲之間'],
  ['開場', '清晨，市場裡已經有很多人了。', '五點半，第一台載滿冰塊的貨車開進市場。'],
  ['人物', '阿春在這裡賣了很久的魚。', '從母親手裡接過攤位後，阿春又在這裡站了二十年。'],
  ['轉折', '另外一邊的渡船也開始工作。', '河對岸，第一班渡船鳴笛，把魚販的喊聲截成兩半。'],
  ['結尾', '過了中午，這裡就安靜下來了。', '正午的鐘敲完，碼頭只剩潮聲。']
]
const decisions = edits.map(() => 0), comments = edits.map(() => []), historyLog = []
const action = ['待處理','保留','接受']
let focus = 0
const create = (tag, text) => {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}
function render() {
  const pending = decisions.filter(n => !n).length
  $('#remaining').textContent = pending + ' 待處理'
  $('#diff').replaceChildren()
  $('#sections').replaceChildren()
  $('#article').replaceChildren()
  edits.forEach(([label, old, next],i) => {
    const status = decisions[i]
    $('#article').append(create(i ? 'p' : 'h2',status === 2 ? next : old))
    if ($('#pending').checked && status) return
    const jump = create('button','0' + (i+1) + '　' + label)
    jump.append(create('span',action[status]))
    jump.setAttribute('aria-pressed',String(focus === i))
    jump.onclick = () => {
      focus = i
      render()
      $('#change-' + i).focus()
    }
    $('#sections').append(jump)
    const box = document.createElement('div')
    box.id = 'change-' + i
    box.className = 'diff' + (focus === i ? ' focus' : '')
    box.tabIndex = -1
    const pair = document.createElement('div')
    pair.className = 'passage'
    const controls = document.createElement('div')
    controls.className = 'row'
    controls.append(create('small',label + ' · ' + action[status]))
    for (const n of [1,2]) {
      const p = create('p',n === 1 ? old : next)
      p.prepend(create('span',n === 1 ? '−' : '+'))
      pair.append(p)
      const button = create('button',action[n])
      button.id = (n === 1 ? 'keep-' : 'accept-') + i
      button.setAttribute('aria-pressed', String(status === n))
      button.onclick = () => {
        if (status === n) return
        historyLog.push([i,status,n])
        decisions[i] = n
        focus = $('#pending').checked ? decisions.indexOf(0) : i
        render()
        const target = $('#'+button.id) || $('.diff') || $('#read')
        target.focus({preventScroll:target.id === button.id})
      }
      controls.append(button)
    }
    const thread = create('a','註記 (' + comments[i].length + ')')
    thread.href = '#thread'
    thread.onclick = () => { $('#paragraph').selectedIndex = i; notes() }
    controls.append(thread)
    box.append(pair,controls)
    $('#diff').append(box)
  })
  if (!$('#diff').childElementCount) $('#diff').append(create('p','所有段落均已處理。'))
  $('#status').textContent = pending ? pending + ' 段待處理，暫時沿用原稿。' : '全部完成。'
  $('#undo').disabled = !historyLog.length
  $('#initial').hidden = !!historyLog.length
  $('#records').replaceChildren()
  historyLog.forEach(([i,old,next],index) => {
    $('#records').prepend(create('p','#' + (index+1) + '　' + edits[i][0] + '　' + action[old] + ' → ' + action[next]))
  })
}
const drafts = edits.map(() => '')
function notes() {
  const i = $('#paragraph').selectedIndex
  $('#quote').textContent = edits[i][2]
  $('#comments').replaceChildren(...comments[i].map(t => create('p',t)))
  $('#empty').hidden = comments[i].length > 0
  $('#comment').value = drafts[i]
}
edits.forEach(([title]) => $('#paragraph').append(create('option',title)))
$('#comment').oninput = () => { drafts[$('#paragraph').selectedIndex] = $('#comment').value }
$('#paragraph').onchange = notes
$('form').onsubmit = event => {
  event.preventDefault()
  const i = $('#paragraph').selectedIndex
  if (!drafts[i].trim()) return $('#comment').focus()
  comments[i].push(drafts[i].trim())
  drafts[i] = ''
  notes()
  render()
}
$('#pending').onchange = () => {
  if ($('#pending').checked && decisions[focus]) focus = decisions.indexOf(0)
  render()
}
$('#undo').onclick = () => {
  const [i,old] = historyLog.pop()
  decisions[i] = old
  focus = i
  render()
}
render()
notes()
