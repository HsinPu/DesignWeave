'use strict'
const $ = selector => document.querySelector(selector)
const artists = [
  ['深夜游泳社','獨立','雙吉他與水聲'],
  ['Low Tide','電子','低頻與採樣'],
  ['五分糖','獨立','台語民謠'],
  ['合成樹','電子','類比合成器'],
  ['斷訊','電子','碎拍舞曲']
]
const chosen = new Set()
const filters = [...document.querySelectorAll('[data-genre]')]
let genre = '全部', live = -1
function clock() {
  const m = Number($('#minute').value)
  const n = Math.floor(m / 60)
  const slot = m % 60 < 45 && n < artists.length
  live = slot ? n : -1
  $('#time').textContent = (18 + n) + ':' + String(m % 60).padStart(2,'0')
  $('#who').textContent = slot ? artists[n][0] : m === 300 ? '演出結束' : '換場中'
  $('#later').textContent = n < 4 ? '下一場　' + (19 + n) + ':00 · ' + artists[n+1][0] : '謝謝來到南倉。'
  $('#star').hidden = !slot
  $('#star').textContent = chosen.has(live) ? '取消追蹤' : '追蹤此團'
}
function follow(i) {
  if (chosen.has(i)) chosen.delete(i)
  else chosen.add(i)
  render()
}
function entry([name,kind,style],i,listing) {
  const article = document.createElement('article')
  const button = document.createElement('button')
  const title = document.createElement('h3')
  const genre = document.createElement('span')
  const time = document.createElement('b')
  time.textContent = (18 + i) + ':00'
  title.textContent = name
  genre.textContent = kind + ' · ' + style
  button.className = 'alt'
  button.textContent = chosen.has(i) ? '取消追蹤' : '追蹤　＋'
  button.setAttribute('aria-pressed', String(chosen.has(i)))
  button.dataset.artist = i
  button.onclick = () => {
    follow(i)
    const target = listing ? $('#acts [data-artist="' + i + '"]') : $('#order button, #order + a')
    target.focus({preventScroll:true})
  }
  article.append(time,title,genre,button)
  return article
}
function render() {
  $('#acts').replaceChildren()
  $('#order').replaceChildren()
  artists.forEach((data,i) => {
    if (genre === '全部' || genre === data[1]) $('#acts').append(entry(data,i,true))
    if (chosen.has(i)) $('#order').append(entry(data,i,false))
  })
  filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.genre === genre)))
  $('#none').hidden = !!chosen.size
  $('#qty').textContent = String(chosen.size).padStart(2,'0')
  clock()
}
filters.forEach(b => b.onclick = () => { genre = b.dataset.genre; render() })
$('#minute').oninput = clock
$('#star').onclick = () => { if (live >= 0) follow(live) }
render()
