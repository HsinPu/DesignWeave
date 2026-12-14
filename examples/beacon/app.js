'use strict'
const $ = selector => document.querySelector(selector)
// A loop of local measurements. No requests or remote controls.
const hosts = [
  ['api-tpe-01','台北','API',34,64,39,92], ['db-tpe-01','台北','資料庫',74,91,64,127],
  ['cdn-tyo-01','東京','快取',19,35,47,226], ['jobs-khh-02','高雄','排程',93,54,22,36],
  ['api-tyo-02','東京','API',40,42,32,66], ['nas-khh-01','高雄','儲存',null],
  ['cache-tpe-03','台北','快取',26,72,50,180], ['ml-tyo-01','東京','運算',59,67,48,43],
  ['web-khh-01','高雄','網站',23,41,31,76]
]
const states = ['全部主機','正常','警告','離線']
const tones = ['#aab4ff','#55dec2','#ffbd65','#ff8196']
const names = ['CPU','記憶體','磁碟','網路']
const ack = new Set()
const limits = [85,85,85]
let filter = 0, tick = 0, timer
const clock = t => new Date((1035+t*5)*60000).toISOString().slice(11,16)
const sample = (i,j,t) => {
  const base = hosts[i][3+j]
  if(t===0)return base
  const wave = Math.sin(t*(1.5+i*.2)+j)*Math.cos(t*.63+i*2)
  return Math.max(1,Math.min(j===3?400:100,Math.round(base+wave*[26,14,3,55][j])))
}
function reading(i){
  if(hosts[i][3]===null)return {state:3,reason:'沒有心跳訊號',metrics:[]}
  const metrics = names.map((_,j)=>sample(i,j,tick))
  const reason = limits.map((n,j)=>metrics[j]>=n?names[j]+' '+metrics[j]+'%':'').filter(Boolean).join('、')
  return {state:reason?2:1,reason:reason||'各項用量低於警戒值',metrics}
}
const plot = (i,j,h) => {
  const values = Array.from({length:25},(_,k)=>sample(i,j,tick-24+k))
  const points = values.map((v,k)=>k*10+','+(h-3-(h-6)*v/(j===3?Math.max(...values):100))).join(' ')
  return `<svg aria-hidden="true" class="chart" height="${h}" viewBox="0 0 240 ${h}" preserveAspectRatio="none"><polygon points="0,${h} ${points} 240,${h}" fill="currentColor" opacity=".09"/><polyline points="${points}" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="2" stroke-linejoin="round" fill="none"/></svg>`
}
function render(){
  $('#time').textContent = clock(tick)+' 取樣'
  const readings = hosts.map((_,i)=>reading(i))
  $('#totals').innerHTML = states.map((s,j)=>`<button data-state="${j}" aria-pressed="${j===filter}" style="--t:${tones[j]}"><span class="state">${s}</span><strong>${readings.filter(r=>!j||r.state===j).length}</strong></button>`).join('')
  const ids = hosts.map((_,i)=>i).filter(i=>(!filter||filter===readings[i].state)&&(!$('#region').value||hosts[i][1]===$('#region').value)&&hosts[i][0].includes($('#search').value.trim().toLowerCase()))
  $('#matches').textContent = ids.length+' 台'
  $('#nodes').innerHTML = ids.map(i=>{
    const [name,region,role] = hosts[i]
    const {state,metrics} = readings[i]
    const bars = limits.map((limit,j)=>`<div><span>${['CPU','RAM','DISK'][j]}</span><b>${metrics.length?metrics[j]+'%':'—'}</b><i class="bar" style="--w:${metrics[j]||0}%;--c:${metrics[j]>=limit?tones[2]:'#8896ff'}"></i></div>`).join('')
    return `<a class="node" href="#node" data-host="${i}" style="--t:${tones[state]}">
      <div class="top"><svg aria-hidden="true" class="rack" width="40" height="40" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M2 3h20v7H2zM2 14h20v7H2zM5 6.5h3M5 17.5h3"/></svg><div><strong>${name}</strong><br><small>${region} · ${role}</small></div><span class="state">${states[state]}</span></div>
      <div class="metrics">${bars}</div><div class="net">${metrics.length?`<span>網路　2h<br><b>${metrics[3]}</b> Mbps</span>`+plot(i,3,44):'最後回報 16:50 · 沒有心跳訊號'}</div></a>`
  }).join('')||'<p>沒有相符主機，請放寬條件或選擇全部主機。</p>'
  detail()
  const alerts = readings.flatMap(({state,reason},i)=>state===1?[]:[{state,reason,i}])
  const key = a => a.i+'-'+a.state+'-'+a.reason
  $('#open').textContent = '待確認 '+alerts.filter(a=>!ack.has(key(a))).length+' 筆'
  $('#alerts').innerHTML = alerts.map(a=>`<div class="surface row" style="--t:${tones[a.state]}"><span class="state">${states[a.state]}</span><a class="machine" data-host="${a.i}" href="#node">${hosts[a.i][0]} ↗</a><p>${a.reason}</p><button data-ack="${key(a)}" ${ack.has(key(a))?'disabled':''}>${ack.has(key(a))?'已確認':'確認事件'}</button></div>`).join('')
}
function detail(){
  const i = +$('#host').value
  const {state,reason,metrics} = reading(i)
  $('#profile').innerHTML = `<div style="--t:${tones[state]}"><span class="state">${states[state]}</span>　${hosts[i][1]} · ${hosts[i][2]}　${clock(tick)}<h2>${hosts[i][0]}</h2><p>${reason}</p></div>`
  $('#history').innerHTML = metrics.length?metrics.map((m,j)=>`<article class="surface" style="--t:${j<3&&m>=limits[j]?tones[2]:tones[0]}"><h2>${names[j]}　${m}${j===3?' Mbps':'%'}</h2>${plot(i,j,115)}<small>${clock(tick-24)} — ${clock(tick)}　每 5 分鐘</small></article>`).join(''):'<p>最後回報 16:50，暫無目前的資源資料。</p>'
}
$('#host').innerHTML = hosts.map(([n],i)=>`<option value="${i}">${n}</option>`).join('')
$('#host').onchange = detail
$('#region').onchange = $('#search').oninput = render
$('#totals').onclick = e=>{
  const b = e.target.closest('button')
  if(!b)return
  filter = +b.dataset.state
  render()
  $('#totals').children[filter].focus({preventScroll:true})
}
document.addEventListener('click',e=>{
  const link=e.target.closest('[data-host]')
  if(link){$('#host').value=link.dataset.host;detail()}
  const item=e.target.closest('[data-ack]')
  if(item){
    ack.add(item.dataset.ack)
    $('#status').textContent = '已確認 '+hosts[parseInt(item.dataset.ack,10)][0]
    render()
  }
})
function advance(){
  tick = (tick+1)%24
  $('#status').textContent = ''
  render()
}
$('#next').onclick = advance
function replay(on){
  clearInterval(timer)
  timer = on?setInterval(advance,4000):null
  $('#auto').setAttribute('aria-pressed',String(on))
  $('#auto').textContent = on?'暫停回放':'自動回放'
}
$('#auto').onclick = ()=>replay(!timer)
document.addEventListener('siteview',e=>{if(e.detail!=='home')replay(false)})
function rules(){
  $('#limits').innerHTML = limits.map((v,j)=>`<label>${names[j]} <input type="range" min="50" max="100" value="${v}" data-limit="${j}"><output>${v}%</output></label>`).join('')
}
$('#limits').oninput = ({target})=>{
  limits[+target.dataset.limit] = +target.value
  target.nextElementSibling.textContent = target.value+'%'
  render()
}
$('#reset').onclick = ()=>{limits.fill(85);rules();render()}
rules()
render()
