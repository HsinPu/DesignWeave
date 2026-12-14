'use strict'
const $ = selector => document.querySelector(selector)
const group = selector => [...document.querySelectorAll(selector)]
const forms = group('[data-form]'), colors = group('[data-glaze]')
const slots = [['09.05', 2], ['09.12', 1], ['09.19', 3]]
let shape = 0, glaze = 0, selected = 0, qty = 1
function draw() {
  forms.forEach((button, i) => button.setAttribute('aria-pressed', String(i === shape)))
  colors.forEach((button, i) => button.setAttribute('aria-pressed', String(i === glaze)))
  $('#vessel').toggleAttribute('hidden', shape !== 0)
  $('#jar').toggleAttribute('hidden', shape !== 1)
  $('.stage').style.color = colors[glaze].dataset.glaze
  $('#plan').textContent = $('#piece').textContent = colors[glaze].textContent + ' · ' + forms[shape].textContent
}
colors.forEach((button, i) => {
  button.style.setProperty('--color', button.dataset.glaze)
  button.onclick = () => { glaze = i; draw() }
})
forms.forEach((button, i) => button.onclick = () => { shape = i; draw() })
const buttons = slots.map(([date, spots], index) => {
  const b = document.createElement('button')
  b.textContent = date + '　可選 ' + spots + ' 位'
  b.onclick = () => { selected = index; update() }
  $('#dates').append(b)
  return b
})
function update() {
  qty = Number($('#people').value)
  if (slots[selected][1] < qty) selected = slots.findIndex(row => row[1] >= qty)
  buttons.forEach((b, i) => {
    b.disabled = slots[i][1] < qty
    b.setAttribute('aria-pressed', String(i === selected))
  })
  $('#preview').textContent = slots[selected][0] + ' · ' + qty + ' 位 · NT$ ' + (1200 * qty).toLocaleString('en-US')
}
$('#book').onclick = () => {
  $('#receipt').textContent = $('#plan').textContent + '\n' + $('#preview').textContent + '\n14:00 – 16:00　／　手作長桌'
  $('#drop').hidden = false
  $('#receipt + a').textContent = '更換時段 →'
  location.hash = 'ticket'
}
$('#drop').onclick = () => {
  $('#receipt').textContent = '已取消這次的陶票。'
  $('#drop').hidden = true
  $('#receipt + a').textContent = '選擇時段 →'
  $('#receipt + a').focus()
}
$('#people').onchange = update
update()
draw()
