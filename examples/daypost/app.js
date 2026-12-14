'use strict'
const $ = selector => document.querySelector(selector)
let sequence=0,code='',recipient='',active=''
function send(){
  recipient=$('#recipient').value
  code=String(413862+(sequence++%10000))
  $('#sent').textContent=recipient+'　示範驗證碼 '+code
  $('#verify').hidden=false
  $('#otp').value=''
  $('#error').textContent=''
  if(location.hash==='#code')$('#otp').focus()
  else location.hash='code'
}
$('#send').onclick=$('#again').onclick=send
$('#verify').onsubmit=e=>{
  e.preventDefault()
  const match=code&&$('#otp').value===code
  $('#otp').value=''
  if(!match){
    $('#error').textContent='驗證碼不符，請使用最新的一組。'
    $('#otp').focus()
    return
  }
  active=recipient
  code=''
  $('#verify').hidden=true
  $('#sent').textContent='驗證碼已使用，請重新領取。'
  location.hash='letters'
}
$('#leave').onclick=()=>{active='';location.hash='home'}
document.addEventListener('siteview',()=>{
  $('#otp').value=''
  $('#error').textContent=''
  $('#mailbox').hidden=!active
  $('#account').textContent=active||'請先登入示範信箱。'
})
