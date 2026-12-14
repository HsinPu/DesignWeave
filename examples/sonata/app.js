'use strict'
const $ = selector => document.querySelector(selector)
const sold = [[1, 2, 6, 9, 11, 14, 23], [0, 2, 3, 10, 12, 16, 20]]
const seats = new Set()
const name = i => 'ABCD'[Math.floor(i / 6)] + (i % 6 + 1)
const buttons = Array.from({length:24}, (_, i) => {
  const b = document.createElement('button')
  b.id = 'seat-' + name(i)
  b.onclick = () => {
    if (seats.has(i)) seats.delete(i)
    else if (seats.size < 2) seats.add(i)
    else {
      $('#selected').textContent = '最多兩席，請先取消一席。' + summary()
      return
    }
    paint()
  }
  $('#plan').append(b)
  return b
})
function summary() {
  const ids = [...seats].sort((a,b) => a - b)
  const sum = ids.reduce((n, i) => n + (i < 12 ? 1200 : 800), 0)
  return ids.length ? ids.map(name).join('、') + ' · NT$ ' + sum.toLocaleString('en-US') : '尚未選座'
}
function paint() {
  buttons.forEach((b, i) => {
    b.disabled = sold[$('#event').selectedIndex].includes(i)
    b.textContent = b.disabled ? '×' : name(i)
    b.setAttribute('aria-label', name(i) + (b.disabled ? ' 已售' : ''))
    b.setAttribute('aria-pressed', String(seats.has(i)))
  })
  $('#selected').textContent = summary()
  $('#hold').disabled = !seats.size
}
$('#event').onchange = () => {
  seats.clear()
  paint()
}
$('#hold').onclick = () => {
  $('#ticket').textContent = $('#event').value + '\n' + summary()
  $('#clear').hidden = false
  location.hash = 'pass'
}
$('#clear').onclick = () => {
  seats.clear()
  paint()
  $('#ticket').textContent = '已取消預選。'
  $('#clear').hidden = true
  $('article a').focus()
}
paint()
