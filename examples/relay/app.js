const $ = s => document.querySelector(s)
const names = ['若庭','明哲','小瑜','阿澤']
const stages = ['待辦','進行中','完成']
const tasks = [
  {id:21,title:'整理使用者訪談重點',note:'依照第一次登入和回訪分成兩組。',owner:'若庭',stage:'待辦'},
  {id:20,title:'調整手機導覽列',note:'測試單手操作時的按鈕位置。',owner:'明哲',stage:'進行中'},
  {id:19,title:'完成註冊信插圖',note:'輸出兩種解析度的版本。',owner:'小瑜',stage:'完成'},
  {id:18,title:'檢查空白頁面的引導文案',note:'規劃建立第一個專案的引導。',owner:'若庭',stage:'待辦'},
  {id:17,title:'串接新字體與圖示',note:'整理圖示名稱並更新樣式表。',owner:'明哲',stage:'進行中'},
  {id:16,title:'確認改版範圍',note:'本次更新包含新手流程與手機選單。',owner:'若庭',stage:'完成'}
]
for (const select of document.querySelectorAll('#filter, #owner, #assignee')) {
  for (const name of names) select.add(new Option(name,name))
}
const filter = $('#filter'), items = $('#items')
let current = tasks[0], mode = 'board'
function openTask(task) {
  current = task
  $('#number').textContent = 'REL-'+task.id
  $('#subject').textContent = task.title
  $('#description').textContent = task.note || '未填寫任務簡述。'
  $('#assignee').value = task.owner
  $('#stage').value = task.stage
}
function taskLink(task) {
  const a = document.createElement('a')
  a.href = '#task'
  a.onclick = () => openTask(task)
  return a
}
function card(task) {
  const a = taskLink(task)
  a.className = 'card'
  a.innerHTML = '<small></small><strong></strong><span></span><i></i>'
  const values = ['REL-'+task.id,task.title,task.owner,task.stage]
  values.forEach((v,i)=>a.children[i].textContent=v)
  return a
}
function columns(root,visible,brief=false) {
  root.replaceChildren()
  for (const stage of stages) {
    const lane = document.createElement('section')
    const group = visible.filter(t=>t.stage===stage)
    const title = document.createElement('h3')
    title.textContent = stage+'　'+group.length
    lane.append(title,...(brief ? group.slice(0,1) : group).map(card))
    if (!group.length) lane.append('還沒有任務')
    root.append(lane)
  }
}
function render() {
  const visible = tasks.filter(t=>!filter.value || t.owner===filter.value)
  for (const b of document.querySelectorAll('[data-layout]')) b.setAttribute('aria-pressed',String(mode===b.dataset.layout))
  $('#summary').textContent = visible.length+' 張任務　·　'+visible.filter(t=>t.stage==='完成').length+' 張完成'
  items.className = mode==='board' ? 'lanes' : 'list'
  $('#none').hidden = !!visible.length
  items.hidden = !visible.length
  if (mode==='board') columns(items,visible)
  else items.replaceChildren(...visible.map(card))
  columns($('#preview'),tasks,true)
}
function record(task,action) {
  const item = document.createElement('li')
  const a = taskLink(task)
  a.textContent = 'REL-'+task.id+'　'+task.title+'　／　'+action+'　·　'+task.owner+'　·　'+task.stage+'　↗'
  item.append(a)
  $('#log').prepend(item)
}
for (const button of document.querySelectorAll('[data-layout],[data-mode]')) button.onclick = () => {
  mode = button.dataset.layout || button.dataset.mode
  render()
}
filter.onchange = render
$('#reset').onclick = () => { filter.value=''; render(); filter.focus() }
$('#title').oninput = e=>e.target.setCustomValidity(e.target.value.trim()?'':'請填寫任務名稱')
$('#add').onsubmit = e => {
  e.preventDefault()
  const task = {id:tasks[0].id+1,title:$('#title').value.trim(),note:$('#note').value.trim(),owner:$('#owner').value,stage:'待辦'}
  tasks.unshift(task)
  record(task,'建立')
  openTask(task)
  e.target.reset()
  filter.value = ''
  render()
  location.hash = 'task'
}
$('#change').onsubmit = e => {
  e.preventDefault()
  if (current.stage!==$('#stage').value || current.owner!==$('#assignee').value) {
    current.stage = $('#stage').value
    current.owner = $('#assignee').value
    record(current,'更新')
  }
  if (filter.value && filter.value!==current.owner) filter.value=''
  render()
  location.hash='board'
}
function quote() {
  const n = Number($('#seats').value)
  const annual = $('#annual').checked
  $('#fits').textContent = n<=3 ? '符合目前人數' : '已超過免費席位'
  $('#quote').textContent = (annual?'每年':'每月')+' NT$ '+(n*(annual?2400:250)).toLocaleString('en-US')
}
$('#seats').onchange = $('#annual').onchange = quote
quote()
record(tasks[2],'更新')
openTask(current)
render()
