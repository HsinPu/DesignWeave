'use strict'
const $ = selector => document.querySelector(selector)
const names = ['湖岸', '星野', '銀白'], levels = [0.9, 0.5, 1.25]
const buttons = [...document.querySelectorAll('[data-scene]')]
let scene = 0
function expose() {
  const iso = Number($('#iso').value)
  const time = Number($('#time').value)
  const factor = Math.max(0.14, Math.min(2, levels[scene] * Math.sqrt(iso * time / 3200)))
  $('#picture').style.filter = 'brightness(' + factor + ')'
  $('#state').textContent = 'ISO ' + iso + ' · ' + time + ' s · ' + (factor < .75 ? '偏暗' : factor > 1.4 ? '偏亮' : '適中')
  $('#notice').textContent = ''
}
function choose(index) {
  scene = index
  buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(i === index)))
  $('#title').textContent = names[index]
  $('#hint').textContent = '已選第 ' + (index + 1) + ' 夜 · ' + names[index]
  expose()
}
buttons.forEach((b,i) => b.onclick = () => choose(i))
$('#iso').onchange = $('#time').onchange = expose
$('#snap').onclick = () => {
  const article = document.createElement('article')
  const pic = $('#picture').cloneNode(false)
  pic.removeAttribute('id')
  const p = document.createElement('p')
  p.textContent = names[scene] + ' · ' + $('#state').textContent
  const remove = document.createElement('button')
  remove.className = 'alt'
  remove.textContent = '移除'
  remove.onclick = () => {
    article.remove()
    $('#empty').hidden = !!$('#frames').childElementCount
    $('#frames button, #frames + a').focus()
  }
  article.append(pic, p, remove)
  $('#frames').prepend(article)
  $('#empty').hidden = true
  $('#notice').textContent = '已收錄 ' + $('#frames').childElementCount + ' 張'
}
choose(0)
