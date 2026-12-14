'use strict'
const $ = selector => document.querySelector(selector)
const teas = [['梨山烏龍', 93, 55, 45, 60], ['文山包種', 88, 45, 35, 50], ['日月潭紅玉', 90, 40, 35, 45]]
let chosen = 0, remaining, deadline, interval
function stop() {
  clearInterval(interval)
  interval = null
}
function tick() {
  if (interval) remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
  $('#time').textContent = '00:' + String(remaining).padStart(2, '0')
  if (remaining === 60) $('#time').textContent = '01:00'
  if (!remaining) stop()
  $('#play').textContent = interval ? '暫停' : remaining ? '開始' : '再沖'
  $('#status').textContent = !remaining ? '可以出湯了' : interval ? '浸泡中' : '準備就緒'
}
function setup() {
  stop()
  const tea = teas[chosen]
  const round = $('#infusion').selectedIndex
  remaining = tea[2 + round]
  $('#name').textContent = tea[0]
  $('#guide').textContent = tea[1] + ' °C，浸泡 ' + remaining + ' 秒'
  $('#current').textContent = tea[0] + ' · ' + $('#infusion').selectedOptions[0].text
  tick()
}
for (const link of document.querySelectorAll('[data-tea]')) {
  link.onclick = () => {
    chosen = Number(link.dataset.tea)
    $('#infusion').selectedIndex = 0
    $('#note').value = ''
    setup()
  }
}
$('#play').onclick = () => {
  if (interval) {
    stop()
    tick()
    $('#status').textContent = '已暫停'
  } else {
    if (!remaining) setup()
    deadline = Date.now() + remaining * 1000
    interval = setInterval(tick, 200)
    tick()
  }
}
$('#reset').onclick = $('#infusion').onchange = setup
$('form').onsubmit = e => {
  e.preventDefault()
  const value = $('#note').value.trim()
  if (!value) return $('#note').focus()
  const line = document.createElement('li')
  line.textContent = $('#current').textContent + '\n' + value
  $('#entries').prepend(line)
  $('#empty').hidden = true
  $('#note').value = ''
}
setup()
