'use strict'
const $ = selector => document.querySelector(selector)
let rule={version:1,limit:5000,yes:'主管審核',no:'直接登記'}
const runs=[]
const valid=n=>Number.isInteger(n)&&n>0&&n<=999999
const gate=r=>'金額 ≥ '+r.limit.toLocaleString('en-US')
function render(){
  $('#rule').textContent=gate(rule)
  $('.graph b i').textContent='v'+rule.version
  $('#yes').textContent=rule.yes
  $('#no').textContent=rule.no
  $('#active').textContent=`v${rule.version}　${gate(rule)} → ${rule.yes}，否則${rule.no}。`
  $('#log').innerHTML=runs.map(({price,rule,decision},i)=>`<details ${i?'':'open'}><summary>#${runs.length-i}　v${rule.version}　NT$ ${price} → ${decision}</summary><p>${gate(rule)}　／　是 → ${rule.yes}　否 → ${rule.no}</p></details>`).join('')||'<p>還沒有執行紀錄。先試跑一份示範請購單。</p>'
}
$('#apply').onclick=()=>{
  const limit=$('#threshold').valueAsNumber
  if(!valid(limit)){$('#msg').textContent='金額須為 1 至 999,999 的整數。';return}
  rule={version:rule.version+1,limit,yes:$('#ifTrue').value,no:$('#ifFalse').value}
  $('#msg').textContent='已儲存 v'+rule.version
  $('#result').textContent=''
  render()
}
$('#fire').onclick=()=>{
  const price=$('#price').valueAsNumber
  if(!valid(price)){$('#result').textContent='請檢查示範金額。';return}
  const decision=price>=rule.limit?rule.yes:rule.no
  runs.unshift({price,rule,decision})
  $('#result').textContent='試跑完成 → '+decision
  render()
}
$('#price').oninput=()=>{$('#result').textContent=''}
document.addEventListener('siteview',e=>{
  if(e.detail!=='rules')return
  $('#threshold').value=rule.limit
  $('#ifTrue').value=rule.yes
  $('#ifFalse').value=rule.no
  $('#msg').textContent=''
})
render()
