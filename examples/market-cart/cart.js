const $ = s=>document.querySelector(s)
const products=[{id:'cup',name:'赤土線紋杯',price:680,limit:3,count:0},
  {id:'bowl',name:'青灰淺缽',price:920,limit:2,count:0},
  {id:'dish',name:'米釉圓盤',price:760,limit:4,count:0}]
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
  $('#qty').textContent=phase===2?'0':String(quantity)
  for (const item of products) {
    const article=$('[data-id='+item.id+']').closest('article')
    article.hidden=!item.count && (quantity>0 || item.id==='dish')
  }
  $('#units').textContent='（'+quantity+' 件）'
  $('#subtotal').textContent=cash(amount)
  $('#fee').textContent=cash(fee)
  $('#total').textContent=cash(amount+fee)
  $('h1').textContent=['購物袋','核對訂單','模擬訂單完成'][phase]
  next.disabled=!quantity
  $('#empty-cart').hidden=!!quantity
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
    if(!item.count)(group.closest('article').hidden?picker:plus).focus()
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
    products.forEach(p=>p.count=0)
    location.hash='shop'
    picker.selectedIndex=0
  }
  shift((phase+1)%3)
}
$('#back').onclick=()=>shift(0)
render()

const descriptions=[
  ['a','磚紅　／　280 ml','留給早餐的熱茶。杯口微微向外撇，拇指剛好停在把手的彎角。'],
  ['c','草木灰釉　／　16 cm','寬口和淺弧讓拌菜容易翻動。窯裡沉下來的釉色，在缽底留了一圈深綠。'],
  ['b','燕麥白　／　22 cm','平緩的盤面盛得下一整片吐司，邊緣微微隆起，留住一點果醬。']
]
function add(ids, feedback) {
  const selected=products.filter(p=>ids.includes(p.id))
  const over=selected.find(p=>p.count>=p.limit && phase!==2)
  if (over) {
    feedback.textContent=over.name+'已達可選上限，請先至購物袋調整。'
    return
  }
  if (phase===2) products.forEach(p=>p.count=0)
  phase=0
  selected.forEach(p=>p.count++)
  $('#feedback').textContent='已加入'+selected.map(p=>p.name).join('、')+'。'
  feedback.textContent=''
  render()
  location.hash='basket'
}
products.forEach((item,i)=>{
  const [frame,spec,description]=descriptions[i]
  const view=document.createElement('section')
  view.className='opening item'
  view.dataset.page=item.id
  view.dataset.title=item.name
  view.hidden=true
  view.innerHTML='<div class="plate '+frame+'" role="img" aria-label="'+item.name+'"></div><div><small>0'+(i+1)+'　/　'+spec+'</small>'+
    '<h2>'+item.name+'</h2><b>'+cash(item.price)+'</b><p>'+description+'</p><small>本批限量 '+item.limit+' 件</small><br>'+
    '<button data-add="'+item.id+'">加入購物袋 ＋</button><p role="status"></p><a class="line" href="#care">保養與取貨　↗</a>'+
    '<a class="line" href="#shop">← 返回器物清單</a></div>'
  view.querySelector('button').onclick=()=>add([item.id],view.querySelector('[role=status]'))
  $('#products').append(view)
})
$('#bundle').onclick=()=>add(['cup','bowl'],$('#outcome'))
document.addEventListener('siteview',()=>{
  $('#outcome').textContent=''
  for(const p of document.querySelectorAll('.item [role=status]')) p.textContent=''
})
