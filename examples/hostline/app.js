'use strict'
const $ = selector => document.querySelector(selector)
// Name, environment, resource percentages, disk size in GB, missed hourly samples.
const hosts = [
  ['app-01','正式',35,52,46,500,[]],['app-02','正式',57,43,69,500,[7]],
  ['db-01','正式',74,76,91,2000,[]],['db-02','測試',25,58,47,1000,[12,13]],
  ['edge-01','正式',22,38,15,250,[]],['lab-03','測試',null,null,null,500,[19,20,21,22,23]],
  ['store-01','正式',17,54,87,4000,[]],['web-02','測試',39,31,64,250,[9]]
]
const picks = new Set([0,2])
const hours = Array.from({length:24},(_,i)=>i)
const label = i=>(15+i)%24+' 時'
const metric = (v,label) => `<span><small>${label} </small>${v===null?'—':v+'%'}<i class="track" style="--pct:${v||0}%;--bar:${v>=85?'#e48123':'#3974d8'}"></i></span>`
let env = '全部'
$('#series').innerHTML = hours.map(i=>{
  const live = hosts.filter(h=>!h[6].includes(i)).length
  return `<i title="${label(i)} / ${live} 台" class="${live<8?'low':''}" style="height:${live*12.5}%"></i>`
}).join('')
function refresh(){
  const sort = +$('#order').value
  const rows = hosts.map((h,i)=>({h,i})).filter(({h})=>env==='全部'||h[1]===env)
  if(sort)rows.sort((a,b)=>(b.h[sort]??-1)-(a.h[sort]??-1))
  $('#rows').innerHTML = rows.map(({h,i})=>{
    const [name,group,cpu,ram,disk,,miss] = h
    const state = disk===null?'<em class="lost">失聯</em>':disk>=85?'<em class="warn">空間低</em>':'<em>在線</em>'
    const cells = hours.map(j=>`<i title="${label(j)}" class="${miss.includes(j)?'drop':''}"></i>`).join('')
    return `<div class="record"><label><input type="checkbox" value="${i}" ${picks.has(i)?'checked':''}><span><strong>${name}</strong><br><small>${group}</small></span></label>${state}
      ${metric(cpu,'CPU')}${metric(ram,'RAM')}${metric(disk,'磁碟')}<a href="#daily" class="cells" data-detail="${i}" aria-label="${name} 回報 ${24-miss.length} 次，查看穩定度">${cells}</a></div>`
  }).join('')
  compare()
}
function compare(){
  $('#compare').textContent = '並排比較 ('+picks.size+')'
  $('#cards').innerHTML = [...picks].map(i=>{
    const [n,group,c,r,d,total,miss] = hosts[i]
    return `<article class="panel stack"><strong>${n}</strong><small>${group} · ${total} GB</small>${metric(c,'CPU')}${metric(r,'RAM')}${metric(d,'磁碟')}<p>回報 ${24-miss.length} / 24</p></article>`
  }).join('')||'<p>回主機清冊勾選要比較的主機。</p>'
  const active = [...picks].map(i=>hosts[i][2]).filter(v=>v!==null)
  $('#delta').textContent = active.length>1?'在線主機的 CPU 用量相差 '+(Math.max(...active)-Math.min(...active))+' 個百分點。':'請選擇至少兩台在線主機來計算差距。'
}
$('#rows').onchange = ({target})=>{
  const id = +target.value
  if(target.checked&&picks.size===3){
    target.checked=false
    $('#message').textContent='已選三台，請先取消其中一台。'
    return
  }
  if(target.checked)picks.add(id)
  else picks.delete(id)
  $('#message').textContent='已選 '+picks.size+' / 3 台'
  compare()
}
$('#filter').onclick = e=>{
  if(!e.target.matches('button'))return
  env=e.target.textContent
  for(const b of $('#filter').children)b.setAttribute('aria-pressed',b===e.target)
  refresh()
}
$('#order').onchange=refresh
function capacity(){
  const min = +$('#reserve').value
  const ordered = [...hosts].sort((a,b)=>(b[4]??-1)-(a[4]??-1))
  $('#press').textContent = ordered.filter(h=>h[4]!==null&&100-h[4]<min).length+' 台低於預留值'
  $('#available').innerHTML = ordered.map(([n,,,,d,size])=>`<div class="space ${d!==null&&100-d<min?'low':''}"><div class="row"><strong>${n}</strong><b>${d===null?'未回報':Math.round(size*(100-d)/100)+' / '+size+' GB 可用'}</b></div>${d===null?'':metric(100-d,'剩餘')}</div>`).join('')
}
$('#reserve').onchange=capacity
$('#machine').innerHTML=hosts.map(([n],i)=>`<option value="${i}">${n}</option>`).join('')
function report(){
  const [n,,,,,,miss]=hosts[$('#machine').value]
  $('#ratio').textContent=n+'　'+(24-miss.length)+' / 24 次回報'
  $('#hours').innerHTML=hours.map(i=>`<span ${miss.includes(i)?'class="lost"':''}>${label(i)}　${miss.includes(i)?'失聯':'回報'}</span>`).join('')
}
$('#rows').onclick = e=>{
  const link=e.target.closest('[data-detail]')
  if(link){$('#machine').value=link.dataset.detail;report()}
}
$('#machine').onchange=report
refresh()
capacity()
report()
