'use strict'
const $ = selector => document.querySelector(selector)
const cities=[['台北',8],['東京',9],['倫敦',0]]
const events=[{day:16,hour:11,name:'團隊晨會'}]
let day=16,hour=16
const local=(h,offset)=>({day:day+Math.floor((h+offset-8)/24),hour:(24+h+offset-8)%24})
const time=h=>String(h).padStart(2,'0')+':00'
const busy=h=>events.some(e=>e.day===day&&e.hour===h)
function render(){
  $('#hour').value=hour
  $('#clocks').innerHTML=cities.map(([name,offset])=>{
    const value=local(hour,offset),h=value.hour
    const ticks=Array.from({length:12},(_,i)=>`<path d="M50 7v5" transform="rotate(${i*30} 50 50)"/>`).join('')
    return `<article class="${h<7||h>=19?'night':''}"><b>${name}</b>
      <svg class="clock" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#fffaf4"/><g stroke="#1e3159" stroke-width="2.5">${ticks}<path d="M50 50V18" stroke-linecap="round" stroke-width="4"/><path d="M50 50V27" transform="rotate(${h*30} 50 50)" stroke-width="6" stroke-linecap="round"/></g><circle cx="50" cy="50" r="4" fill="#fa7444"/></svg>
      <strong>${time(h)}</strong><span>12/${value.day} · UTC+${offset}</span></article>`
  }).join('')
  for(const b of $('#days').children)b.setAttribute('aria-pressed',+b.dataset.day===day)
  $('#choices').innerHTML=Array.from({length:24},(_,h)=>`<button data-hour="${h}" ${busy(h)?'disabled':''} aria-pressed="${h===hour}">${time(h)}${busy(h)?'<span>已排定</span>':''}</button>`).join('')
  $('#zones').innerHTML=cities.map(([name,offset])=>{
    const value=local(hour,offset)
    return `<div class="item"><b>${name}</b><span>12/${value.day}　${time(value.hour)}</span></div>`
  }).join('')
  $('#prepare').hidden=$('#add').disabled=busy(hour)
  $('#picked').textContent=busy(hour)?'此時段已排定，請另選時段。':'12/'+day+'　'+time(hour)
  $('#add').textContent=busy(hour)?'此時段已排定':'排入行程'
  events.sort((a,b)=>a.day-b.day||a.hour-b.hour)
  $('#events').innerHTML=events.map((e,i)=>`<div class="item"><b>${e.name}</b><span>12/${e.day}　${time(e.hour)}</span><button data-cancel="${i}">取消</button></div>`).join('')||'<p>本週沒有會議。</p>'
}
$('#days').innerHTML=[16,17,18].map(d=>`<button data-day="${d}">12 / ${d}</button>`).join('')
$('#hour').oninput=e=>{hour=+e.target.value;render()}
$('#days').onclick=e=>{if(e.target.matches('button')){day=+e.target.dataset.day;render()}}
$('#choices').onclick=e=>{
  if(!e.target.matches('button'))return
  hour=+e.target.dataset.hour
  render()
  $('#choices').children[hour].focus({preventScroll:true})
}
$('#add').onclick=()=>{
  if(busy(hour))return
  events.push({day,hour,name:$('#topic').value})
  render()
  location.hash='agenda'
}
$('#events').onclick=e=>{
  if(e.target.matches('button')){events.splice(+e.target.dataset.cancel,1);render()}
}
render()
