'use strict'
const $ = selector => document.querySelector(selector)
const readers=[
  ['椪柑','1212','島上的鳥',['窗外飛過第一隻海燕，翅膀掠過浪尖。','牠循著風，飛過潮間帶灰白的岩石。','在島的東面，巢裡傳出細細的聲音。']],
  ['白桃','4242','山徑手札',['火車還沒靠站，霧已經散了。','沿著小徑，我們聽見溪流在松樹後方歌唱。','到達山屋時，天邊有一道金色的光。']],
  ['栗子','1357','貓的書籤',['橘貓有一張星形的書籤。','夜深時，書籤帶牠飛過月亮。','天亮以前，貓和星星都回到那一頁。']]
]
const positions=[0,0,0]
let current=0,unlocked=false,typed=''
function display(){
  $('#tip').textContent='示範 PIN　'+readers[current][1]+'　·　請勿使用真實資料'
  $('#pin').innerHTML=[0,1,2,3].map(i=>`<i class="${i<typed.length?'filled':''}"></i>`).join('')
  $('#pin').setAttribute('aria-label','已輸入 '+typed.length+' 位')
  for(const b of document.querySelectorAll('.profiles button'))b.setAttribute('aria-pressed',+b.dataset.profile===current)
}
function read(){
  const [name,,book,pages]=readers[current]
  const i=positions[current]
  $('#title').textContent=unlocked?name+'的書架':'我的書架'
  $('#locked').hidden=unlocked
  $('#books').hidden=!unlocked
  $('#book').textContent=unlocked?'《'+book+'》':''
  $('#excerpt').textContent=unlocked?pages[i]:''
  $('#page').textContent=(i+1)+' / '+pages.length
  $('#prev').disabled=!i
  $('#next').disabled=i===pages.length-1
}
function press(key){
  $('#error').textContent=''
  if(key==='清除')typed=''
  else if(key==='退格')typed=typed.slice(0,-1)
  else typed+=key
  if(typed.length===4){
    unlocked=typed===readers[current][1]
    typed=''
    if(unlocked)location.hash='library'
    else $('#error').textContent='PIN 不符，請再試一次。'
  }
  display()
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-key'))press(b.dataset.key)
  if(b.hasAttribute('data-profile')){
    current=+b.dataset.profile
    unlocked=false
    typed=''
    $('#error').textContent=''
    display()
    if(b.closest('#readers'))location.hash='home'
  }
})
document.addEventListener('keydown',e=>{
  if(document.documentElement.dataset.view!=='home'||document.documentElement.classList.contains('menu-open')||e.ctrlKey||e.altKey||e.metaKey)return
  if(/^[0-9]$/.test(e.key))press(e.key)
  if(e.key==='Backspace'){e.preventDefault();press('退格')}
})
$('#prev').onclick=()=>{positions[current]--;read()}
$('#next').onclick=()=>{positions[current]++;read()}
$('#lock').onclick=()=>{unlocked=false;location.hash='home'}
document.addEventListener('siteview',e=>{
  if(e.detail!=='library')unlocked=false
  typed=''
  $('#error').textContent=''
  display()
  read()
})
