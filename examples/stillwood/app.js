'use strict'
const $ = selector => document.querySelector(selector)
const woods = [['原色橡木', 8400, '明亮的細紋，搭配白牆和淺色桌板。'], ['胡桃木', 11200, '深褐木紋在夕陽裡浮出暖紅色。'], ['炭黑橡木', 9200, '保留導管紋理的霧面黑，勾勒輪廓。']]
const units = [0, 0, 0]
const money = n => 'NT$ ' + n.toLocaleString('en-US')
const tones = [...document.querySelectorAll('[data-tone]')]
let tone = 0
function select() {
  const [name, price, story] = woods[tone]
  tones.forEach((button, i) => button.setAttribute('aria-pressed', String(tone === i)))
  $('#pic').className = 'plate ' + 'bcd'[tone]
  $('#pic').setAttribute('aria-label', name + '椅')
  $('#finish').textContent = name
  $('#detail').textContent = story + '　' + money(price) + ' / 張'
  $('#sum').textContent = money(price * Number($('#qty').value))
  $('#notice').textContent = ''
}
function basket() {
  $('#basket').replaceChildren()
  let total = 0, qty = 0
  units.forEach((n, i) => {
    if (!n) return
    const line = document.createElement('article')
    const pic = document.createElement('figure')
    pic.className = 'plate ' + 'bcd'[i]
    const label = document.createElement('span')
    const amount = n * woods[i][1]
    label.textContent = woods[i][0] + ' × ' + n + '　' + money(amount)
    const remove = document.createElement('button')
    remove.textContent = '移除'
    remove.className = 'alt'
    remove.setAttribute('aria-label', '移除' + woods[i][0])
    remove.onclick = () => {
      units[i] = 0
      $('#notice').textContent = ''
      basket()
      $('#basket button, .collection a').focus()
    }
    line.append(pic, label, remove)
    $('#basket').append(line)
    total += amount
    qty += n
  })
  $('#badge').textContent = qty
  $('#subtotal').textContent = qty ? '共 ' + qty + ' 張　' + money(total) : '清單還是空的。'
}
$('#add').onclick = () => {
  units[tone] += Number($('#qty').value)
  basket()
  $('#notice').textContent = woods[tone][0] + '目前共 ' + units[tone] + ' 張'
}
$('#qty').onchange = select
tones.forEach((b, i) => b.onclick = () => { tone = i; select() })
function fit() {
  $('#cm').textContent = $('#span').value
  $('#fit').textContent = '單側可放 ' + Math.floor(Number($('#span').value) / 64) + ' 張'
}
$('#span').oninput = fit
select()
fit()
basket()
