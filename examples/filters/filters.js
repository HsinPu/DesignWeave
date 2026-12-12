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
    for(const value of order) tr.insertCell().textContent=value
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
      $('#retry').focus()
      return
    }
    committed=next
    render()
    collapse()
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
