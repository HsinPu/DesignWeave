'use strict'
const $ = selector => document.querySelector(selector)
const works=[
  ['公共建築','石岸文化中心','新北　／　6,400 m²','利用戶外梯串聯二樓展廳和廣場。大面積出簷讓市集與社區活動在雨天仍能延續。','a'],
  ['軌道工程','南城轉運站','台中　／　12,800 m²','利用重複拱形結構串起南北月台。路線移轉期間，分段開放的連通廊維持車站日常運作。','c'],
  ['水岸景觀','南堤散步道','台北　／　1.8 km','將河岸高差分成散步道、看台和草坡，原有的堤岸也成為居民日常休息的座位。','d']
]
let current=0
function choose(i){
  current=(i+works.length)%works.length
  const [type,name,area,story,letter]=works[current]
  $('#shot').className=$('#feature').className='plate '+letter
  $('#shot').setAttribute('aria-label',name)
  $('#number').textContent='0'+(current+1)+' / 03　'+name
  $('#area').textContent=area
  $('#job').textContent=name
  $('#description').textContent=story
  for(const b of $('#choose').children)b.setAttribute('aria-pressed',b.textContent===type)
}
$('#choose').innerHTML=works.map(([t])=>`<button>${t}</button>`).join('')
$('#project').innerHTML=works.map(([t])=>`<option>${t}</option>`).join('')
$('#choose').onclick=e=>{if(e.target.matches('button'))choose([...$('#choose').children].indexOf(e.target))}
$('#next').onclick=()=>choose(current+1)
$('#prev').onclick=()=>choose(current-1)
$('#include').onclick=()=>{$('#project').selectedIndex=current;summary()}
function summary(){
  const [type,name]=works[$('#project').selectedIndex]
  const next=['基地範圍與使用需求','圖面版本與預計開工日','現況照片與維修紀錄'][$('#phase').selectedIndex]
  $('#summary').textContent=type+' · '+$('#phase').value+'。參考「'+name+'」，請準備'+next+'。'
}
$('#phase').onchange=$('#project').onchange=$('#compile').onclick=summary
choose(0)
