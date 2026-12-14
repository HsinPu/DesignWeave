'use strict'
const $ = selector => document.querySelector(selector)
const names=["雨夜公車","街口","一封信","回到海邊"]
const presets=[[100,100,100,0],[94,120,105,16],[110,91,82,-8],[97,126,0,0]]
const titles=['原始','午夜藍','底片暖調','黑白']
const values=names.map(()=>[...presets[0]])
const saved=[]
let index=0
const filter=([light,contrast,saturation,hue])=>`brightness(${light}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hue}deg)`
const nameOf=v=>titles[presets.findIndex(x=>String(x)===String(v))]||'自訂'
$('#sliders').innerHTML=['亮度','對比','飽和度','色相'].map((n,j)=>`<label>${n}<output></output><input type="range" min="${[50,50,0,-90][j]}" max="${j===3?90:180}" data-param="${j}"></label>`).join('')
function compare(){
  const x=+$('#wipe').value
  $('#ratio').textContent=100-x+'%'
  $('#after').style.clipPath=`inset(0 0 0 ${x}%)`
  $('#divider').style.left=x+'%'
}
function render(){
  const current=values[index]
  const className='plate '+'abcd'[index]
  for(const id of ['#preview','#after','#raw'])$(id).className=className
  $('#preview').style.filter=$('#after').style.filter=filter(current)
  $('#preview').setAttribute('aria-label',names[index]+' / '+nameOf(current))
  $('#shot').textContent='0'+(index+1)+'　'+names[index]
  $('#preset').value=nameOf(current)
  for(const b of $('.wheels').children)b.setAttribute('aria-pressed',+b.dataset.tone===$('#preset').selectedIndex)
  for(const b of $('#clips').children){
    b.setAttribute('aria-pressed',+b.dataset.clip===index)
    b.firstElementChild.style.filter=filter(values[b.dataset.clip])
  }
  for(const slider of document.querySelectorAll('[data-param]')){
    slider.value=current[slider.dataset.param]
    slider.previousElementSibling.textContent=slider.value+(slider.dataset.param==='3'?'°':'%')
  }
  $('#saved').textContent=$('#copy').textContent=''
}
function pick(i){index=i;render()}
$('#clips').onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.clip)}
$('#preset').onchange=e=>{values[index]=[...presets[e.target.selectedIndex]];render()}
$('.wheels').onclick=e=>{
  const b=e.target.closest('button')
  if(b){values[index]=[...presets[b.dataset.tone]];render()}
}
$('#sliders').oninput=e=>{values[index][e.target.dataset.param]=+e.target.value;render()}
$('#reset').onclick=()=>{values[index]=[...presets[0]];render()}
$('#store').onclick=()=>{
  const v=values[index]
  if(!saved.some(s=>String(s)===String(v)))saved.push([...v])
  $('#saved').textContent='已收藏 '+saved.length+' 組色調'
}
function grid(){
  const tile=(v,i,n,slot)=>`<button data-key="${i}"><span class="plate ${'abcd'[slot]}" style="filter:${filter(v)}"></span>${n}</button>`
  $('#grid').innerHTML=values.map((v,i)=>tile(v,i,names[i]+' · '+nameOf(v),i)).join('')
  $('#library').innerHTML=[...presets,...saved].map((v,i)=>tile(v,i,titles[i]||'收藏 '+(i-3),index)).join('')
}
$('#apply').onclick=()=>{
  const source=values[index]
  values.forEach((_,i)=>{values[i]=[...source]})
  render()
  grid()
  $('#copy').textContent='已套用至全部 4 個鏡頭'
}
$('#grid').onclick=e=>{
  const b=e.target.closest('button')
  if(b){pick(+b.dataset.key);location.hash='home'}
}
$('#library').onclick=e=>{
  const b=e.target.closest('button')
  if(b){values[index]=[...[...presets,...saved][b.dataset.key]];render();location.hash='home'}
}
$('#wipe').oninput=compare
document.addEventListener('siteview',()=>{compare();grid()})
render()
