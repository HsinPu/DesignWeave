'use strict'
const $ = selector => document.querySelector(selector)
const dates = [...document.querySelectorAll('[data-day]')]
const courses = [...document.querySelectorAll('[data-surf]')]
const swell = ['0.8 m · 東風', '1.1 m · 西風', '0.6 m · 南風']
const tide = ['M0 95Q185 150 340 59T700 32', 'M0 36Q170 1 385 83T700 72', 'M0 70C220 -88 388 170 700 88']
const lesson = ['初學團體班', '個人練習']
let day = 0, type = 0
function render() {
  dates.forEach((b, i) => b.setAttribute('aria-pressed', String(day === i)))
  courses.forEach((b, i) => b.setAttribute('aria-pressed', String(type === i)))
  $('#reading').textContent = '07:00　浪高 ' + swell[day]
  $('#curve').setAttribute('d', tide[day] + 'V130H0Z')
  $('#day').textContent = dates[day].textContent + ' 晨間課'
  $('#session').textContent = lesson[type]
  $('#detail').textContent = dates[day].textContent + ' · ' + lesson[type] + ' · NT$ ' + (type ? '2,400' : '1,600')
  $('#meet').textContent = $('#detail').textContent + '。06:45 於海灘小屋集合，07:00 開始。'
}
dates.forEach((b, i) => b.onclick = () => { day = i; render() })
courses.forEach((b, i) => b.onclick = () => { type = i; render() })
function pack() {
  const n = document.querySelectorAll('article :checked').length
  $('#bag').textContent = n === 4 ? '準備好了！' : '還有 ' + (4 - n) + ' 件'
}
$('[data-page="plan"]').onchange = pack
render()
pack()
