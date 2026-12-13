const $ = s => document.querySelector(s)
const stories = [
  {id:'market',industry:'零售',name:'早市商行',type:'顧客研究',title:'下班後的十分鐘，他們在找什麼？',image:'a',alt:'社區生鮮店',
    find:'晚餐前的顧客往往在蔬果架來回三趟。他們想找的是能一起下鍋的三樣菜。',
    change:'我們與理貨員把一道菜的材料排在一起，先從週三的湯品開始。顧客會直接在攤前討論今天想怎麼煮。',agenda:['回看客人的購買路徑','整理訪談問題','擬定下一輪觀察清單']},
  {id:'mill',industry:'製造',name:'北巷織造',type:'流程設計',title:'樣衣多走的那段路，可以省下來嗎？',image:'b',alt:'縫紉機與打樣工作檯',
    find:'每當尺寸有調整，版師就帶著紙樣走到另一棟樓。一條袖子，得走過三張不同的桌子。',
    change:'樣衣現在附一張共用修改卡，輪班夥伴留下時間和下一個要確認的尺寸。早班第一件事從找紙樣，換成一起核對樣衣。',agenda:['畫出交接流程','辨認重複步驟','試做交接卡']},
  {id:'hotel',industry:'旅宿',name:'木下旅店',type:'服務試作',title:'旅客進門時，想先聽什麼？',image:'c',alt:'木質櫃檯與旅店大廳',
    find:'辦完入住，旅客常折回櫃檯問早餐時間。原本的口頭說明有九項，最常問的事排在第七。',
    change:'櫃檯把房卡套變成一張明天的小地圖。早餐與退房先說，其餘需要時再問。試住的同事把這張卡一路帶到餐廳。',agenda:['挑選接待情境','試演兩種說明方式','寫下現場試作計畫']}
]
const topic = $('#topic')
for (const [i,s] of stories.entries()) {
  const cover = '<div class="plate '+s.image+'" role="img" aria-label="'+s.alt+'"></div>'
  const caption = '0'+(i+1)+'　/　'+s.industry+'　·　'+s.name
  const use = '<a class="more" href="#workshop" data-use="'+i+'">預約'+s.type+'工作坊　↗</a>'
  $('#cases').insertAdjacentHTML('beforeend','<a href="#'+s.id+'">'+cover+'<small>'+caption+'</small><h3>'+s.title+' ↗</h3></a>')
  $('#studies').insertAdjacentHTML('beforeend','<section hidden data-page="'+s.id+'" data-title="'+s.name+'" class="paper"><a href="#work" class="label">←　合作故事　/　'+caption+'</a>'+
    '<h2>'+s.title+'</h2><div class="feature">'+cover+'<div><h3>現場觀察</h3><p>'+s.find+'</p><h3>一起試了什麼</h3><p>'+s.change+'</p>'+use+'</div></div></section>')
  $('#methods').insertAdjacentHTML('beforeend','<article><h3>0'+(i+1)+'　'+s.type+'</h3><p>'+s.agenda.join('、')+'。</p>'+use+'</article>')
  topic.add(new Option(s.type,String(i)))
}
const filters = document.querySelectorAll('[data-industry]')
for (const button of filters) button.onclick = () => {
  for (const other of filters) other.setAttribute('aria-pressed',String(button===other))
  const key = button.dataset.industry
  for (const item of $('#cases').children) item.hidden = key !== 'all' && item.hash !== '#'+key
}
const size = $('#size')
const small = $('[value="08"]'), large = $('[value="15"]')
function plan() {
  const story = stories[topic.selectedIndex]
  $('#agenda').textContent = story.type+'工作坊'
  $('#topics').innerHTML = story.agenda.map(text=>'<li>'+text+'</li>').join('')
  small.disabled = Number(size.value)>6
  if (small.disabled) large.checked = true
  $('#notice').textContent = small.disabled ? '6 月 8 日席次不足，已選 6 月 15 日。' : '每組可選一個下午。'
}
for (const a of document.querySelectorAll('[data-use]')) a.onclick = () => {
  topic.value = a.dataset.use
  plan()
}
topic.onchange = size.onchange = plan
plan()
let booking
function brief() {
  $('#current').hidden = $('#clear').hidden = $('[data-print]').hidden = !booking
  $('#result').textContent = booking ? booking.name+'工作坊' : '目前沒有預約'
  $('#booking').textContent = booking ? '2027 年 6 月 '+booking.day+' 日　14:00–17:00　／　'+booking.size : ''
  $('#schedule').innerHTML = booking ? booking.agenda : ''
  $('#edit').textContent = booking ? '修改預約' : '規劃工作坊'
}
$('#prepare').onsubmit = event => {
  event.preventDefault()
  booking = {name:stories[topic.selectedIndex].type, topic:topic.value, group:size.value, size:size.selectedOptions[0].text,
    day:Number(event.target.elements.slot.value), agenda:$('#topics').innerHTML}
  brief()
  location.hash='brief'
}
$('#edit').onclick = () => {
  if (!booking) return
  topic.value = booking.topic
  size.value = booking.group
  if (booking.day===8) small.checked = true
  else large.checked = true
  plan()
}
$('#clear').onclick = () => {
  booking = null
  brief()
  $('#edit').focus()
}
brief()
