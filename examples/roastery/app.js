'use strict'
const $ = selector => document.querySelector(selector)
const coffee=[
  ['晨霧','杏桃與蜂蜜','淺焙配方，帶一點白花氣息，建議從單品手沖開始。'],
  ['街燈','榛果與牛奶巧克力','中焙的圓潤甜感適合每日義式，也方便搭配鮮奶。'],
  ['黑夜','黑糖與烤堅果','較深的烘焙，搭配冰塊仍有厚實尾韻。']
]
let selected=0
function choose(i){
  selected=i
  const [name,taste,desc]=coffee[i]
  $('#coffee').textContent=name+'配方'
  $('#tasting').textContent=taste
  $('#desc').textContent=desc
  for(const b of $('#blends').children)b.setAttribute('aria-pressed',+b.dataset.blend===i)
}
$('#blends').innerHTML=coffee.map(([n],i)=>`<button data-blend="${i}">${n}</button>`).join('')
$('#blends').onclick=e=>{if(e.target.matches('button'))choose(+e.target.dataset.blend)}
function compute(){
  const cups=$('#cups').valueAsNumber
  const grams=+$('#grams').value
  const days=+$('#days').value
  const valid=Number.isInteger(cups)&&cups>0&&cups<=1000
  const kg=cups*days*grams/1000
  $('#make').disabled=!valid
  $('#need').textContent=valid?`每週 ${kg} kg　／　整包 ${Math.ceil(kg)} 包`:'每日杯數請填 1 至 1,000 的整數。'
  return {cups,grams,days,kg,valid}
}
$('#cups').oninput=$('#days').onchange=$('#grams').onchange=compute
$('#make').onclick=()=>{
  const {cups,days,grams,kg,valid}=compute()
  if(!valid)return
  $('#order').innerHTML=`<h2>${coffee[selected][0]}配方 · ${Math.ceil(kg)} 包</h2><p>每日 ${cups} 杯 × ${days} 天 × 每杯 ${grams} g ＝ ${kg} kg</p>`
  $('[data-print]').hidden=false
  location.hash='sheet'
}
choose(0)
compute()
