'use strict'
const $ = selector => document.querySelector(selector)
const teams=[
  {code:'north',name:'北辰設計',identity:'North ID',tools:['設計檔案','專案清單','內部通訊錄']},
  {code:'arch',name:'橋川工程',identity:'Arch Connect',tools:['圖面資料夾','工地週報','工時表']}
]
let team=teams[0],account=null
const cards=teams.map(t=>`<button class="org" data-org="${t.code}"><b>${t.code[0].toUpperCase()}</b>${t.name}<span>${t.code} ↗</span></button>`).join('')
$('#list').innerHTML=$('#directory').innerHTML=cards
function role(){
  $('#role').textContent=$('#who').value==='staff'?'內部成員 · 3 項應用程式':'協作夥伴 · 1 項應用程式'
}
function setup(){
  $('#tenant').textContent=team.name
  $('#provider').textContent=team.identity+'　／　離線模擬，請使用預設身分。'
  $('#who').innerHTML=`<option value="staff">莊明 · staff@${team.code}.test</option><option value="guest">顧芸 · guest@${team.code}.test</option>`
  role()
}
function choose(code){
  const found=teams.find(t=>t.code===code)
  if(!found){
    $('#error').textContent='查無此組織，請使用 north 或 arch。'
    $('#org').focus()
    return
  }
  team=found
  account=null
  $('#org').value=code
  $('#error').textContent=''
  setup()
  location.hash='sso'
}
$('#pick').onsubmit=e=>{e.preventDefault();choose($('#org').value.trim().toLowerCase())}
$('#who').onchange=role
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-org]')
  if(b)choose(b.dataset.org)
})
$('#consent').onclick=()=>{
  account=$('#who').value
  location.hash='apps'
}
$('#exit').onclick=()=>{account=null;location.hash='home'}
document.addEventListener('siteview',()=>{
  const tools=team.tools.slice(0,account==='staff'?3:1)
  $('#allowed').hidden=!account
  $('#welcome').textContent=account?team.name:'請先選擇組織'
  $('#summary').textContent=account?`${account==='staff'?'莊明':'顧芸'} 可使用 ${tools.length} 項應用程式。`:'登入後顯示示範應用程式。'
  $('#products').innerHTML=account?tools.map(t=>`<details><summary>${t}</summary><p>${team.name} 示範工作區 · ${account==='staff'?'成員權限':'僅供檢視'}</p></details>`).join(''):''
})
setup()
