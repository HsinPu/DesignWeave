'use strict'
const $ = selector => document.querySelector(selector)
const claims=[
  ['展場輸出','設計','林夏',true,[['海報印刷',3200],['立牌',1640]]],
  ['會議用品','行政','于信',false,[['簡報筆',790]]],
  ['市集運輸','營運','楊森',true,[['場地運送',2800],['包裝',480]]],
  ['樣品打版','設計','魏蓉',true,[['紙盒打樣',6500]]]
].map(([name,group,author,proof,items],i)=>({id:1241+i,name,group,author,proof,items,total:items.reduce((s,n)=>s+n[1],0),note:''}))
const funds={'設計':[45000,36600],'行政':[30000,18340],'營運':[60000,21900]}
const money=n=>'NT$ '+n.toLocaleString('en-US')
const spent=g=>funds[g][1]+claims.filter(c=>c.group===g&&c.result==='已核准').reduce((s,c)=>s+c.total,0)
const left=g=>funds[g][0]-spent(g)
let current=claims[0],historyRows=[]
function render(){
  const g=$('#group').value
  const queue=claims.filter(c=>!c.result&&(g==='全部'||c.group===g))
  if(!queue.includes(current))current=queue[0]
  $('#pending').textContent=queue.length+' 筆'
  $('#queue').innerHTML=queue.map(c=>`<button data-id="${c.id}" class="ticket" aria-pressed="${c===current}"><small>${c.group} · ${c.author}<span>#${c.id}</span></small><b>${c.name} <span>${money(c.total)}</span></b></button>`).join('')||'<p>此部門已無待簽項目。</p>'
  $('#case').hidden=!current
  if(current){
    const {id,name,group,author,proof,items,total,note}=current
    $('#subject').textContent=name
    $('#serial').textContent='#'+id+'　'+group+' / '+author
    $('#items').innerHTML=items.map(([title,n])=>`<div class="entry">${title}<b>${money(n)}</b></div>`).join('')
    $('#sum').textContent=money(total)
    $('#flag').textContent=(!proof?'缺少收據':total>left(group)?'預算不足':'收據齊全')+' · 餘額 '+money(left(group))
    $('#approve').disabled=!proof||total>left(group)
    $('#flag').classList.toggle('missing',$('#approve').disabled)
    $('#memo').value=note
  }
  $('#records').innerHTML=historyRows.map(c=>`<div class="panel"><h2>#${c.id}　${c.name} · ${c.result}</h2><p></p><button data-undo="${c.id}">撤銷</button></div>`).join('')||'<p>本班尚未簽核費用。</p>'
  historyRows.forEach((c,i)=>{$('#records').children[i].querySelector('p').textContent=money(c.total)+'　'+(c.note||'無附註')})
  $('#totals').innerHTML=Object.keys(funds).map(g=>`<div class="entry"><b>${g}</b>已用 ${money(spent(g))} / ${money(funds[g][0])}</div><div class="meter"><i style="width:${100*spent(g)/funds[g][0]}%"></i></div>`).join('')
}
$('#memo').oninput=e=>{current.note=e.target.value}
$('#queue').onclick=e=>{
  const b=e.target.closest('button')
  if(b){current=claims.find(c=>c.id===+b.dataset.id);$('#status').textContent='';render()}
}
function decide(accept){
  if(!accept&&!current.note.trim()){
    $('#status').textContent='退回前請填寫審核意見。'
    $('#memo').focus()
    return
  }
  current.result=accept?'已核准':'已退回'
  historyRows.unshift(current)
  $('#status').textContent='#'+current.id+' '+current.result
  render()
}
$('#approve').onclick=()=>decide(true)
$('#return').onclick=()=>decide(false)
$('#group').onchange=()=>{$('#status').textContent='';render()}
$('#records').onclick=e=>{
  const b=e.target.closest('[data-undo]')
  if(!b)return
  current=claims.find(c=>c.id===+b.dataset.undo)
  delete current.result
  historyRows=historyRows.filter(c=>c!==current)
  $('#group').value='全部'
  $('#status').textContent='已撤銷 #'+current.id
  render()
  location.hash='home'
}
render()
