'use strict'
const $ = selector => document.querySelector(selector)
const hues=['#ff6a8b','#ffaa4e','#5af8fc','#408cff','#ea80ff','#ae72ff']
const scenes=[['城市入夜',[95,35,90,77,100,95]],['琥珀獨白',[73,96,12,0,0,22]],['水藍尾聲',[0,0,92,98,30,66]]]
let selected=0,levels=[...scenes[0][1]],dark=false
function update(){
  const power=dark?0:+$('#master').value
  $('#level').textContent=power+'%'
  $('#live').textContent=dark?'BLACKOUT':selected<0?'MANUAL':scenes[selected][0]
  $('#dark').setAttribute('aria-pressed',dark)
  document.querySelectorAll('[data-lamp]').forEach((lamp,i)=>{
    lamp.style.fill=hues[i]
    lamp.style.opacity=power*levels[i]/10000
    const f=$('#faders').children[i]
    f.querySelector('input').value=levels[i]
    f.querySelector('output').textContent=levels[i]+'%'
  })
  $('#fixtures').innerHTML=hues.map((c,i)=>`<div class="item"><i style="background:${c}"></i><b>CH 0${i+1} · ${['粉','琥珀','青','藍','桃紫','紫'][i]}</b>實際輸出 ${Math.round(levels[i]*power/100)}%</div>`).join('')
  $('#onair').textContent='目前場景　'+$('#live').textContent
  $('#go').disabled=selected===scenes.length-1
  $('#back').disabled=selected<=0
}
function list(){
  const tile=([name,v],i)=>`<button class="scene" data-scene="${i}">0${i+1}　${name}<span class="swatch">${v.map((n,k)=>`<i style="background:${hues[k]};opacity:${n/100}"></i>`).join('')}</span></button>`
  $('#quick').innerHTML=scenes.slice(0,4).map(tile).join('')
  $('#presets').innerHTML=scenes.map(tile).join('')
  $('#sequence').innerHTML=scenes.map(([n],i)=>`<div class="item"><b>${i+1}　${n}</b><button data-scene="${i}">切至此場</button></div>`).join('')
  $('#save').disabled=scenes.length>=8
}
function change(i){
  selected=i
  levels=[...scenes[i][1]]
  dark=false
  $('#status').textContent=''
  update()
}
$('#faders').innerHTML=hues.map((c,i)=>`<label style="--hue:${c}"><b>CH 0${i+1}</b><input data-fader="${i}" type="range" aria-label="通道 ${i+1} 亮度"><output></output></label>`).join('')
$('#faders').oninput=e=>{
  selected=-1
  levels[+e.target.dataset.fader]=+e.target.value
  $('#status').textContent=''
  update()
}
$('#master').oninput=update
$('#dark').onclick=()=>{dark=!dark;update()}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-scene]')
  if(!b)return
  change(+b.dataset.scene)
  if(b.closest('#presets'))location.hash='home'
})
$('#save').onclick=()=>{
  const name='自訂 '+(scenes.length-2)
  scenes.push([name,[...levels]])
  selected=scenes.length-1
  list()
  update()
  $('#status').textContent='已存下六軌設定 · '+name
}
$('#back').onclick=()=>change(selected-1)
$('#go').onclick=()=>change(selected+1)
list()
update()
