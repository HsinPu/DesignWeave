'use strict'
const $ = selector => document.querySelector(selector)
let active=false,letter=false
let example='cove28'
function hide(){
  $('#secret').type='password'
  $('#eye').setAttribute('aria-pressed','false')
  $('#eye').setAttribute('aria-label','顯示密碼')
}
$('#eye').onclick=()=>{
  if($('#secret').type==='text')return hide()
  $('#secret').type='text'
  $('#eye').setAttribute('aria-pressed','true')
  $('#eye').setAttribute('aria-label','隱藏密碼')
}
function clearError(){
  $('#secret').removeAttribute('aria-invalid')
  $('#err').textContent=''
}
$('#secret').oninput=clearError
$('#fill').onclick=()=>{clearError();$('#secret').value=example}
$('#sign').onsubmit=e=>{
  e.preventDefault()
  const ok=$('#secret').value===example
  $('#secret').value=''
  hide()
  if(!ok){
    $('#secret').setAttribute('aria-invalid','true')
    $('#err').textContent='密碼不符，請帶入本頁示範密碼。'
    $('#secret').focus()
    return
  }
  active=true
  location.hash='stay'
}
$('#send').onclick=()=>{
  letter=true
  $('#notice').textContent='收到重設信。啟用後，舊的示範密碼將失效。'
  $('#activate').hidden=false
  location.hash='post'
}
$('#activate').onclick=()=>{
  if(!letter)return
  active=letter=false
  example=example==='cove28'?'tide57':'cove28'
  $('#sample').textContent=example
  $('#activate').hidden=true
  $('#notice').textContent='已啟用新示範密碼 '+example+'，請回到登入頁。'
}
$('#out').onclick=()=>{active=false;location.hash='home'}
document.addEventListener('siteview',()=>{
  $('#secret').value=''
  clearError()
  hide()
  $('#locked').hidden=active
  $('#private').hidden=!active
})
