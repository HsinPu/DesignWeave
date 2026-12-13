const $=selector=>document.querySelector(selector)
const form=$('form'), statusLine=$('[role=status]'), body=$('tbody')
const parameters=new URLSearchParams(location.search)
const original=parameters.has('original')
let failOnce=parameters.has('failure')
let pending, committed={query:'',state:''}
const orders=Array.from({length:80},(_,index)=>[
  'T-'+String(index+1).padStart(3,'0'),['南港','板橋','桃園'][index%3],(index+1)*120,
  index%2?'已完成':'待出貨'
])
function render() {
  const rows=orders.filter(([id,shop,,state])=>
    (!committed.state||committed.state===state) &&
    (id.includes(committed.query.toUpperCase())||shop.includes(committed.query)))
  body.replaceChildren()
  for (const order of rows) {
    const tr=body.insertRow()
    tr.insertCell().append(openOrder(order))
    for(const value of order.slice(1)) tr.insertCell().textContent=value
  }
  statusLine.textContent=rows.length?'共 '+rows.length+' 筆訂單':'沒有符合條件的訂單，請調整篩選條件。'
  $('[role=region]').scrollTo(0,0)
}
function busy(value) {
  form.setAttribute('aria-busy',String(value))
  for(const el of [form.elements.query,form.elements.state,$('#submit')]) el.disabled=value
}
function collapse() {
  if (!original) return
  form.hidden=true
  $('#open').hidden=false
}
function search() {
  const next={query:form.elements.query.value.trim(),state:form.elements.state.value}
  clearTimeout(pending)
  busy(true)
  $('#retry').hidden=true
  statusLine.textContent='查詢中…'
  pending=setTimeout(()=>{
    busy(false)
    if(failOnce) {
      failOnce=false
      statusLine.textContent='查詢失敗，保留上次結果。請重試。'
      $('#retry').hidden=false
      if(document.documentElement.dataset.view==='home')$('#retry').focus()
      return
    }
    committed=next
    render()
    collapse()
    if(document.documentElement.dataset.view!=='home')return
    $(original?'#open':'#submit').focus()
  },350)
}
form.onsubmit=e=>{e.preventDefault();search()}
$('#open').onclick=()=>{form.hidden=false;$('#open').hidden=true;form.elements.query.focus()}
$('#retry').onclick=search
$('#cancel').onclick=()=>{
  clearTimeout(pending)
  busy(false)
  $('#retry').hidden=true
  form.elements.query.value=committed.query
  form.elements.state.value=committed.state
  render()
  collapse()
  if(original) $('#open').focus()
}
function theme(dark) {
  document.documentElement.dataset.theme=dark?'dark':'light'
  $('#theme').setAttribute('aria-pressed',String(dark))
}
$('#theme').onclick=()=>theme(document.documentElement.dataset.theme!=='dark')
theme(matchMedia('(prefers-color-scheme: dark)').matches)
render()
collapse()

let selected=orders[0]
const updates=[]
const money=n=>'NT$ '+n.toLocaleString('en-US')
function openOrder(order) {
  const link=document.createElement('a')
  link.href='#detail'
  link.textContent=order[0]
  link.onclick=()=>{selected=order}
  return link
}
function detail() {
  const [id,store,total,state]=selected
  $('#order').textContent='訂單 '+id
  $('#store').textContent=store+'門市'
  $('#state').textContent=state
  $('#units').textContent=(total/120)+' 本'
  $('#amount').textContent=money(total)
  $('#ship').textContent=state==='待出貨'?'確認模擬出貨':'退回待出貨'
}
$('#ship').onclick=()=>{
  selected[3]=selected[3]==='待出貨'?'已完成':'待出貨'
  updates.unshift([selected,selected[3]])
  render()
  detail()
  $('#notice').textContent=selected[0]+' 已更新為「'+selected[3]+'」。'
}
function report() {
  const done=rows=>rows.filter(row=>row[3]==='已完成').length
  const amount=rows=>money(rows.reduce((sum,row)=>sum+row[2],0))
  $('#summary').innerHTML='<div>待出貨<b id="pending">'+(orders.length-done(orders))+' 筆</b></div>'+
    '<div>已完成<b>'+done(orders)+' 筆</b></div><div>訂單總額<b>'+amount(orders)+'</b></div>'
  $('#branches').replaceChildren()
  for (const name of new Set(orders.map(row=>row[1]))) {
    const group=orders.filter(row=>row[1]===name)
    const n=done(group)
    const branch=document.createElement('div')
    branch.className='branch'
    branch.innerHTML='<b>'+name+'門市</b><div><span>已完成 '+n+' / '+group.length+' 筆</span>'+
      '<progress aria-label="'+name+'完成進度" max="'+group.length+'" value="'+n+'"></progress></div>'+
      '<b>'+amount(group)+'</b><a href="#home" data-shop="'+name+'">待出貨 '+(group.length-n)+' 筆　→</a>'
    branch.querySelector('a').onclick=()=>{
      clearTimeout(pending)
      busy(false)
      $('#retry').hidden=true
      form.elements.query.value=name
      form.elements.state.value='待出貨'
      committed={query:name,state:'待出貨'}
      render()
    }
    $('#branches').append(branch)
  }
}
function activity() {
  $('#changes').textContent=updates.length?'':'目前沒有異動。從訂單查詢點選編號，即可模擬出貨。'
  for (const [order,state] of updates) {
    const row=document.createElement('div')
    row.className='line'
    row.append(openOrder(order),order[1]+'門市　·　改為'+state)
    $('#changes').append(row)
  }
}
document.addEventListener('siteview',event=>{
  $('#notice').textContent=''
  if (event.detail==='stores') report()
  if (event.detail==='detail') detail()
  if (event.detail==='activity') activity()
})
