const $ = s=>document.querySelector(s)
const sum = values=>values.reduce((a,b)=>a+b,0)
const labels = ['到站','註冊','發佈']
const desktop = [230,350,380,300,440,380,410,560,480,660,550,710,680,830]
const mobile = [340,300,490,420,400,580,470,630,790,650,830,920,780,1110]
const samples = {
  '全部': desktop.map((v,i)=>v+mobile[i]),'桌面':desktop,'手機':mobile
}
const devices = Object.keys(samples)
const counts = (list,rate)=>list.map(n=>Math.round(n*rate))
const events = {
  '桌面':[desktop,counts(desktop,0.5),counts(desktop,0.25)],
  '手機':[mobile,counts(mobile,0.4),counts(mobile,0.12)]
}
events['全部'] = events['桌面'].map((series,j)=>series.map((n,i)=>n+events['手機'][j][i]))
const period = $('#period'), day = $('#day')
const num = n=>n.toLocaleString('en-US')
let device = '全部', relative = false
const saved = new Map()
function graph(target,values,index) {
  const high = Math.ceil(Math.max(...values)/500)*500
  const points = values.map((n,i)=>(i*600/(values.length-1))+','+(195-180*n/high))
  const [x,y] = points[index].split(',')
  target.innerHTML = '<svg viewBox="0 0 600 200" preserveAspectRatio="none" role="img" aria-label="各日到站人數 '+values.join('、')+'">'+
    '<defs><linearGradient id="'+target.id+'-fade" x2="0" y2="1"><stop stop-color="#baff60" stop-opacity=".42"/><stop offset="1" stop-color="#92ffbe" stop-opacity=".01"/></linearGradient></defs>'+
    '<polygon points="0,200 '+points.join(' ')+' 600,200" fill="url(#'+target.id+'-fade)"/>'+
    '<polyline points="'+points.join(' ')+'" fill="none" stroke="#baff60" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'+
    '<path d="M'+x+' '+y+'V200" stroke="#baff60" stroke-dasharray="5 5"/><circle cx="'+x+'" cy="'+y+'" r="11" fill="#baff6044"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="#e5ffa8"/></svg>'
}
function controls(id,onChange) {
  for (const name of devices) {
    const button=document.createElement('button')
    button.textContent = name
    button.onclick = ()=>onChange(name)
    $(id).append(button)
  }
}
function press(id,name) {
  for (const b of $(id).children) b.setAttribute('aria-pressed',String(b.textContent===name))
}
function cover(name) {
  const series = samples[name]
  const rise = sum(series.slice(7))/sum(series.slice(0,7))-1
  $('#sum').textContent = num(sum(series))
  $('#diff').textContent = '↗ '+(rise*100).toFixed(1)+'%　第二週比第一週'
  graph($('#cover-chart'),series,13)
  press('#sample',name)
}
controls('#sample',name=>{cover(name);device=name;update()})
cover(device)
const label = ()=>period.selectedOptions[0].text+'　／　'+device
function daily() {
  const i = Number(day.value)-1
  const n = samples[device][i]
  $('#cursor').textContent = '3 月 '+(i+1)+' 日　'+num(n)+' 人'
  graph($('#chart'),samples[device].slice(-Number(period.value)),i+Number(period.value)-14)
}
function update() {
  const length = Number(period.value)
  day.min = 15-length
  press('#devices',device)
  const totals = events[device].map(v=>sum(v.slice(-length)))
  $('#stats').innerHTML = totals.map((n,i)=>'<article>'+labels[i]+'<strong>'+num(n)+'</strong></article>').join('')
  $('#scope').textContent = label()
  $('#first').setAttribute('aria-pressed',String(!relative))
  $('#prev').setAttribute('aria-pressed',String(relative))
  $('#bands').innerHTML = totals.map((n,i)=>{
    const base = relative && i>0 ? i-1 : 0
    const rate = (n/totals[base]*100).toFixed(1)
    return '<section><div class="bar"><span>0'+(i+1)+'　'+labels[i]+'　'+num(n)+'</span><b>'+rate+'%</b></div>'+
      '<div class="track"><div style="width:'+rate+'%"></div></div></section>'
  }).join('')
  const largest = totals[0]-totals[1] >= totals[1]-totals[2] ? 0 : 1
  $('#drop').textContent = '流失最多　'+labels[largest]+' → '+labels[largest+1]+'，少了 '+num(totals[largest]-totals[largest+1])+' 人次'
  $('#feedback').textContent = ''
  daily()
}
controls('#devices',name=>{device=name;cover(name);update()})
period.onchange = update
day.oninput = ()=>{daily();$('#feedback').textContent=''}
$('#first').onclick = ()=>{relative=false;update()}
$('#prev').onclick = ()=>{relative=true;update()}
update()
function shelf() {
  const root = $('#shelf')
  root.replaceChildren()
  if (!saved.size) root.textContent='還沒有收藏，從分析總覽儲存第一份報表。'
  for (const [key,s] of saved) {
    const row=document.createElement('div')
    row.className='bar'
    const a=document.createElement('a')
    a.href='#overview'
    a.textContent = key+'　／　3 月 '+s.day+' 日 ↗'
    a.onclick = ()=>{
      period.value = s.period
      device = s.device
      update()
      cover(device)
      day.value = s.day
      daily()
    }
    const remove = document.createElement('button')
    remove.textContent='移除'
    remove.setAttribute('aria-label','移除 '+key)
    remove.onclick = ()=>{
      saved.delete(key)
      $('#feedback').textContent=''
      shelf()
      const next = $('#shelf a') || $('[data-page=saved] .link')
      next.focus()
    }
    row.append(a,remove)
    root.append(row)
  }
}
$('#pin').onclick = ()=>{
  $('#feedback').textContent = saved.has(label())?'已更新同一份報表。':'報表已儲存。'
  saved.set(label(),{period:period.value,device,day:day.value})
  shelf()
}
shelf()
function fee() {
  const n = Number($('#amount').value)
  $('#events').textContent = n+' 萬筆'
  $('#fee').textContent = n>5?'Scale　／　每月 NT$ '+num((n-5)*120):'Starter　／　免費'
}
$('#amount').oninput = fee
fee()
