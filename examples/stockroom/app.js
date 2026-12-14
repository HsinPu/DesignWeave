const $=s=>document.querySelector(s)
const products=[
  ['山徑日用背包','BP-142',8,12,16],
  ['琥珀琺瑯杯','MG-008',46,25,0],
  ['霧白營燈','LT-213',5,8,12],
  ['山紋野餐毯','BL-036',32,18,0]
].map(([name,sku,stock,target,wait],id)=>({name,sku,stock,target,wait,id}))
const records=[]
let filter='all'
function el(tag,text,cls){
  const node=document.createElement(tag)
  node.textContent=text||''
  if(cls)node.className=cls
  return node
}
function photo(p){
  const node=el('div','','plate '+'abcd'[p.id])
  node.setAttribute('role','img')
  node.setAttribute('aria-label',p.name)
  return node
}
function item(p){
  const title=el('div')
  title.append(el('b',p.name),el('small',p.sku))
  return title
}
function log(p,text,before){
  records.unshift({p,text,before,after:p.stock,wait:p.wait})
}
function historyList(){
  const by=$('#by').value
  const rows=records.filter(r=>!by||r.p.sku===by)
  $('#ledger').replaceChildren()
  if(!rows.length)$('#ledger').textContent='尚無異動。'
  for(const r of rows){
    const entry=el('article')
    entry.append(el('b',r.p.name),el('strong',r.before+' → '+r.after),el('p',r.text+'　／　待收 '+r.wait+' 件'))
    $('#ledger').append(entry)
  }
}
function list(){
  const term=$('#q').value.trim().toLowerCase()
  const rows=products.filter(p=>(p.name+p.sku).toLowerCase().includes(term)&&
    (filter==='all'||(filter==='low'?p.stock<p.target:p.wait>0)))
  $('#items').replaceChildren()
  for(const p of rows){
    const row=el('tr'), first=el('td'), info=el('div')
    info.append(photo(p),item(p))
    first.append(info)
    row.append(first)
    for(const [name,key] of [['現有量','stock'],['待收貨','wait'],['安全量','target']]){
      const cell=el('td',String(p[key]))
      cell.dataset.label=name
      row.append(cell)
    }
    const status=el('td'), operation=el('td')
    const low=p.stock<p.target
    status.append(el('span',low?'低庫存':'充足','pill'+(low?' warn':'')))
    const a=el('a','盤點','soft')
    a.href='#count'
    a.setAttribute('aria-label','盤點'+p.name)
    a.onclick=()=>{$('#sku').value=p.sku;prepare()}
    operation.append(a)
    row.append(status,operation)
    $('#items').append(row)
  }
  $('#matches').textContent='顯示 '+rows.length+' / 4 項商品'
  $('#empty').hidden=!!rows.length
  for(const b of document.querySelectorAll('[data-show]'))b.setAttribute('aria-pressed',String(filter===b.dataset.show))
}
for(const b of document.querySelectorAll('button[data-show],a[data-view]'))b.onclick=()=>{
  filter=b.dataset.show||b.dataset.view
  if(b.dataset.view)$('#q').value=''
  list()
}
$('#q').oninput=list
$('#reset').onclick=()=>{filter='all';$('#q').value='';list();$('#q').focus()}
$('#by').onchange=historyList
const sum=key=>products.reduce((n,p)=>n+p[key],0)
function sync(){
  $('#total').textContent=sum('stock')
  $('#pending').textContent=sum('wait')
  $('#due').textContent=products.filter(p=>p.wait>0).length+' 項商品'
  $('#low').textContent=products.filter(p=>p.stock<p.target).length
  $('#events').textContent=records.length
  list()
  receipts()
  historyList()
  prepare()
}
function receipts(){
  $('#receiving').replaceChildren()
  if(!sum('wait'))$('#receiving').textContent='已完成全部驗收。'
  for(const p of products.filter(p=>p.wait>0)){
    const form=el('form','','shipment')
    form.dataset.sku=p.sku
    const row=el('div','','row')
    row.append(photo(p),el('strong','待收 '+p.wait+' 件'))
    const field=name=>{
      const label=el('label',name)
      const input=el('input')
      input.type='number'
      input.min=0
      input.max=p.wait
      input.value=0
      input.required=true
      input.setAttribute('aria-label',p.name+name)
      label.append(input)
      row.append(label)
      return input
    }
    const good=field('實收'), bad=field('拒收')
    const error=el('p','','warning')
    error.setAttribute('role','alert')
    row.append(el('button','確認驗收','primary'))
    form.append(el('h2',p.name+'　'+p.sku),row,error)
    form.oninput=()=>{error.textContent='';$('#result').textContent=''}
    form.onsubmit=e=>{
      e.preventDefault()
      const accepted=good.valueAsNumber, rejected=bad.valueAsNumber
      if(accepted+rejected<1||accepted+rejected>p.wait){
        error.textContent='實收與拒收合計需為 1 至 '+p.wait+' 件。'
        return
      }
      const text='實收 '+accepted+' 件、拒收 '+rejected+' 件'
      const before=p.stock
      p.stock+=accepted
      p.wait-=accepted+rejected
      log(p,text,before)
      // Preserve other products’ unfinished quantities when rebuilding the list.
      const drafts=Array.from(document.querySelectorAll('.shipment input')).filter(i=>!form.contains(i)).map(i=>[i.getAttribute('aria-label'),i.value])
      sync()
      for(const [label,value] of drafts)document.querySelector('input[aria-label="'+label+'"]').value=value
      $('#result').textContent=p.name+'　'+text+'，待收 '+p.wait+' 件。'
      $('#result').tabIndex=-1
      $('#result').focus()
    }
    $('#receiving').append(form)
  }
}
const sku=$('#sku'), actual=$('#actual')
function prepare(){
  const p=products[sku.selectedIndex]
  $('#product').replaceChildren(photo(p))
  $('#book').textContent='帳面庫存 '+p.stock+' 件'
  actual.value=p.stock
  delta()
}
function delta(){
  const diff=actual.valueAsNumber-products[sku.selectedIndex].stock
  $('#delta').textContent=actual.validity.valid?'差異　'+(diff>0?'+':'')+diff+' 件':'請輸入 0 到 9,999 的整數。'
  $('#audit button').disabled=!actual.validity.valid||!diff
}
sku.onchange=prepare
actual.oninput=delta
$('#audit').onsubmit=e=>{
  e.preventDefault()
  const p=products[sku.selectedIndex]
  if(p.stock===actual.valueAsNumber)return
  const before=p.stock
  p.stock=actual.valueAsNumber
  log(p,'盤點　'+$('#reason').value,before)
  $('#by').value=p.sku
  sync()
  location.hash='history'
}
for(const p of products){
  for(const select of [sku,$('#by')])select.add(new Option(p.name,p.sku))
  const row=el('div','','line')
  const label=el('label','補貨量'), qty=el('input')
  qty.type='number'
  qty.min=0
  qty.max=999
  qty.value=0
  qty.required=true
  qty.setAttribute('aria-label',p.name+'補貨量')
  label.append(qty)
  row.append(photo(p),item(p),label)
  $('#lines').append(row)
}
const qtys=Array.from(document.querySelectorAll('#lines input'))
function orderSum(){
  const n=qtys.reduce((v,i)=>v+i.valueAsNumber,0)
  const valid=qtys.every(i=>i.validity.valid)
  $('#orderSum').textContent=valid?'合計 '+n+' 件':'請為每項填入 0 至 999 的整數。'
  $('#order button').disabled=!valid||!n
}
$('#order').oninput=orderSum
$('#suggest').onclick=()=>{
  products.forEach((p,i)=>qtys[i].value=Math.max(0,p.target*2-p.stock-p.wait))
  orderSum()
}
$('#order').onsubmit=e=>{
  e.preventDefault()
  let n=0
  qtys.forEach((input,i)=>{
    if(!input.valueAsNumber)return
    const p=products[i]
    p.wait+=input.valueAsNumber
    log(p,'建立補貨需求 '+input.value+' 件',p.stock)
    n+=input.valueAsNumber
    input.value=0
  })
  orderSum()
  sync()
  $('#result').textContent='已建立 '+n+' 件補貨需求，併入各品項待收數量。'
  location.hash='receive'
}
orderSum()
sync()
