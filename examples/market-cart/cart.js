const $ = s=>document.querySelector(s)
const products=[{id:'cup',name:'赤土線紋杯',price:680,limit:3,count:1},
  {id:'bowl',name:'青灰淺缽',price:920,limit:2,count:1}]
const cash=value=>'NT$ '+value.toLocaleString('en-US')
let phase=0
const picker=$('#delivery')
const next=$('#next')
function render(){
  let quantity=0, amount=0
  for(const item of products){
    const group=$('[data-id='+item.id+']')
    group.querySelector('output').value=item.count
    group.querySelectorAll('button').forEach((btn,i)=>{
      btn.disabled=phase!==0 || (!i && item.count===0)
    })
    quantity+=item.count
    amount+=item.price*item.count
    $('#'+item.id+'-price').textContent=cash(item.price*item.count)
  }
  const fee=quantity?Number(picker.value):0
  $('#units').textContent='（'+quantity+' 件）'
  $('#subtotal').textContent=cash(amount)
  $('#fee').textContent=cash(fee)
  $('#total').textContent=cash(amount+fee)
  $('h1').textContent=['購物袋','核對訂單','模擬訂單完成'][phase]
  next.disabled=!quantity
  picker.disabled=phase!==0
  $('#back').hidden=phase!==1
  next.textContent=['核對訂單　→','確認模擬下單','重新體驗'][phase]
  $('#review').textContent=phase?picker.selectedOptions[0].text+' · '+quantity+' 件 · '+cash(amount+fee):''
}
for(const item of products){
  const group=$('[data-id='+item.id+']')
  const [minus,plus]=group.querySelectorAll('button')
  function adjust(n){
    if(item.count+n>item.limit){
      $('#feedback').textContent=item.name+'僅剩 '+item.limit+' 件，已保留原數量。'
      return
    }
    item.count+=n
    render()
    if(!item.count)plus.focus()
    $('#feedback').textContent=next.disabled?'購物袋是空的，請先增加一件商品。':item.name+'已調整為 '+item.count+' 件。'
  }
  minus.onclick=()=>adjust(-1)
  plus.onclick=()=>adjust(1)
}
picker.onchange=()=>{ $('#feedback').textContent=''; render() }
function shift(step){
  phase=step
  $('#feedback').textContent=''
  render()
  if(phase===0)picker.focus()
  else $('h1').focus()
}
next.onclick=()=>{
  if(phase===2){
    products.forEach(p=>p.count=1)
    picker.selectedIndex=0
  }
  shift((phase+1)%3)
}
$('#back').onclick=()=>shift(0)
render()
