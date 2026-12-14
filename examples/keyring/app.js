'use strict'
const $ = selector => document.querySelector(selector)
let device='個人筆電',session=''
const used = new Set()
const codes = ['ORBIT-45','MINT-83','DUSK-67']
function unlock(method){
  session=method
  location.hash='vault'
}
$('#choices').onclick=e=>{
  if(!e.target.matches('button'))return
  device=e.target.textContent
  for(const b of $('#choices').children)b.setAttribute('aria-pressed',b===e.target)
  $('#cancelled').textContent=''
}
$('#confirm').onclick=()=>unlock(device)
$('#cancel').onclick=()=>{
  $('#cancelled').textContent='已取消，可重試或使用備用碼。'
}
$('#codes').onclick=e=>{
  const b=e.target.closest('[data-code]')
  if(!b)return
  const code=b.dataset.code
  if(used.has(code)){
    $('#result').textContent='這組示範碼已使用，請選另一組或用通行密鑰。'
    return
  }
  used.add(code)
  unlock('備用碼')
}
$('#lock').onclick=()=>{session='';location.hash='home'}
document.addEventListener('siteview',()=>{
  $('#cancelled').textContent=$('#result').textContent=''
  $('#files').hidden=!session
  $('#session').textContent=session?'已透過'+session+'登入。':'工作空間已鎖定。'
  $('#codes').innerHTML=codes.map(c=>`<button data-code="${c}">${c}　${used.has(c)?'已使用':'可用'}</button>`).join('')
})
