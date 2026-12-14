'use strict'
const $ = selector => document.querySelector(selector)
const nodes=[
  ['gpu-a01',94,21,78,3],['gpu-a02',71,18,64,1],['gpu-a03',46,12,55,0],['gpu-a04',92,20,76,2],
  ['gpu-b01',32,8,48,0],['gpu-b02',85,16,72,1],['gpu-b03',null,null,null,0],['gpu-b04',61,15,59,0]
]
const initial=[
  ['STATUS','gpu-b03 未回報，讀值暫缺'],['LOAD','gpu-a01 使用率 94%'],['QUEUE','gpu-a04 等待 2 項'],
  ['LOAD','gpu-a04 使用率 92%'],['QUEUE','gpu-a02 等待 1 項']
]
let jobs,events,pool,paused,high=false,busy=false
const tint=v=>v>=90?'#ffcf67':'#a9ee76'
const bar=(name,v,unit,pct)=>`<div class="meter">${name}<i style="--t:${tint(pct)};--fill:${pct||0}%"></i><b>${v===null?'—':v+unit}</b></div>`
const state=i=>nodes[i][1]===null?'離線':paused.has(i)?'暫停接單':'在線'
function render(){
  const live=nodes.filter(n=>n[1]!==null)
  const sum=j=>live.reduce((s,n)=>s+n[j],0)
  const stats=[['ONLINE',live.length+' / 8'],['UTIL AVG',Math.round(sum(1)/live.length)+'%'],['VRAM USED',sum(2)+' GB'],['WAITING',jobs.reduce((a,b)=>a+b)+pool]]
  $('#counters').innerHTML=stats.map(([name,v])=>`<div>${name}<strong>${v}</strong></div>`).join('')
  $('#board').innerHTML=nodes.map(([name,util,mem,temp],i)=>high&&util<90||busy&&!jobs[i]?'':`<a href="#gpu" class="node" data-server="${i}" style="--t:${util===null?'#ff9588':tint(util)}">
    <div class="row"><strong>${name}</strong><small>${state(i)}　${temp?temp+'°C':'—'}　Q:${jobs[i]}</small></div>
    ${bar('UTIL',util,'%',util)}${bar('VRAM',mem,' GB',mem/24*100)}</a>`).join('')||'<p>沒有符合的主機，請解除篩選。</p>'
  $('#waiting').textContent='共用佇列　'+pool+' 項待分派'
  $('#dispatch').innerHTML=nodes.map(([name,util],i)=>`<div class="row job"><b>${name}　${state(i)} · ${jobs[i]} 項等待</b>${util===null?'':`<button data-toggle="${i}">${paused.has(i)?'恢復接單':'暫停接單'}</button><button data-pull="${i}" ${!pool||paused.has(i)?'disabled':''}>領取一項</button>`}</div>`).join('')
  detail()
  log()
}
function detail(){
  const i=+$('#host').value
  const [name,util,mem,temp]=nodes[i]
  $('#details').innerHTML=`<article class="panel"><h2>${name}　${state(i)}</h2>${bar('UTIL',util,'%',util)}${bar('VRAM',mem,' GB',mem/24*100)}<p>單卡 24 GB　/　${temp?temp+' °C':'最後回報 21:47'}</p></article><article class="panel"><h2>等待 ${jobs[i]} 項</h2>${util===null?'主機無回應，不能分派工作。':`可用記憶體 ${24-mem} GB<p>${paused.has(i)?'已暫停接單':'已開放接單'}</p>`}</article>`
}
function log(){
  const line=([type,text],i)=>`<div class="event"><small>#${String(events.length-i).padStart(3,'0')}</small><b>${type}</b><p>${text}</p></div>`
  $('#records').innerHTML=events.map((e,i)=>!$('#type').value||e[0]===$('#type').value?line(e,i):'').join('')
  $('#feed').innerHTML=events.slice(0,5).map(line).join('')
}
$('#dispatch').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const i=+(b.dataset.toggle??b.dataset.pull)
  let msg=nodes[i][0]+' '
  if(b.hasAttribute('data-pull')){
    if(!pool||paused.has(i))return
    jobs[i]++;pool--;msg+='領取 1 項'
  }else if(paused.delete(i))msg+='恢復接單'
  else{paused.add(i);pool+=jobs[i];msg+='移回 '+jobs[i]+' 項';jobs[i]=0}
  events.unshift(['QUEUE',msg])
  $('#status').textContent=msg
  render()
  $(`[data-toggle="${i}"]`).focus({preventScroll:true})
}
$('#host').innerHTML=nodes.map(([n],i)=>`<option value="${i}">${n}</option>`).join('')
$('#board').onclick=e=>{
  const a=e.target.closest('a')
  if(a){$('#host').value=a.dataset.server;detail()}
}
$('#hot').onclick=e=>{high=!high;e.target.setAttribute('aria-pressed',high);render()}
$('#queue').onclick=e=>{busy=!busy;e.target.setAttribute('aria-pressed',busy);render()}
$('#type').onchange=log
$('#host').onchange=detail
function reset(){
  jobs=nodes.map(n=>n[4]);pool=0;events=[...initial];paused=new Set()
  $('#status').textContent=''
  render()
}
$('#reset').onclick=reset
reset()
