'use strict'
const $ = selector => document.querySelector(selector)
const notes = [
  ['橘皮與晨露', '第一眼，是指尖掐破果皮時飛起的細霧，微苦而明亮。'],
  ['玉蘭與玫瑰', '玉蘭在掌心慢慢打開，玫瑰藏在白色的花瓣之間。'],
  ['安息香與雪松', '晚一點，淡甜的樹脂氣味貼在衣領，只留下一絲木質的暖意。']
]
const sizes = [980, 2280, 3380]
const ribbons = ['#791938', '#c48036', '#405d4e']
const layers = [...document.querySelectorAll('[data-note]')]
const bands = [...document.querySelectorAll('[data-band]')]
let ribbon = 0
function layer(index) {
  layers.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
  $('#noteTitle').textContent = notes[index][0]
  $('#noteDetail').textContent = notes[index][1]
}
function packet() {
  document.documentElement.style.setProperty('--ribbon', ribbons[ribbon])
  bands.forEach((b, i) => b.setAttribute('aria-pressed', String(i === ribbon)))
  const size = $('#volume')
  $('#bottle').textContent = size.value
  $('#price').textContent = 'NT$ ' + sizes[size.selectedIndex].toLocaleString('en-US') + ' · 含禮盒'
  $('#words').textContent = $('#message').value.trim() || '一封來自花季的信。'
  $('#summary').textContent = '花信 · ' + size.value + ' · ' + bands[ribbon].textContent + '緞帶'
}
layers.forEach((b, i) => b.onclick = () => layer(i))
bands.forEach((b, i) => {
  b.style.setProperty('--band', ribbons[i])
  b.onclick = () => { ribbon = i; packet() }
})
$('#message').oninput = $('#volume').onchange = packet
layer(0)
packet()
