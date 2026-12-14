'use strict'
const $ = selector => document.querySelector(selector)
const materials=[
  ['青檸碎石','#a9c466','淺綠底色配紅黃藍小碎片，靈感來自果汁店的糖粒。'],
  ['杏桃汽泡','#f29854','暖色系的粒狀花紋，帶一點焦糖紅。'],
  ['藍調積木','#2150bb','深藍混入霧白與金色，像夜裡的小窗。']
]
const tray=new Set()
let current=0
const title=i=>'0'+(i+1)+'　'+materials[i][0]
function render(){
  $('#color').textContent=title(current)
  $('#hero').className='plate '+'abc'[current]
  $('#hero').setAttribute('aria-label',materials[current][0])
  for(const dot of $('#dots').children)dot.setAttribute('aria-pressed',+dot.dataset.index===current)
  $('#stock').innerHTML=[current,...[0,1,2].filter(i=>i!==current)].map(i=>`<article><div class="plate ${'abc'[i]}"></div><h2>${title(i)}</h2><p>${materials[i][2]}</p><button data-add="${i}" class="alt" aria-pressed="${tray.has(i)}">${tray.has(i)?'已選取 · 取消':'加入樣盒 ＋'}</button></article>`).join('')
  $('#badge').textContent='樣盒　'+tray.size
  $('#count').textContent='已選 '+tray.size+' 款'
  $('#tray').innerHTML=[...tray].map(i=>`<div class="row"><div class="plate ${'abc'[i]}"></div><b>${title(i)}</b><button data-add="${i}">移除</button></div>`).join('')||'<p>樣盒是空的，先到樣板牆挑選顏色。</p>'
}
$('#dots').innerHTML=materials.map(([n,c],i)=>`<button aria-label="${n}" data-index="${i}" style="--t:${c}"></button>`).join('')
$('#dots').onclick=e=>{if(e.target.matches('button')){current=+e.target.dataset.index;render()}}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-add]')
  if(!b)return
  const i=+b.dataset.add
  const parent=b.closest('[data-page]')
  if(!tray.delete(i))tray.add(i)
  render()
  parent.querySelector(`[data-add="${i}"]`)?.focus({preventScroll:true})
})
render()
