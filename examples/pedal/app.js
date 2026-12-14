'use strict'
const $ = selector => document.querySelector(selector)
const tracks = [
  ['河岸緩行', 24, [6,15,16,10,21,9,17,8,6], '沿堤岸到北橋，原路返回車站。'],
  ['岬角折返', 48, [6,17,63,54,114,54,63,17,6], '去程經漁港，在 24 公里的岬角平台折返。'],
  ['山線環道', 72, [6,60,94,45,235,189,320,85,6], '從海岸轉入山林，54 公里處到達稜線。']
]
let route = 1, speed = 20
const options = name => [...document.querySelectorAll('[data-' + name + ']')]
function position() {
  const [, km, heights] = tracks[route]
  const pos = Number($('#km').value) / km * 8
  const i = Math.min(Math.floor(pos), 7)
  const h = heights[i] + (heights[i + 1] - heights[i]) * (pos - i)
  $('#marker').setAttribute('cx', 8 + 88 * pos)
  $('#marker').setAttribute('cy', 170 - h / 2)
  $('#height').textContent = $('#km').value + ' km　／　海拔 ' + Math.round(h) + ' m'
}
function choose() {
  const [name, km, heights, text] = tracks[route]
  options('route').forEach((el, i) => el.setAttribute('aria-pressed', String(route === i)))
  $('#routeText').textContent = text
  $('#selected').textContent = $('#length').textContent = $('#course').textContent = name + ' · ' + km + ' km'
  $('#profile').setAttribute('d', 'M8 180' + heights.map((h,i) => 'L' + (8 + 88*i) + ' ' + (170 - h/2)).join('') + 'V180Z')
  $('#km').max = km
  $('#km').value = km / 2
  position()
  calculate()
}
function calculate() {
  const minutes = Math.round(tracks[route][1] * 60 / speed)
  const total = minutes + Number($('#rest').value)
  const pad = n => String(n).padStart(2, '0')
  const eta = pad(7 + Math.floor(total / 60)) + ':' + pad(total % 60)
  options('speed').forEach(el => el.setAttribute('aria-pressed', String(Number(el.dataset.speed) === speed)))
  $('#eta').textContent = eta
  $('#duration').textContent = '騎乘 ' + minutes + ' 分鐘，含休息共 ' + total + ' 分鐘'
  $('#brief').textContent = speed + ' km/h　／　預計 ' + eta + ' 返抵　／　共 ' + total + ' 分鐘'
}
options('route').forEach((el, i) => el.onclick = () => { route = i; choose() })
options('speed').forEach(el => el.onclick = () => { speed = Number(el.dataset.speed); calculate() })
$('#rest').onchange = calculate
$('#km').oninput = position
function checklist() {
  $('#packed').textContent = '準備完成 ' + document.querySelectorAll('article :checked').length + ' / 3'
}
$('article').onchange = checklist
choose()
checklist()
