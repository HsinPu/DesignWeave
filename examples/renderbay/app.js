'use strict'
const $ = selector => document.querySelector(selector)
const titles=['Knot / 結','Plush / 絨','Mint / 晶','Fold / 摺']
let items,events
const labels=['等待中','渲染中','已暫停','已完成']
const colors=['#e4e7f0','#dbe5ff','#ffebc2','#d2f6de']
function add(text){events.unshift(text);events=events.slice(0,5)}
function assign(){
  for(const station of ['Bay-A','Bay-B']){
    if(items.some(job=>job.station===station))continue
    const next=items.find(job=>!job.state)
    if(next){
      next.state=1
      next.station=station
      add(station+' 接手 '+titles[next.id])
    }
  }
}
function reset(){
  events=['Bay-A 處理 Knot','Plush 已暫停','Fold 已完成']
  items=[
    {id:0,count:80,total:120,state:1,station:'Bay-A'},
    {id:1,count:36,total:80,state:2},
    {id:2,count:0,total:100,state:0},
    {id:3,count:60,total:60,state:3}
  ]
  render()
}
function frames(){
  const j=items[$('#project').value]
  $('#caption').textContent=titles[j.id]+'　'+j.count+' / '+j.total+' 格'
  $('#pixels').innerHTML=Array.from({length:j.total},(_,i)=>`<i class="${i<j.count?'ok':''}" title="Frame ${i+1}"></i>`).join('')
}
function render(){
  const card=j=>`<article class="panel project">
    <div class="plate ${'abcd'[j.id]}" role="img" aria-label="${titles[j.id]}"></div>
    <div class="meta"><h2>${titles[j.id]}</h2><b style="--t:${colors[j.state]}">${labels[j.state]}</b></div>
    <div class="meta"><span>${j.count} / ${j.total} frames</span><strong>${Math.round(j.count/j.total*100)}%</strong></div>
    <div class="progress"><i style="width:${j.count/j.total*100}%"></i></div>
    <div class="row"><a data-open="${j.id}" href="#frames">影格分布 ↗</a>${j.state===3?'<small>已完成</small>':`<button data-job="${j.id}">${['分派','暫停','恢復'][j.state]}</button>`}</div></article>`
  $('#jobs').innerHTML=items.map(card).join('')
  const done=items.filter(j=>j.state===3)
  $('#finished').innerHTML=done.map(card).join('')
  $('#total').textContent=done.length+' / 4 個專案'
  $('#farm').innerHTML=$('#allocation').innerHTML=['Bay-A','Bay-B'].map(station=>{
    const j=items.find(j=>j.station===station)
    return `<div class="machine"><b>${station}</b><span>${j?titles[j.id]+' · 剩 '+(j.total-j.count)+' 格':'閒置'}</span></div>`
  }).join('')
  $('#events').innerHTML=events.map(t=>`<li>${t}</li>`).join('')
  $('#advance').disabled=!items.some(j=>j.state===1||!j.state)
  frames()
}
$('#project').innerHTML=titles.map((n,i)=>`<option value="${i}">${n}</option>`).join('')
$('#project').onchange=frames
document.addEventListener('click',e=>{
  const link=e.target.closest('[data-open]')
  if(link){$('#project').value=link.dataset.open;frames()}
  const b=e.target.closest('[data-job]')
  if(!b)return
  const job=items[b.dataset.job]
  if(job.state===1){
    delete job.station
    job.state=2
    add('暫停 '+titles[job.id])
  }else{
    if(!job.state&&items.filter(j=>j.station).length===2)add('兩台忙碌中，請等待空位。')
    else add(titles[job.id]+' 重新排隊')
    job.state=0
  }
  assign()
  render()
})
$('#advance').onclick=()=>{
  assign()
  for(const j of items.filter(j=>j.state===1)){
    j.count=Math.min(j.total,j.count+20)
    if(j.count===j.total){
      j.state=3
      delete j.station
      add(titles[j.id]+' 已完成')
    }
  }
  assign()
  render()
}
$('#reset').onclick=reset
reset()
