'use strict'
const $ = selector => document.querySelector(selector)
const materials = [
  ['01　分區網布', '鞋頭留出伸展空間，側面以不同密度的網孔包覆。'],
  ['02　後跟提環', '亮色提環和後跟支架連在一起，換鞋時有個好握的地方。'],
  ['03　弧形中底', '前掌向上收起，刻紋沿外側延伸到後跟。']
]
const targets = [...document.querySelectorAll('[data-part]')]
function selectPart(index) {
  targets.forEach((b,i) => b.setAttribute('aria-pressed', String(i === index)))
  $('#part').textContent = materials[index][0]
  $('#description').textContent = materials[index][1]
}
targets.forEach((b, i) => b.onclick = () => selectPart(i))
$('form').oninput = () => {
  $('#size').textContent = '請重新計算'
  $('#save').disabled = true
}
$('form').onsubmit = e => {
  e.preventDefault()
  const mm = Math.round($('#length').valueAsNumber * 10)
  const cm = Math.ceil((mm + 10) / 5) / 2
  $('#size').textContent = cm.toFixed(1) + ' cm · ' + $('#width').value
  $('#save').disabled = false
}
const sizes = new Set()
$('#save').onclick = () => {
  sizes.add($('#size').textContent)
  refresh()
  location.hash = 'tryon'
}
function refresh() {
  $('#blank').hidden = !!sizes.size
  $('#list').replaceChildren()
  for (const name of sizes) {
    const row = document.createElement('div')
    row.className = 'row'
    const remove = document.createElement('button')
    remove.className = 'alt'
    remove.textContent = '移除'
    remove.setAttribute('aria-label', '移除 ' + name)
    remove.onclick = () => {
      sizes.delete(name)
      refresh()
      $('#list button, [data-page="tryon"] a').focus()
    }
    row.append('FLOAT R1　／　' + name, remove)
    $('#list').append(row)
  }
}
selectPart(0)
