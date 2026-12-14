'use strict'
const $ = selector => document.querySelector(selector)
const sections=[
  ['河面上的曲線','從上游望向兩座塔，視線沿主纜走向水面。河畔空地是觀察整體輪廓的第一站。','translate(-400 0)'],
  ['橋面上的節奏','欄杆、吊索和腳下的鋪面隨步伐交錯。從中央往回看，橋面像一條拉長的城市街道。','translate(-555 -222) scale(1.35)'],
  ['岸邊的停留','步道轉彎處保留一塊空地，能回頭看一眼剛走過的橋。我們會在這裡交換沿途的速寫。','translate(10 -127)']
]
const dates=[['12.18　09:30',2],['12.19　14:00',3],['12.20　09:30',0]]
let slot=0,topic=0
const copy=$('.drawing svg > g').cloneNode(true)
copy.querySelector('#annotations').remove()
$('#detail').append(copy)
function chapter(i){
  topic=i
  const [name,story,transform]=sections[i]
  $('#name').textContent=name
  $('#story').textContent=story
  $('#detail').setAttribute('transform',transform)
  for(const b of $('#parts').children)b.setAttribute('aria-pressed',b===$('#parts').children[i])
}
$('#parts').onclick=e=>{if(e.target.matches('button'))chapter([...$('#parts').children].indexOf(e.target))}
$('#layer').onclick=e=>{
  const show=e.target.getAttribute('aria-pressed')!=='true'
  $('#annotations').style.display=show?'':'none'
  e.target.setAttribute('aria-pressed',show)
  e.target.textContent=show?'隱藏圖註 −':'顯示圖註 ＋'
}
$('#slots').innerHTML=dates.map(([date,n],i)=>`<button data-i="${i}" ${n?'':'disabled'}>${date}<b>${n?'剩 '+n+' 位':'額滿'}</b></button>`).join('')
function seats(){
  for(const b of $('#slots').children)b.setAttribute('aria-pressed',+b.dataset.i===slot)
  $('#make').disabled=+$('#size').value>dates[slot][1]
  $('#status').textContent=$('#make').disabled?'名額不足，請改選其他場次。':'主題　'+sections[topic][0]
}
$('#slots').onclick=e=>{
  const b=e.target.closest('button')
  if(b){slot=+b.dataset.i;seats()}
}
$('#size').onchange=seats
$('#make').onclick=()=>{
  $('#title').textContent=dates[slot][0]+'　／　'+$('#size').value+' 人'
  $('#note').textContent=sections[topic][0]+' · 研究所一樓集合。示範參觀證不具入場效力。'
  $('[data-print]').hidden=false
  location.hash='pass'
}
document.addEventListener('siteview',seats)
chapter(0)
