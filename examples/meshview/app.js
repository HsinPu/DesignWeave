'use strict'
const $ = selector => document.querySelector(selector)
// Region, map position, recent round trips, current loss %, backup path, CPU loads.
const zones=[
  ['台北','TPE',48,47,[2,3,2,2],0,0,[26,44,58]],
  ['東京','TYO',77,23,[42,48,41,43],0,65,[31,66,35]],
  ['首爾','SEL',48,14,[44,50,54,52],0.3,74,[29,52,51]],
  ['香港','HKG',22,46,[36,42,48,39],0,50,[67,24,40]],
  ['新加坡','SIN',21,80,[71,78,108,138],2.4,82,[63,88,null]]
]
const color = bad=>bad?'#af430c':'#086864'
const alerting = z=>z[4][3]>=100||z[5]>=2
const metric = z=>loss?z[5]+'%':z[4][3]+' ms'
let current=4,loss=false,bad=false
function draw(){
  $('#arcs').innerHTML=zones.slice(1).map((z,i)=>`<path d="M336 235 Q${z[2]*7} 213 ${z[2]*7} ${z[3]*5}" stroke="${color(alerting(z))}" stroke-dasharray="${alerting(z)?'6 4':'none'}" opacity="${current===i+1?1:.55}"/>`).join('')
  $('#locations').innerHTML=zones.map((z,i)=>`<button style="top:${z[3]}%;left:${z[2]}%;--t:${color(alerting(z))}" data-zone="${i}" aria-pressed="${current===i}">${z[0]}<b>${metric(z)}</b></button>`).join('')
  $('#glance').innerHTML=zones.map((z,i)=>`<button data-zone="${i}" style="--t:${color(alerting(z))}">${z[1]} · ${z[0]}<b>${z[7].filter(v=>v!==null).length} / 3 在線</b>${alerting(z)?'異常':'正常'} · ${metric(z)}</button>`).join('')
  const z=zones[current]
  $('#site').value=current
  if(current){$('#dest').value=current;paths()}
  $('#focus').innerHTML=`<small>${z[1]}　 /　 ${alerting(z)?'異常':'正常'}</small><h2>${z[0]}</h2><strong style="--t:${color(alerting(z))}">${metric(z)}</strong><p>${loss?'遺失率':'往返延遲'}　／　台北觀測站</p>`
  $('#summary').innerHTML=z[7].map((v,j)=>`<div class="host"><b>${z[1]}-0${j+1}</b><em style="--t:${color(v===null)}">${v===null?'離線':'CPU '+v+'%'}</em></div>`).join('')
  $('#servers').innerHTML=z[7].map((v,j)=>`<article class="panel"><small>${z[0]} · ${v===null?'離線':'在線'}</small><h2>${z[1]}-0${j+1}</h2>${v===null?'<p>最後回報 09:10，暫無讀值。</p>':[['CPU',v],['RAM',Math.round(v*.7+12)],['磁碟',40+j*11]].map(([k,n])=>`${k}　<strong>${n}%</strong><span class="track"><i style="width:${n}%;--t:${color(n>85)}"></i></span>`).join('')}</article>`).join('')
}
function paths(){
  const z=zones[$('#dest').value]
  $('#paths').innerHTML=[z[4][3],z[6]].map((v,i)=>`<h2>${i?'備援':'直連'}　台北 → ${z[0]}　${v} ms</h2><span class="track"><i style="width:${v/1.5}%;--t:${color(v>=100)}"></i></span>`).join('')+'<p>兩條路徑相差 '+Math.abs(z[4][3]-z[6])+' ms</p>'
}
function historyGrid(){
  $('#timeline').innerHTML='<div class="log"><span>區域</span><span>09:00</span><span>09:10</span><span>09:20</span><span>09:30</span></div>'+zones.filter(z=>!bad||alerting(z)).map(z=>`<div class="log">${z[0]}${z[4].map(n=>`<b class="${n>=100?'bad':''}">${n}</b>`).join('')}</div>`).join('')
}
$('#bad').onclick=e=>{bad=!bad;e.target.setAttribute('aria-pressed',bad);historyGrid()}
$('#site').innerHTML=zones.map((z,i)=>`<option value="${i}">${z[0]}</option>`).join('')
$('#dest').innerHTML=zones.slice(1).map((z,i)=>`<option value="${i+1}">${z[0]}</option>`).join('')
$('#dest').onchange=paths
$('#site').onchange=e=>{current=+e.target.value;draw()}
$('#locations').onclick=$('#glance').onclick=e=>{
  const zone=e.target.closest('[data-zone]')
  if(!zone)return
  const parent=zone.parentElement
  current=+zone.dataset.zone
  draw()
  parent.children[current].focus({preventScroll:true})
}
$('#speed').onclick=$('#loss').onclick=e=>{
  loss=e.target.id==='loss'
  $('#speed').setAttribute('aria-pressed',!loss)
  $('#loss').setAttribute('aria-pressed',loss)
  draw()
}
draw()
historyGrid()
