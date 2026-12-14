'use strict'
const $ = selector => document.querySelector(selector)
const places = [
  ['榕樹園','戶外',144,90,30,'從老榕樹下的休息亭出發。'],
  ['紅瓦館','文化',289,199,45,'紡織工廠改建的地方展館。'],
  ['雲朵茶室','餐飲',546,196,30,'窗邊有看得到河道的雙人桌。'],
  ['河口書店','文化',650,397,40,'河堤下的老店，二樓有地方誌。'],
  ['水岸公園','戶外',128,424,35,'草地旁有一整排高大的楓香。'],
  ['港邊食堂','餐飲',400,477,60,'試試小卷飯和一碗熱湯。']
]
const route = [0,1,3]
const types = [...document.querySelectorAll('[data-kind]')]
let focus = 1, filter = '全部'
const make = (tag,text) => {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}
const pins = places.map(([name,,x,y],i) => {
  const b = make('button','')
  b.id = 'pin-' + i
  b.style.left = x / 8 + '%'
  b.style.top = y / 6 + '%'
  b.onclick = () => { focus = i; paint() }
  $('#markers').append(b)
  return b
})
function toggle(i) {
  const k = route.indexOf(i)
  if (k < 0) route.push(i)
  else route.splice(k,1)
  paint()
}
function card(i) {
  const [name,type,,,time,desc] = places[i]
  const el = make('div','')
  const add = make('button',route.includes(i) ? '移出路線' : '加入路線　＋')
  add.className = 'cta'
  add.onclick = () => {
    const zone = el.parentElement.id
    toggle(i)
    const selector = zone === 'detail' ? '#detail button' : '#card-' + i + ' button'
    $(selector).focus({preventScroll:true})
  }
  el.append(make('small',type + '　／　停留 ' + time + ' 分'),make('h2',name),make('p',desc),add)
  return el
}
const clock = n => String(Math.floor(n/60)).padStart(2,'0') + ':' + String(n%60).padStart(2,'0')
function paint() {
  $('#qty').textContent = route.length + ' 站'
  $('#trail').setAttribute('points',route.map(i => places[i].slice(2,4).join(',')).join(' '))
  $('#detail').replaceChildren(card(focus))
  $('#cards').replaceChildren()
  types.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.kind === filter)))
  pins.forEach((b,i) => {
    const [title,kind] = places[i]
    const pos = route.indexOf(i)
    b.className = 'pin' + (pos < 0 ? '' : ' listed')
    b.setAttribute('aria-pressed',String(i === focus))
    b.replaceChildren(make('b',pos < 0 ? '+' : pos + 1),title)
    if (filter !== '全部' && filter !== kind) return
    const tile = make('article','')
    tile.id = 'card-' + i
    tile.className = 'panel'
    tile.append(card(i))
    $('#cards').append(tile)
  })
  $('#short').replaceChildren()
  $('#order').replaceChildren()
  $('#times').replaceChildren()
  const start = parseInt($('#hour').value,10) * 60
  let time = start
  route.forEach((id,i) => {
    const [name,,x,y,minutes] = places[id]
    if (i) {
      const prev = places[route[i-1]]
      time += Math.ceil(Math.hypot(prev[2]-x,prev[3]-y) * 3 / 70)
    }
    for (const key of ['short','times']) {
      const li = make('li','')
      li.append(make('span',clock(time)),name + (key === 'short' ? '' : '　停留 ' + minutes + ' 分'))
      $('#' + key).append(li)
    }
    const row = make('div','')
    row.className = 'row'
    row.append(make('b',clock(time) + '　' + name))
    for (const d of [-1,1,0]) {
      const action = make('button', d < 0 ? '上移' : d ? '下移' : '移除')
      action.disabled = i + d < 0 || i + d >= route.length
      action.id = 'action-' + id + '-' + (d+1)
      action.onclick = () => {
        if (!d) route.splice(i,1)
        else [route[i], route[i+d]] = [route[i+d], route[i]]
        paint()
        const next = $('#' + action.id + ':enabled') || $('#order button:enabled') || $('#hour')
        next.focus()
      }
      row.append(action)
    }
    $('#order').append(row)
    time += minutes
  })
  $('#total').textContent = route.length + ' 站 · ' + (time - start) + ' 分鐘'
  $('#end').textContent = route.length ? '預計 ' + clock(time) + ' 結束' : '尚未安排地點。'
  if (!route.length) $('#short').append(make('li','從地圖選一個地點開始。'))
}
types.forEach(b => b.onclick = () => { filter = b.dataset.kind; paint() })
$('#hour').onchange = paint
paint()
