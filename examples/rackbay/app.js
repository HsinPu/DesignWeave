'use strict'
const $ = selector => document.querySelector(selector)
// Inlet °C, watts, fan RPM, memory %. The maintenance slot reports no readings.
const samples = [[23,210,3100,44],[24,230,3200,52],[30,378,4800,74],[28,284,4100,69],[26,256,3050,64],[23,212,3200,38],[23,218,3530,46],[25,244,3430,34],[],[26,204,3850,68],[34,453,5800,84],[24,243,3600,46]]
const nodes=samples.map(([temp,w,rpm,ram],i)=>({
  name:(i<6?'A01':'A02')+'-S'+(i%6+1),temp,w,rpm,ram,slot:12-i%6*2,
  state:!temp?'維護':temp>=30?'溫度高':'正常'
}))
const racks = [nodes.slice(0,6),nodes.slice(6)]
const total = items=>items.reduce((s,x)=>s+(x.w||0),0)
let current = 10
$('#bays').innerHTML=racks.map((nodes,r)=>`<div class="cabinet"><h2>A0${r+1}<span>${total(nodes)} W</span></h2>${nodes.map(({name,temp,slot,state},i)=>{
  const colors=!temp?['#dbdaee','#51545c']:temp>=30?['#ffbd89','#943410']:['#8be8bc','#0e605f']
  return `<button class="device" data-idx="${r*6+i}" style="--led:${colors[0]};--heat:${colors[1]}"><i>${slot}U</i><span><b>${name}</b><small>${state}　${temp?temp+'°C':'—'}</small></span><span class="slots" data-temp="${temp?temp+'°':'—'}"></span></button>`
}).join('')}</div>`).join('')
$('#summary').innerHTML=`<small>計入 11 / 12 台</small><strong class="big">${total(nodes)} W</strong><p>9 正常　 2 溫度高　 1 維護</p><a href="#power">查看用電分布 ↗</a>`
$('#unit').innerHTML=nodes.map(({name},i)=>`<option value="${i}">${name}</option>`).join('')
function select(idx){
  current=idx
  $('#unit').value=String(idx)
  for(const b of document.querySelectorAll('.device'))b.setAttribute('aria-pressed',+b.dataset.idx===idx)
  const {name,state,temp,w,rpm,ram,slot}=nodes[idx]
  const id=`<small>${slot-1}–${slot}U　 /　${state}</small><h2>${name}</h2>`
  $('#selected').innerHTML=id+`<p>${temp?temp+'°C　'+w+' W　'+rpm+' rpm':'維護中・暫無讀值'}</p><a class="cta" href="#unit">設備詳情 →</a>`
  $('#readings').innerHTML=id+'<div class="spec">'+['進氣溫度','用電','風扇轉速','RAM'].map((n,j)=>`<div>${n}<b>${temp?[temp+' °C',w+' W',rpm+' rpm',ram+'%'][j]:'—'}</b></div>`).join('')+'</div><p>此示範將進氣溫度達 30°C 的設備標示為溫度高。</p>'
}
$('#unit').onchange=e=>select(+e.target.value)
$('#bays').onclick=e=>{
  const el=e.target.closest('button')
  if(el){select(+el.dataset.idx);location.hash='unit'}
}
$('#heat').onclick=e=>e.currentTarget.setAttribute('aria-pressed',$('#bays').classList.toggle('thermal'))
function power(){
  const value=w=>+$('#scale').value===1?w+' W':(w/1000).toFixed(3)+' kW'
  $('#power').innerHTML=racks.map((items,i)=>`<h2>A0${i+1}　${value(total(items))}</h2>`+items.map(({name,w})=>`<div class="watts">${name}<i style="width:${(w||0)/5}%"></i>${w?value(w):'—'}</div>`).join('')).join('')
}
$('#scale').onchange=power
const tasks=nodes.filter(n=>n.state!=='正常')
$('#checks').innerHTML=tasks.map(n=>`<label><input type="checkbox">${n.name}　${n.temp?'記錄進氣 '+n.temp+'°C 並登記複查':'核對維護時段'}</label>`).join('')
function update(){
  $('#done').textContent='已記錄 '+document.querySelectorAll('#checks :checked').length+' / '+tasks.length+' 項'
}
$('#checks').onchange=update
$('#clear').onclick=()=>{for(const c of document.querySelectorAll('#checks input'))c.checked=false;update()}
select(current)
power()
update()
