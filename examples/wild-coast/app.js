const $ = selector => document.querySelector(selector)
const trails = [
  {id:'bluff', plate:'a', type:'稜線', name:'青岬稜線', length:6.8, minutes:220, climb:420,
   alt:'青綠山崖上的曲折小徑', notes:'從海邊出發，先穿過高過肩膀的芒草。爬到稜線上，眼前的海突然變寬。最後一段沿著海岬，回到漁村。',
   stops:['漁港','草坡','青岬','漁村'], km:[0,2.4,4.6,6.8], heights:[10,230,430,25]},
  {id:'rail', plate:'b', type:'森林', name:'蕨林舊線', length:3.4, minutes:100, climb:110,
   alt:'林間長滿青苔的舊鐵道', notes:'這段坡道以前運送山上的木料。沿路的鳥巢蕨從樹幹上探出頭，最後一座石橋旁有一間被藤蔓纏住的舊站房。',
   stops:['林場','木橋','舊站','溪邊'], km:[0,0.8,2.1,3.4], heights:[70,140,180,120]},
  {id:'light', plate:'c', type:'海濱', name:'燈塔夕徑', length:1.9, minutes:45, climb:55,
   alt:'日落後亮起的白色燈塔', notes:'從白沙灣繞過小坡，沿草地穿過看海的長椅。黃昏時紅色的雲在塔頂停留了十分鐘，接著就只剩燈光。',
   stops:['沙灣','觀海臺','燈塔','候船亭'], km:[0,0.6,1.2,1.9], heights:[5,42,60,18]}
]
function time(minutes) {
  return (minutes>=60 ? Math.floor(minutes/60)+' 小時 ' : '')+(minutes%60 ? minutes%60+' 分' : '')
}
const plate = t => '<div class="plate '+t.plate+'" role="img" aria-label="'+t.alt+'"></div>'
const stats = t => t.length+' km　↑ '+t.climb+' m　'+time(t.minutes)
function card(t,i) {
  return '<a class="card" href="#'+t.id+'">'+plate(t)+'<span class="caps">0'+(i+1)+'　/　'+t.type+'</span><h3>'+t.name+' <span>↗</span></h3>'+stats(t)+'</a>'
}
function detail(t,i) {
  const line=t.heights.map((height,j) => (t.km[j]/t.length*500)+','+(114-height/Math.max(...t.heights)*100)).join(' ')
  const stops = t.stops.map((name,j) => '<li>'+name+'<b>'+t.km[j]+' km · '+t.heights[j]+' m</b></li>').join('')
  return '<section class="wrap inside" data-page="'+t.id+'" data-title="'+t.name+'" hidden>'+
    '<small>ROUTE 0'+(i+1)+'　/　'+t.type+'</small><h2>'+t.name+'</h2><div class="detail">'+plate(t)+
    '<div><p class="stats">'+stats(t)+'</p><p>'+t.notes+'</p>'+
    '<svg class="profile" viewBox="0 0 500 120" aria-hidden="true"><path d="M0 30H500M0 70H500M0 110H500" stroke="#b9c8b6" stroke-dasharray="5 6"/>'+
    '<polygon points="0,120 '+line+' 500,120" fill="#d4ff54"/><polyline points="'+line+'" fill="none" stroke="currentColor" stroke-width="3"/></svg>'+
    '<ol class="route" aria-label="各段距離及海拔">'+stops+'</ol><div class="row"><button class="go" data-trail="'+t.id+'">加入計畫</button>'+
    '<a class="text" href="#plan">查看計畫 →</a></div></div></div>'+
    '<div class="row"><a href="#routes">← 路線索引</a><a href="#'+trails[(i+1)%trails.length].id+'">下一條步道 →</a></div>'+
    '<p class="note">本島與路線均為創作，請勿用於實際導航。</p></section>'
}
$('#featured').innerHTML = trails.map(card).join('')
$('#trails').innerHTML = trails.map(detail).join('')
$('#index').innerHTML = trails.map(card).join('')

function filter() {
  let count = 0
  trails.forEach((t,i) => {
    const visible = ($('#land').value==='any' || $('#land').value===t.type) && t.minutes<=Number($('#hours').value)
    $('#index').children[i].hidden=!visible
    if (visible) count++
  })
  $('#matches').textContent=count ? '找到 '+count+' 條路線' : '沒有符合的步道，試著放寬時間或重設條件。'
}
$('#land').onchange=$('#hours').onchange=filter
$('#reset').onclick=()=>{
  $('#land').selectedIndex=$('#hours').selectedIndex=0
  filter()
}
filter()

const plan = []
function update() {
  $('#count').textContent=plan.length
  for (const button of document.querySelectorAll('[data-trail]')) {
    const added = plan.some(t=>t.id===button.dataset.trail)
    button.setAttribute('aria-pressed',String(added))
    button.textContent = added?'已加入 · 移除':'加入計畫 ＋'
  }
  $('#trip').innerHTML = plan.map((t,i)=>'<div class="trip">'+plate(t)+'<div><a href="#'+t.id+'">'+(i+1)+'　'+t.name+'</a><br>'+stats(t)+'</div>'+
    '<div class="move no-print">'+(i?'<button data-up="'+i+'">往上移</button>':'')+'<button data-remove="'+i+'">移除</button></div></div>').join('')
  const sum = field => plan.reduce((total,t)=>total+t[field],0)
  $('#totals').textContent=plan.length ? '合計 '+sum('length').toFixed(1)+' km　↑ '+sum('climb')+' m　'+time(sum('minutes')) : '計畫還是空的。先挑一條喜歡的步道。'
}
for (const button of document.querySelectorAll('[data-trail]')) {
  const trail=trails.find(t=>t.id===button.dataset.trail)
  button.onclick=()=>{
    const i=plan.indexOf(trail)
    if (i===-1) plan.push(trail)
    else plan.splice(i,1)
    update()
  }
}
$('#trip').onclick=event=>{
  const {up,remove}=event.target.dataset
  if (up!==undefined) plan.splice(Number(up)-1,0,...plan.splice(Number(up),1))
  else if (remove!==undefined) plan.splice(Number(remove),1)
  else return
  update()
  const links=$('#trip').querySelectorAll('a')
  const destination=up!==undefined ? Number(up)-1 : Math.min(Number(remove),plan.length-1)
  ;(links[destination] || $('[data-page=plan] .go')).focus()
}
update()

const kit = new Set()
function progress() {
  const count = $('#kit').querySelectorAll(':checked').length
  $('#meter').max=kit.size
  $('#meter').value=count
  $('#packed').textContent='已整理 '+count+' / '+kit.size+' 件'
}
function add(name) {
  const label=document.createElement('label')
  const item=document.createElement('input')
  item.type='checkbox'
  item.onchange=progress
  label.append(item,name)
  $('#kit').append(label)
  kit.add(name)
  progress()
}
;['水壺','輕便雨衣','地圖','頭燈','行動電源','點心'].forEach(add)
$('#add-item').onsubmit=e=>{
  e.preventDefault()
  const name=$('#extra').value.trim()
  $('#error').textContent=''
  if (!name || kit.has(name)) $('#error').textContent='請填入尚未加入的物品。'
  else {
    add(name)
    $('#extra').value=''
  }
  $('#extra').focus()
}
$('#unpack').onclick=()=>{
  for (const input of $('#kit').querySelectorAll('input')) input.checked=false
  progress()
}
