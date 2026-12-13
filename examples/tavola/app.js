const $ = selector => document.querySelector(selector)
const menu = [...document.querySelectorAll('article')]
const dishes = menu.map(row => ({name:row.querySelector('h3').firstChild.textContent.trim(), price:Number(row.querySelector('b').textContent)}))
const wishes = new Set()
function selectType(type) {
  for (const button of document.querySelectorAll('[data-type]')) button.setAttribute('aria-pressed', String(button.dataset.type===type))
  for (const row of menu) row.hidden = type !== 'all' && row.dataset.kind !== type
}
for (const button of document.querySelectorAll('[data-type],[data-to]')) {
  button.onclick = () => selectType(button.dataset.type || button.dataset.to)
}
function showList() {
  $('#wish').replaceChildren()
  let sum = 0
  menu.forEach((row, i) => {
    const button = row.querySelector('button')
    const saved = wishes.has(i)
    button.setAttribute('aria-pressed', String(saved))
    button.textContent = saved ? '✓ 已選' : '＋ 想吃'
    button.setAttribute('aria-label', button.textContent + ' ' + dishes[i].name)
    if (!saved) return
    const line = document.createElement('div')
    line.className = 'wish'
    line.textContent = dishes[i].name+'　NT$ '+dishes[i].price
    sum += dishes[i].price
    const remove = document.createElement('button')
    remove.textContent = '移除'
    remove.setAttribute('aria-label','移除 '+dishes[i].name)
    remove.onclick = () => {
      wishes.delete(i)
      showList()
      ;($('#wish button') || $('[data-page=ticket] a[href="#menu"]')).focus()
    }
    line.append(remove)
    $('#wish').append(line)
  })
  $('#sum').textContent = $('#total').textContent = wishes.size ? '選了 '+wishes.size+' 道，每道各一份共 NT$ '+sum.toLocaleString('en-US')+'。' : '想吃清單還是空的。'
}
menu.forEach((row,i) => {
  row.querySelector('button').onclick = () => {
    if (wishes.has(i)) wishes.delete(i)
    else wishes.add(i)
    showList()
  }
})
showList()

const hours = ['12:00','18:00','19:30']
const capacities = [[4,0,2],[0,2,4],[2,4,0]]
const book = $('#book')
const date = $('#date')
const guests = $('#guests')
const seat = $('#seat')
function refresh() {
  const available = capacities[date.selectedIndex]
  const previous = book.elements.hour?.value
  const people = Number(guests.value)
  $('#slots').replaceChildren()
  hours.forEach((hour, i) => {
    const label = document.createElement('label')
    const radio = document.createElement('input')
    radio.type='radio'
    radio.value=hour
    radio.name='hour'
    radio.required=true
    radio.disabled=available[i]<people
    radio.checked=!radio.disabled && previous===hour
    label.append(radio, ' '+hour+(!available[i]?' · 額滿':radio.disabled?' · 僅剩 '+available[i]+' 位':''))
    $('#slots').append(label)
  })
  seat.options[1].disabled=people>2
  if (people>2) seat.selectedIndex=0
  $('#availability').textContent = people>2?'三位以上安排在大桌。':'兩位以內可以選吧台。'
}
date.onchange=guests.onchange=refresh
refresh()
function edit() {
  $('#confirm').hidden=true
  book.hidden=false
}
document.addEventListener('siteview', edit)
$('#edit').onclick = () => { edit(); date.focus() }
book.onsubmit = event => {
  event.preventDefault()
  $('#summary').textContent = [date.value,book.elements.hour.value,guests.value+' 位',seat.value].join('　·　')
  $('#wish-summary').textContent = $('#total').textContent+' 不會代為點餐。'
  book.hidden=true
  $('#confirm').hidden=false
  $('#edit').focus()
}
$('#finish').onclick = () => {
  $('#status').textContent='已完成模擬訂位'
  $('#details').textContent=$('#summary').textContent
  $('#cancel').hidden=false
  $('#change').textContent='修改訂位 ↗'
  location.hash='ticket'
}
$('#cancel').onclick = () => {
  $('#details').textContent=''
  $('#status').textContent='已取消訂位'
  $('#cancel').hidden=true
  $('#change').textContent='重新訂位 ↗'
  $('#change').focus()
}
