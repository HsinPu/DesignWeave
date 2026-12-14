'use strict'
const $ = selector => document.querySelector(selector)
const items = [
  ['喝一杯溫水',0,7,'1111100'],
  ['走路去買早餐',0,4,'1010100'],
  ['讀書二十分鐘',1,5,'1101000'],
  ['和狗狗散步',2,6,'1110100'],
  ['手寫三件好事',3,4,'1001000']
].map(([title,slot,goal,bits]) => ({title,slot,goal,days:[...bits].map(Number)}))
const colors = ['#fae9ad','#d5e9ff','#d9eccd','#e6def8','#ffded9']
const icons = ['◒','☼','▤','✳','✎']
const week = '一二三四五六日'
const make = (tag, text) => {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}
let day = 4
const sum = values => values.reduce((s,v) => s+v,0)
const daily = d => sum(items.map(it => it.days[d]))
function toggle(i,d,id) {
  items[i].days[d] = 1 - items[i].days[d]
  render()
  $('#' + id).focus({preventScroll:true})
}
function render() {
  for (const id of ['days','tasks','matrix','goals','bars']) $('#' + id).replaceChildren()
  const header = make('div','')
  const labels = make('div','')
  labels.className = 'cells'
  header.append('習慣',labels)
  $('#matrix').append(header)
  const counts = [...week].map((name,d) => {
    const count = daily(d)
    const level = count / items.length * 100
    const b = make('button','週' + name)
    b.id = 'day-' + d
    b.className = 'day'
    b.append(make('b',d + 6))
    b.setAttribute('aria-pressed', String(d === day))
    b.style.setProperty('--meter','linear-gradient(90deg,#e87843 ' + level + '%,#c0c1b9 0)')
    b.onclick = () => { day = d; render(); $('#' + b.id).focus({preventScroll:true}) }
    $('#days').append(b)
    labels.append(make('span', name))
    const bar = make('div',count)
    const height = make('i','')
    height.style.height = 2 + level * 1.8 + 'px'
    bar.append(height,name)
    $('#bars').append(bar)
    return count
  })
  $('#date').textContent = '4 月 ' + (day + 6) + ' 日，週' + week[day]
  const done = counts[day]
  const percent = Math.round(done / items.length * 100) + '%'
  $('#circle').style.setProperty('--level',percent)
  $('#percent').textContent = percent
  $('#done').textContent = done + ' / ' + items.length + ' 項'
  $('#cheer').textContent = done === items.length ? '這一天，完成了！' : done ? '慢慢來，也很好。' : '從一件小事開始。'
  $('#total').textContent = '本週共完成 ' + sum(counts) + ' 次'
  items.forEach((it,i) => {
    const n = sum(it.days)
    const color = colors[i % colors.length]
    const task = make('button','')
    task.className = 'task'
    task.id = 'task-' + i
    task.style.setProperty('--tone',color)
    task.setAttribute('aria-pressed',String(!!it.days[day]))
    const text = make('span','')
    text.append(make('b',it.title), $('#slot').options[it.slot].text + '　·　本週 ' + n + ' / ' + it.goal + ' 天')
    task.append(make('i',icons[i % icons.length]), text, make('em',it.days[day] ? '✓' : ''))
    task.onclick = () => toggle(i,day,task.id)
    $('#tasks').append(task)
    const row = make('div','')
    const cells = make('div','')
    cells.className = 'cells'
    it.days.forEach((yn,d) => {
      const b = make('button', yn ? '✓' : '–')
      b.id = 'tick-' + i + '-' + d
      b.style.setProperty('--tone',color)
      b.setAttribute('aria-pressed', String(!!yn))
      b.setAttribute('aria-label', it.title + ' 週' + week[d])
      b.onclick = () => toggle(i,d,b.id)
      cells.append(b)
    })
    row.append(make('b',it.title),cells)
    $('#matrix').append(row)
    const metric = make('div','')
    metric.className = 'goal'
    const caption = make('div','')
    caption.className = 'row'
    caption.append(make('b',it.title),make('span',n + ' / ' + it.goal + ' 天' + (n >= it.goal ? ' ✓' : '')))
    const meter = make('i','')
    meter.style.background = 'linear-gradient(90deg,' + color + ' ' + Math.min(100,n / it.goal * 100) + '%,#f2f2f1 0)'
    metric.append(caption,meter)
    $('#goals').append(metric)
  })
}
$('form').onsubmit = e => {
  e.preventDefault()
  const title = $('#title').value.trim()
  if (!title || items.some(it => it.title === title)) {
    $('#error').textContent = title ? '本週已有這項習慣。' : '請填寫名稱。'
    return $('#title').focus()
  }
  items.push({title,slot:$('#slot').selectedIndex,goal:Number($('#goal').value),days:Array(7).fill(0)})
  $('#error').textContent = ''
  e.target.reset()
  render()
  location.hash = 'home'
}
render()
