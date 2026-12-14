'use strict'
const $ = selector => document.querySelector(selector)
const seeds = [
  ['金蓮花', 'Tropaeolum majus', '花卉'],
  ['甜羅勒', 'Ocimum basilicum', '香草'],
  ['金盞花', 'Calendula officinalis', '花卉'],
  ['蒔蘿', 'Anethum graveolens', '香草']
]
let kind = '所有種子'
const bag = new Set()
const tabs = [...document.querySelectorAll('[data-kind]')]
function art(i) {
  const image = document.createElement('figure')
  image.className = 'plate ' + ['', 'b', 'c', 'd'][i]
  return image
}
const choices = seeds.map(([name,latin,type],i) => {
  const article = document.createElement('article')
  const h = document.createElement('h3')
  const sub = document.createElement('i')
  const button = document.createElement('button')
  h.textContent = name
  sub.textContent = latin
  button.className = 'alt'
  button.id = 'pack-' + i
  button.onclick = () => {
    if (bag.has(i)) bag.delete(i)
    else if (bag.size < 3) bag.add(i)
    else {
      $('#msg').textContent = '紙袋已滿，先取出一包再換選。'
      return
    }
    update()
  }
  article.append('圖 ' + (i + 1) + '　' + type,art(i),h,sub,button)
  $('#floraGrid').append(article)
  return button
})
function update() {
  tabs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)))
  choices.forEach((button, i) => {
    button.parentNode.hidden = kind !== '所有種子' && seeds[i][2] !== kind
    button.textContent = bag.has(i) ? '從紙袋取出' : '放進紙袋　＋'
    button.setAttribute('aria-pressed', String(bag.has(i)))
  })
  $('#bagList').replaceChildren()
  for (const i of bag) {
    const row = document.createElement('div')
    row.className = 'row'
    const remove = document.createElement('button')
    remove.textContent = '取出'
    remove.className = 'alt'
    remove.onclick = () => {
      bag.delete(i)
      update()
      $('#bagList button, [data-page="pouch"] a').focus()
    }
    row.append(art(i), seeds[i][0] + ' × 1', remove)
    $('#bagList').append(row)
  }
  $('#qty').textContent = bag.size
  $('#balance').textContent = $('#msg').textContent = '已選 ' + bag.size + ' 包，還可選 ' + (3 - bag.size) + ' 包。'
  $('#claim').disabled = !bag.size
}
tabs.forEach(b => b.onclick = () => { kind = b.dataset.kind; update() })
$('#claim').onclick = () => {
  $('#bring').textContent = '請準備 ' + bag.size + ' 包種子，到現場交換。'
  $('#receipt').replaceChildren()
  for (const i of bag) {
    const line = document.createElement('li')
    line.textContent = seeds[i][0] + ' · ' + seeds[i][1]
    $('#receipt').append(line)
  }
  $('#print').hidden = false
  location.hash = 'slip'
}
update()
