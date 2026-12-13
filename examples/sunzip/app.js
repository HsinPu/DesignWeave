const $ = selector => document.querySelector(selector)
const prices = { 6: 330, 12: 600 }
const bag = new Map()
let size = 6
const money = n => 'NT$ ' + n.toLocaleString('en-US')
$('#story').onclick = () => $('#tasting').showModal()
for (const button of document.querySelectorAll('.close, #back')) {
  button.onclick = () => button.closest('dialog').close()
}
for (const button of document.querySelectorAll('[data-pack]')) {
  button.onclick = () => {
    size = Number(button.dataset.pack)
    for (const other of document.querySelectorAll('[data-pack]')) {
      other.setAttribute('aria-pressed', String(other === button))
    }
    $('#price').textContent = money(prices[size])
  }
}
function renderBag() {
  let total = 0
  let boxes = 0
  $('#items').replaceChildren()
  for (const [pack, quantity] of bag) {
    const line = document.createElement('div')
    const label = document.createElement('span')
    label.textContent = '甜橙 ' + pack + ' 罐裝 × ' + quantity
    const cost = quantity * prices[pack]
    const price = document.createElement('strong')
    price.textContent = money(cost)
    const remove = document.createElement('button')
    remove.textContent = '移除'
    remove.setAttribute('aria-label', '移除 ' + pack + ' 罐裝')
    remove.onclick = () => {
      bag.delete(pack)
      renderBag()
      const next = $('#items button') || $('#back')
      next.focus()
    }
    line.append(label, price, remove)
    $('#items').append(line)
    total += cost
    boxes += quantity
  }
  $('#count').textContent = String(boxes)
  $('#checkout-link').hidden = !boxes
  checkout(total)
  $('#bill').textContent = boxes ? '共 ' + boxes + ' 箱，合計 ' + money(total) : '購物袋還是空的。'
}
$('#cart').onclick = () => {
  renderBag()
  $('#bag').showModal()
}
$('#add').onclick = () => {
  bag.set(size, (bag.get(size) || 0) + 1)
  renderBag()
  $('#bag').showModal()
}

const recipes = [
  ['橙光氣泡','a','柳橙切片','把切片輕壓在杯壁，加滿冰塊，沿杯緣慢慢倒入氣泡飲。'],
  ['香草漂浮','b','香草冰淇淋','先倒氣泡飲，保留三分之一的空間。放上香草冰淇淋，等泡沫冒上來。'],
  ['橙香濃縮','c','濃縮咖啡','在玻璃杯裡先放冰塊，再倒氣泡飲。將放涼的咖啡沿湯匙背緩緩倒下。']
]
let flavor=0
function mix() {
  const [name,frame,extra,method]=recipes[flavor]
  const n=Number($('#cups').value)
  $('#drink').className='plate '+frame
  $('#drink').setAttribute('aria-label',name)
  $('#name').textContent=name
  $('#method').textContent=method
  $('#ingredients').textContent='甜橙氣泡飲 '+165*n+' mL\n'+extra+' '+[n+' 片',n+' 球',30*n+' mL'][flavor]
  for (const button of document.querySelectorAll('[data-mix]')) button.setAttribute('aria-pressed',String(Number(button.dataset.mix)===flavor))
}
for (const button of document.querySelectorAll('[data-mix],[data-flavor]')) {
  button.onclick=()=>{
    flavor=Number(button.dataset.mix || button.dataset.flavor)
    mix()
  }
}
$('#cups').onchange=mix
mix()

let lastOrder=[]
function checkout(total) {
  const area=$('#order-lines')
  area.textContent=bag.size?'':'購物袋還是空的。'
  $('#pay').hidden=!bag.size
  for (const [pack,quantity] of bag) {
    const line=document.createElement('div')
    line.className='order-row'
    line.innerHTML='<span>甜橙 '+pack+' 罐裝</span><button>−</button><span>'+quantity+' 箱</span><button>＋</button><b>'+money(prices[pack]*quantity)+'</b>'
    line.querySelectorAll('button').forEach((control,i)=>{
      control.setAttribute('aria-label',(i?'增加':'減少')+pack+'罐裝箱數')
      control.onclick=()=>{
        const next=quantity+(i?1:-1)
        if (next) bag.set(pack,next)
        else bag.delete(pack)
        renderBag()
        const target=document.querySelector('[aria-label="'+control.getAttribute('aria-label')+'"]') || $('#order-lines button') || $('[data-page=checkout] .jump')
        target.focus()
      }
    })
    area.append(line)
  }
  const shipping=total>=1000?0:Number($('#shipping').value)
  $('#total').textContent='商品 '+money(total)+'　運費 '+money(shipping)+'\n應付 '+money(total+shipping)
}
$('#shipping').onchange=renderBag
$('#confirm').onclick=()=>{
  if (!bag.size) return
  lastOrder=[...bag]
  $('#receipt').textContent=['模擬訂單已完成',...lastOrder.map(([pack,q])=>'甜橙 '+pack+' 罐裝 × '+q+' 箱'),$('#shipping').selectedOptions[0].text,$('#total').textContent].join('\n')
  $('#repeat').hidden=false
  bag.clear()
  renderBag()
  location.hash='order'
}
$('#repeat').onclick=()=>{
  for (const [pack,q] of lastOrder) bag.set(pack,(bag.get(pack)||0)+q)
  renderBag()
  location.hash='checkout'
}
renderBag()
