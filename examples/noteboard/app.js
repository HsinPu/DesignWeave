'use strict'
const $ = selector => document.querySelector(selector)
const papers = ['#ffe684','#ffbbc9','#bfeaaf','#badff9']
const ideas = [
  ['下班太晚，沒有安靜地方看書的人。',0,0,'安',2],
  ['想找人一起讀劇本的夜貓子。',0,3,'薇',1],
  ['凌晨發車前的旅人',0,2,'林',0],
  ['每週三的深夜朗讀會',1,1,'林',3],
  ['借一盞小桌燈，選一張自己的書桌。',1,2,'安',2],
  ['選書交換機！留一本，帶走一本。',1,0,'薇',1],
  ['徵集二十位試讀員',2,3,'薇',2],
  ['先試開一個週五，記錄入館時間。',2,0,'林',1],
  ['做一張安靜區地圖。',2,1,'安',0]
]
const voted = new Set()
const hues = [...document.querySelectorAll('[data-hue]')]
let current = -1, hue = 0
const score = i => ideas[i][4] + Number(voted.has(i))
function paper(text, color, who, votes, kind = 'button') {
  const el = document.createElement(kind)
  el.className = 'note'
  el.style.setProperty('--paper', papers[color])
  const body = document.createElement('strong')
  body.textContent = text
  const by = document.createElement('span')
  const dots = document.createElement('i')
  dots.textContent = '● ' + votes
  by.append(who,dots)
  el.append(body, by)
  return el
}
function draw() {
  const query = $('#query').value.trim().toLowerCase()
  let found = 0
  for (let i = 0; i < 3; i++) $('#group-' + i).replaceChildren()
  ideas.forEach(([text, group, color, who], i) => {
    if (!text.toLowerCase().includes(query)) return
    found++
    const note = paper(text,color,who,score(i))
    note.onclick = () => { edit(i); location.hash = 'edit' }
    $('#group-' + group).append(note)
  })
  $('#hits').textContent = found + ' 張'
  $('#miss').hidden = !!found
  $('.board').hidden = !found
}
function preview() {
  hues.forEach((b,i) => b.setAttribute('aria-pressed', String(i === hue)))
  const old = ideas[current]
  $('#sample').replaceChildren(paper($('#idea').value || '我在想……', hue, old?.[3] || '我', old ? score(current) : 0, 'div'))
}
function edit(i) {
  current = i
  $('#heading').textContent = i < 0 ? '寫一張便利貼' : '編輯便利貼'
  const item = ideas[i] || ['',1,0]
  $('#idea').value = item[0]
  $('#category').selectedIndex = item[1]
  hue = item[2]
  preview()
}
function votes() {
  $('#balance').textContent = '剩 ' + (3 - voted.size) + ' 票'
  $('#choices').replaceChildren()
  ideas.forEach(([text,,color,who],i) => {
    const b = paper(text,color,who,score(i))
    b.dataset.vote = i
    b.setAttribute('aria-pressed', String(voted.has(i)))
    b.disabled = voted.size === 3 && !voted.has(i)
    b.onclick = () => {
      if (voted.has(i)) voted.delete(i)
      else voted.add(i)
      votes()
      draw()
      $('[data-vote="' + i + '"]').focus({preventScroll:true})
    }
    $('#choices').append(b)
  })
  const order = ideas.map((_,i) => i).sort((a,b) => score(b) - score(a))
  $('#rank').replaceChildren()
  for (const i of order) {
    const row = document.createElement('div')
    const line = document.createElement('p')
    const n = document.createElement('b')
    n.textContent = score(i) + ' 票'
    const meter = document.createElement('i')
    meter.style.width = (score(i) / 4 * 100) + '%'
    line.append(n,ideas[i][0])
    row.append(line,meter)
    $('#rank').append(row)
  }
  $('#count').textContent = '我投了 ' + voted.size + ' 票，合計 ' + order.reduce((s,i) => s + score(i),0) + ' 票'
}
for (const a of document.querySelectorAll('a[href="#edit"]')) a.onclick = () => edit(-1)
hues.forEach((b,i) => {
  b.style.setProperty('--paper', papers[i])
  b.onclick = () => { hue = i; preview() }
})
$('form').onsubmit = e => {
  e.preventDefault()
  const text = $('#idea').value.trim()
  if (!text) return $('#idea').focus()
  const next = [text, $('#category').selectedIndex, hue]
  if (current === -1) ideas.push([...next, '我', 0])
  else ideas[current].splice(0,3,...next)
  $('#query').value = ''
  draw()
  votes()
  edit(-1)
  location.hash = 'home'
}
$('#idea').oninput = preview
$('#query').oninput = draw
edit(-1)
draw()
votes()
