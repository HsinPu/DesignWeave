'use strict'
const $ = selector => document.querySelector(selector)
const bank=[['青禾',6800],['日森',4500],['康橋',2100],['紙港',9250],['巧石',970]]
const invoices=[['青禾',3600],['日森',4500],['青禾',3200],['紙港',9250],['康橋',2100],['巧石',980]]
const amount=n=>n.toLocaleString('en-US')
const pairs=[]
const picks=new Set([0])
let current=0
const open=(items,left)=>items.map((_,i)=>i).filter(i=>!pairs.some(p=>left?p.from===i:p.to.includes(i)))
function totals(){
  const a=bank[current]?.[1]||0
  const b=[...picks].reduce((s,i)=>s+invoices[i][1],0)
  const same=[...picks].every(i=>invoices[i][0]===bank[current]?.[0])
  $('#in').textContent=amount(a)
  $('#out').textContent=amount(b)
  $('#gap').textContent=amount(a-b)
  $('#match').disabled=!a||a!==b||!same
  $('#status').textContent=!a?'沒有待配對款項。':!same?'客戶不符，請選同一客戶的單據。':a===b?'金額相符，可以配對。':'可勾選多張同客戶單據，差額需為零。'
}
function render(){
  const left=open(bank,true),right=open(invoices,false)
  const item=(data,i,b)=>{
    const [name,v]=data[i]
    return `<label class="entry"><input type="${b?'radio':'checkbox'}" name="${b?'pay':'bill'}" value="${i}" ${(b?current===i:picks.has(i))?'checked':''}><span>${name}<small>${b?'PAY':'INV'}-${230+i}</small></span><b>${amount(v)}</b></label>`
  }
  $('#left').textContent=left.length+' 筆'
  $('#right').textContent=right.length+' 張'
  $('#bank').innerHTML=left.map(i=>item(bank,i,true)).join('')
  $('#invoices').innerHTML=right.map(i=>item(invoices,i,false)).join('')
  $('#links').innerHTML=pairs.map(({from,to},j)=>`<div class="panel row"><b>${bank[from][0]} · PAY-${230+from}</b><strong>${amount(bank[from][1])}</strong><span>${to.map(i=>'INV-'+(230+i)).join(' + ')}</span><button data-remove="${j}">取消配對</button></div>`).join('')||'<p>尚未配對任何款項。</p>'
  $('#review').innerHTML=left.filter(i=>!right.some(j=>String(bank[i])===String(invoices[j]))).map(i=>`<div class="panel row"><b>${bank[i][0]} · PAY-${230+i}</b><strong>${amount(bank[i][1])}</strong><a data-review="${i}" href="#home">重新核對 →</a></div>`).join('')||'<p>目前沒有需要查看的異常款項。</p>'
  const matched=pairs.reduce((s,p)=>s+bank[p.from][1],0)
  const total=rows=>rows.reduce((s,row)=>s+row[1],0)
  $('#balance').innerHTML=[['已配對',matched],['未配對匯款',total(bank)-matched],['未配對單據',total(invoices)-matched]].map(([n,v])=>`<div class="row panel">${n}<strong>NT$ ${amount(v)}</strong></div>`).join('')
  totals()
}
$('#bank').onchange=e=>{current=+e.target.value;picks.clear();render()}
$('#invoices').onchange=e=>{
  if(e.target.checked)picks.add(+e.target.value)
  else picks.delete(+e.target.value)
  totals()
}
$('#match').onclick=()=>{
  if($('#match').disabled)return
  pairs.push({from:current,to:[...picks]})
  current=open(bank,true)[0]
  picks.clear()
  render()
}
$('#links').onclick=e=>{
  if(!e.target.matches('button'))return
  const [pair]=pairs.splice(+e.target.dataset.remove,1)
  current=pair.from
  picks.clear()
  pair.to.forEach(i=>picks.add(i))
  render()
  location.hash='home'
}
$('#review').onclick=e=>{
  if(!e.target.matches('a'))return
  e.preventDefault()
  current=+e.target.dataset.review
  picks.clear()
  render()
  location.hash='home'
}
render()
