'use strict'
const $ = selector => document.querySelector(selector)
const data=[
  ['L-08','空間全景',8,96,'短焦廣角收納較多環境細節，適合空間記錄。'],
  ['L-16','工作桌面',16,54,'從桌面上方記錄操作，畫面集中在雙手可及的範圍。'],
  ['L-35','近距細節',35,23,'記錄材料紋理、物件邊緣與精細表面。']
]
let spread=true
$('#expand').onclick=e=>{
  spread=!spread
  for(const lens of document.querySelectorAll('[data-layer]')){
    lens.setAttribute('transform',`translate(${(lens.dataset.layer-2)*(spread?90:25)} 0)`)
  }
  e.target.setAttribute('aria-pressed',spread)
  e.target.textContent=spread?'合併鏡片 −':'展開鏡片 ＋'
}
function choose(i){
  const [model,use,length,angle,detail]=data[i]
  $('#sku').value=i
  $('#model').textContent=model+'　'+use
  $('#spec').innerHTML=`<h2>${model}</h2><p>${detail}</p>`
  $('#table').innerHTML=[['焦距',length+' mm'],['水平視角',angle+'°'],['應用',use],['系列','L Series']].map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')
  for(const b of $('#modes').children)b.setAttribute('aria-pressed',+b.dataset.id===i)
  $('#note').textContent=model+'　×　'+$('#count').value+' 組'
}
$('#products').innerHTML=data.map(([m,use,len],i)=>`<a data-id="${i}" href="#sheet"><h3>${m} ↗</h3><span>${use}　／　${len} mm</span></a>`).join('')
$('#modes').innerHTML=data.map((d,i)=>`<button data-id="${i}">${d[1]}</button>`).join('')
$('#sku').innerHTML=data.map(([m],i)=>`<option value="${i}">${m}</option>`).join('')
$('#sku').onchange=$('#count').onchange=()=>choose(+$('#sku').value)
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-id]')
  if(b)choose(+b.dataset.id)
})
choose(0)
