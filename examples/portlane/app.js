const $ = s => document.querySelector(s)
const from = $('#from'), to = $('#to'), depart = $('#depart')
const durations = [5,4,8]
const saved = new Map()
function routes() {
  const zone = to.selectedIndex
  const days = durations[zone] + from.selectedIndex
  return [3,9,14].map((day,i) => ({
    id:'PL-'+(from.selectedIndex+1)+(zone+1)+'0'+(i+1),
    from:from.value, to:to.value, day, days:days-i
  }))
}
let results = routes()
let selected = results[0]
function row(v) {
  const area = document.createElement('div')
  area.className = 'sailing'
  area.innerHTML = '<div><small>'+v.id+'</small><b>'+v.from+' → '+v.to+'</b></div>'+
    '<div><small>開航</small>5 月 '+v.day+' 日</div><div><small>抵港</small>5 月 '+(v.day+v.days)+' 日</div>'+
    '<span>'+v.days+' 天</span><a class="go" href="#voyage">明細　→</a>'
  area.querySelector('a').onclick = () => {
    selected = v
    detail()
  }
  return area
}
function schedule() {
  const prop = $('#sort').value
  results.sort((a,b)=>a[prop]-b[prop])
  $('#sailings').replaceChildren(...results.map(row))
  $('#none').hidden = !!results.length
  $('#sailings').hidden = !results.length
}
function search() {
  $('#route').textContent = from.value+' → '+to.value
  results = routes().filter(v=>v.day >= Number(depart.value))
  $('#matches').textContent = '2027 年 5 月 '+depart.value+' 日起　·　'+results.length+' 個班次'
  schedule()
}
$('#search').onsubmit = e => {
  e.preventDefault()
  search()
  location.hash = 'schedule'
}
$('#earlier').onclick = () => {
  depart.value = '1'
  search()
  $('#sort').focus()
}
$('#sort').onchange = schedule
function detail() {
  const v = selected
  $('#voyage-title').textContent = v.from+' → '+v.to
  $('#vessel').textContent = v.id+'　／　2027 年 5 月'
  $('#times').innerHTML = '<li>5 月 '+(v.day-1)+' 日　'+v.from+' 截止收貨</li><li>5 月 '+v.day+' 日　離港</li><li>5 月 '+(v.day+v.days)+' 日　抵達'+v.to+'</li>'
  $('#duration').textContent = '航程 '+v.days+' 天'
  const active = saved.has(v.id)
  $('#fav').setAttribute('aria-pressed', String(active))
  $('#fav').textContent = active ? '已儲存　移除航程' : '儲存航程 ＋'
  $('#total').textContent = saved.size
  $('#bookmarks').replaceChildren(...Array.from(saved.values(), row))
  if (!saved.size) $('#bookmarks').textContent = '目前沒有航程。從班次明細可以儲存航程。'
}
$('#fav').onclick = () => {
  if (saved.has(selected.id)) saved.delete(selected.id)
  else saved.set(selected.id,selected)
  detail()
}
search()
detail()
const codes = new Map([
  ['PL1001',['海運途中','5 月 2 日　高雄收貨','5 月 3 日　離開高雄港','5 月 8 日　預計抵達橫濱']],
  ['PL1002',['已送達','5 月 4 日　抵達釜山','5 月 5 日　轉交車隊','5 月 6 日　完成簽收']]
])
$('#trace').onsubmit = e => {
  e.preventDefault()
  const code = $('#code').value.trim().toUpperCase()
  const record = codes.get(code)
  $('#error').textContent = record ? '' : '查無此貨件，請核對編號或選用示範編號。'
  $('#progress').hidden = !record
  if (!record) { $('#code').focus(); return }
  const [status,...events] = record
  $('#progress').innerHTML = '<small>'+code+'　/　2027</small><h3>'+status+'</h3><ol>'+events.map(s=>'<li>'+s+'</li>').join('')+'</ol>'
}
for (const button of document.querySelectorAll('[data-sample]')) button.onclick = () => {
  $('#code').value = button.dataset.sample
  $('#trace').requestSubmit()
}
