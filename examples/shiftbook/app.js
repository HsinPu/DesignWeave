'use strict'
const $ = selector => document.querySelector(selector)
const names=['蘇青','何原','顧安','石山','柳夏','楊禾']
const shifts=['休假','早班','晚班']
const days=['一','二','三','四','五','六','日']
const board=['1120011','1201120','2012201','0121022','2012102','0200211'].map(s=>[...s].map(Number))
let person=0,day=0,next=1,issues=false
const coverage=d=>[1,2].map(n=>board.filter(row=>row[d]===n).length)
const missing=d=>coverage(d).some(n=>n<2)
const hours=row=>row.filter(Boolean).length*8
function render(){
  const label=days.map((v,d)=>`<b class="${missing(d)?'warn':''}">${v}<br>${14+d}</b>`).join('')
  $('#week').innerHTML=`<div class="weekrow"><b>人員</b>${label}</div>`+board.map((row,i)=>`<div class="weekrow"><span><i style="--t:hsl(${95+i*42} 65% 78%)">${names[i][0]}</i>${names[i]}</span>${row.map((v,d)=>`<a href="#edit" data-cell="${i}-${d}" aria-label="${names[i]} ${d+14}日 ${shifts[v]}" class="s${v}">${shifts[v][0]}<small style="color:inherit">${v===1?'08–16':v===2?'14–22':'OFF'}</small></a>`).join('')}</div>`).join('')
  $('#gaps').textContent=days.filter((v,d)=>missing(d)).length+' 天有缺班'
  $('#checks').innerHTML=days.map((v,d)=>{
    const [a,b]=coverage(d)
    const idle=board.findIndex(row=>!row[d])
    return issues&&!missing(d)?'':`<div class="stat"><b>12/${14+d} (${v})</b><span>早 ${a} 人</span><span>晚 ${b} 人</span>${missing(d)?`<a href="#edit" data-cell="${Math.max(idle,0)}-${d}">調班 ↗</a>`:'充足'}</div>`
  }).join('')||'<p>目前沒有缺班。</p>'
  $('#hours').innerHTML=board.map((r,i)=>`<div class="stat"><b>${names[i]}</b><i><em style="width:${hours(r)/56*100}%"></em></i><span>${hours(r)} 小時</span></div>`).join('')
}
function preview(){
  $('#label').textContent=names[person]+'　12/'+(14+day)+'（'+days[day]+'）'
  $('#original').textContent='原班別　'+shifts[board[person][day]]
  const draft=[...board[person]]
  draft[day]=next
  $('#forecast').textContent='套用後本週 '+hours(draft)+' 小時'
  for(const b of $('#options').children)b.setAttribute('aria-pressed',+b.dataset.new===next)
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-cell]')
  if(a)[person,day]=a.dataset.cell.split('-').map(Number)
})
document.addEventListener('siteview',e=>{
  if(e.detail==='edit'){next=board[person][day];preview()}
})
$('#options').onclick=e=>{if(e.target.matches('button')){next=+e.target.dataset.new;preview()}}
$('#save').onclick=()=>{board[person][day]=next;render();location.hash='home'}
$('#issues').onclick=e=>{issues=!issues;e.target.setAttribute('aria-pressed',issues);render()}
render()
