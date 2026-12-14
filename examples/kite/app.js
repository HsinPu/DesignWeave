'use strict'
const $ = selector => document.querySelector(selector)
const events = [
  ['09:30 – 10:30', '畫一張天空的臉', 0, 570, 630],
  ['10:00 – 11:00', '百米長龍升空', 1, 600, 660],
  ['11:00 – 12:00', '一起收放線', 1, 660, 720],
  ['13:00 – 14:00', '草地說故事', 2, 780, 840],
  ['15:00 – 16:30', '彩虹編隊大合飛', 1, 900, 990]
]
const spots = [...document.querySelectorAll('[data-place]')]
const marked = new Set()
function locate(i) {
  spots.forEach((b,j) => b.setAttribute('aria-pressed', String(i === j)))
  $('#location').textContent = spots[i].textContent
  $('#guide').textContent = ['從入口過野餐島左轉，在白色棚子下取紙。', '從入口沿步道右轉，在海邊的藍色旗幟集合。', '從入口直走第一個路口。樹下設有飲水站。'][i]
}
function row(event, action) {
  const article = document.createElement('article')
  const time = document.createElement('b')
  const name = document.createElement('h3')
  const place = document.createElement('span')
  time.textContent = event[0]
  place.textContent = spots[event[2]].textContent
  name.append(event[1], place)
  action.className = 'alt'
  article.append(time, name, action)
  return article
}
function schedule() {
  $('#mine').replaceChildren()
  buttons.forEach((b,i) => {
    b.textContent = marked.has(i) ? '移除' : '加入'
    b.setAttribute('aria-pressed', String(marked.has(i)))
    if (!marked.has(i)) return
    const link = document.createElement('a')
    link.href = '#map'
    link.textContent = '找場地'
    link.onclick = () => locate(events[i][2])
    $('#mine').append(row(events[i],link))
  })
  $('#badge').textContent = '已選 ' + marked.size + ' 場'
  $('#empty').hidden = !!marked.size
}
const buttons = events.map((event,i) => {
  const b = document.createElement('button')
  b.id = 'item-' + i
  b.onclick = () => {
    const conflict = [...marked].find(n => n !== i && events[n][3] < event[4] && events[n][4] > event[3])
    if (conflict !== undefined) {
      $('#msg').textContent = '時間重疊，已保留「' + events[conflict][1] + '」。'
      return
    }
    if (marked.has(i)) marked.delete(i)
    else marked.add(i)
    $('#msg').textContent = event[1] + (marked.has(i) ? '已加入。' : '已移除。')
    schedule()
  }
  $('#agenda').append(row(event,b))
  return b
})
spots.forEach((b,i) => b.onclick = () => locate(i))
schedule()
locate(0)
