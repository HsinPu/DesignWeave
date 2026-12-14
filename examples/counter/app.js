'use strict'
const $ = selector => document.querySelector(selector)
const products=[['原味可頌',70],['黑糖肉桂捲',85],['鄉村酸種',130],['巧克力酥',95]]
const amounts=[1,1,0,0]
const sales=[]
const price=n=>'NT$ '+n.toLocaleString('en-US')
const due=()=>products.reduce((s,[,p],i)=>s+p*amounts[i],0)+($('#bag').checked?5:0)
const qty=()=>amounts.reduce((s,n)=>s+n,0)
function balance(){
  const cash=$('#paid').valueAsNumber
  const ok=Number.isInteger(cash)&&cash>=0&&cash<=99999
  const diff=cash-due()
  $('#confirm').disabled=!ok||diff<0||!qty()
  $('#balance').textContent=!qty()?'請先加入商品。':!ok?'請輸入五位數以內的整數。':diff<0?'尚差 '+price(-diff):'找零 '+price(diff)
}
function render(){
  $('#items').innerHTML=amounts.map((n,i)=>n?`<div class="item"><b>${products[i][0]}</b><div class="row">
    <button data-add="-1" data-i="${i}" aria-label="減少${products[i][0]}">−</button>${n}
    <button data-add="1" data-i="${i}" aria-label="增加${products[i][0]}" ${n>=9?'disabled':''}>+</button>
    <span>${price(products[i][1]*n)}</span></div></div>`:'').join('')||'<p>點選左方或上方品項開始點餐。</p>'
  $('#bread').innerHTML=products.map(([name,p],i)=>`<button data-add="1" data-i="${i}" ${amounts[i]>=9?'disabled':''}><span class="plate ${'abcd'[i]}"></span><b>${name}<em>$${p} ＋</em></b></button>`).join('')
  $('#bag').disabled=$('#empty').disabled=$('#bill').disabled=!qty()
  if(!qty())$('#bag').checked=false
  $('#ticket').textContent='訂單 #'+(101+sales.length)
  $('#amt').textContent=$('#due').textContent=price(due())
  $('#summary').textContent=qty()+' 件烘焙品'+($('#bag').checked?' · 含紙袋':'')
  $('#paid').value=''
  balance()
  $('#balance').textContent=qty()?'請輸入收到的現金。':'請先加入商品。'
  $('#printout').innerHTML=sales.at(-1)?.receipt||'<p>尚無交易紀錄。</p>'
  $('#report').innerHTML=`<p>${sales.length} 筆交易<b>${price(sales.reduce((s,v)=>s+v.total,0))}</b></p>`+products.map(([n],i)=>`<p>${n}<b>${sales.reduce((s,v)=>s+v.items[i],0)} 件</b></p>`).join('')
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-add]')
  if(!b)return
  amounts[+b.dataset.i]+=+b.dataset.add
  render()
})
$('#bag').onchange=render
$('#empty').onclick=()=>{amounts.fill(0);render()}
$('#bill').onclick=()=>{location.hash='cash'}
$('#keys').onclick=e=>{
  if(!e.target.matches('button'))return
  $('#paid').value=Number(e.target.textContent)||due()
  balance()
}
$('#paid').oninput=balance
$('#confirm').onclick=()=>{
  if($('#confirm').disabled)return
  const paid=$('#paid').valueAsNumber
  const rows=amounts.map((n,i)=>n?`<p>${products[i][0]} × ${n}<b>${price(n*products[i][1])}</b></p>`:'').join('')
  const receipt=`<p>#${101+sales.length}</p>${rows}${$('#bag').checked?'<p>紙袋 × 1<b>NT$ 5</b></p>':''}<hr><p>總計<b>${price(due())}</b></p><p>實收 ${price(paid)}<b>找零 ${price(paid-due())}</b></p>`
  sales.push({items:[...amounts],total:due(),receipt})
  amounts.fill(0)
  render()
  location.hash='receipt'
}
render()
