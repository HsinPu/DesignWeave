'use strict'
const $ = selector => document.querySelector(selector)
const stops=[
  ['春草書局','12:20',6,20,26,0],['大橋商場','12:40',12,52,18,1],
  ['星河餐館','13:10',7,81,29,2],['中央劇場','13:35',5,71,68,1],
  ['河西工房','14:00',9,35,75,0],['百貨北門','15:10',4,15,58,2]
]
const names=['待派','甲車','乙車'],colors=['#bc3913','#2d50ab','#00755c']
const events=['11:30　接收 6 站配送需求']
const load=n=>stops.filter(s=>s[5]===n).reduce((sum,s)=>sum+s[2],0)
const selected=()=>stops[+$('#stop').value]
const code=i=>'0'+(i+1)
function row(s){
  const i=stops.indexOf(s)
  return `<a class="stop" style="--t:${colors[s[5]]}" href="#load" data-i="${i}"><span>${code(i)}</span><b>${s[0]}<small>${s[1]} · ${s[2]} 箱</small></b><span>${names[s[5]]} ↗</span></a>`
}
function trucks(){
  const s=selected()
  $('#request').textContent=s[0]+'　'+s[2]+' 箱 · '+names[s[5]]
  $('#trucks').innerHTML=[1,2].map(n=>`<button class="truck" style="--t:${colors[n]};--pct:${load(n)*5}%" data-truck="${n}" ${n===s[5]?'disabled':''}>${names[n]}　${load(n)} / 20 箱<i></i><small>${s[5]===n?'目前車輛':'剩 '+(20-load(n))+' 箱空間 · 試派 →'}</small></button>`).join('')
  $('#unload').disabled=!s[5]
}
function draw(){
  $('#stats').innerHTML=`<b>待派 ${stops.filter(s=>!s[5]).length} 站</b><b>甲車 ${load(1)} / 20</b><b>乙車 ${load(2)} / 20</b>`
  $('#markers').innerHTML=stops.map(([name,,,x,y,n],i)=>`<a class="marker" style="left:${x}%;top:${y}%;--t:${colors[n]}" href="#load" data-i="${i}" aria-label="${name} ${names[n]}">${code(i)}</a>`).join('')
  $('#lines').innerHTML=[1,2].map(n=>`<polyline points="360,260 ${stops.filter(s=>s[5]===n).map(s=>s[3]*7.2+','+s[4]*5.2).join(' ')}" stroke="${colors[n]}" fill="none" stroke-width="5" stroke-dasharray="12 6"/>`).join('')
  $('#stops').innerHTML=stops.map(row).join('')
  $('#manifest').innerHTML=[1,2].map(n=>`<article class="panel"><h2>${names[n]}　${load(n)} 箱</h2>${stops.filter(s=>s[5]===n).map(row).join('')||'<p>尚未配車</p>'}</article>`).join('')
  $('#journal').innerHTML=events.map(m=>`<p>${m}</p>`).join('')
  trucks()
}
function assign(n){
  const s=selected()
  if(n&&load(n)+s[2]>20){
    $('#msg').textContent=names[n]+' 容量不足，原分派不變。'
    return
  }
  events.unshift(s[0]+'　'+names[s[5]]+' → '+names[n])
  $('#msg').textContent=events[0]
  s[5]=n
  draw()
}
$('#stop').innerHTML=stops.map((s,i)=>`<option value="${i}">${s[1]} ${s[0]}</option>`).join('')
$('#stop').onchange=()=>{$('#msg').textContent='';trucks()}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-i]')
  if(a){$('#stop').value=a.dataset.i;$('#stop').onchange()}
  const b=e.target.closest('[data-truck]')
  if(b)assign(+b.dataset.truck)
})
$('#unload').onclick=()=>assign(0)
draw()
