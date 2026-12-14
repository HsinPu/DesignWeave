const $ = s=>document.querySelector(s)
const cameras=['主唱特寫','全景','鼓手','貝斯']
const cues=[['開場全景',1],['主歌',0],['鼓手獨奏',2],['貝斯獨奏',3],['謝幕特寫',0]]
let preview=0, program=1, busy=false, next=1, pending=null
let title=['理空樂團','夜航 Night Sail'], visible=true
const cam=i=>'CAM 0'+(i+1)
function pic(i){
  const node=document.createElement('div')
  node.className='plate '+'abcd'[i]
  node.setAttribute('role','img')
  node.setAttribute('aria-label',cameras[i])
  return node
}
function lower([name,song]){
  const box=document.createElement('div')
  box.className='lower'
  const b=document.createElement('b')
  b.textContent=name
  box.append(b,song)
  return box
}
const fields=[$('#artist'),$('#song')]
const draft=()=>fields.map(f=>f.value.trim())
function proof(){
  $('#test').replaceChildren(pic(program),lower(draft()))
}
function record(message){
  const row=document.createElement('li')
  row.textContent=$('#clock').textContent+'　'+message
  $('#log').prepend(row)
  $('#count').textContent='共 '+$('#log').children.length+' 筆操作，最新一筆在上方。'
}
function select(i,slot=null){
  if(busy)return
  preview=i
  pending=slot
  $('#notice').textContent=i===program?'此鏡位正在播出。':''
  repaint()
}
cameras.forEach((name,i)=>{
  const button=document.createElement('button')
  button.innerHTML='<b><kbd>'+(i+1)+'</kbd>'+name+'<i></i></b>'
  button.prepend(pic(i))
  button.onclick=()=>select(i)
  $('#sources').append(button)
})
cues.forEach(([name,i],n)=>{
  const row=document.createElement('article')
  row.innerHTML='<b>0'+(n+1)+'　'+name+'</b><span>'+cam(i)+' · '+cameras[i]+'</span><small></small><button>送往預覽</button>'
  row.prepend(pic(i))
  row.querySelector('button').onclick=()=>{
    select(i,n)
    location.hash='home'
  }
  $('#cues').append(row)
})
function lock(value){
  busy=value
  for(const el of document.querySelectorAll('aside button,aside select,#sources button,#cues button,#edit button'))el.disabled=value
  $('#cut').disabled=$('#mix').disabled=value||preview===program
  Array.from($('#cues').children).forEach((row,n)=>{
    const button=row.querySelector('button')
    const onAir=cues[n][1]===program
    button.disabled=value||onAir
    button.textContent=onAir?'此鏡位播出中':'送往預覽'
  })
}
function repaint(){
  $('#pv').textContent=cam(preview)+'　'+cameras[preview]
  $('#pg').textContent=cam(program)+'　'+cameras[program]
  $('#preview').replaceChildren(pic(preview))
  for(const id of ['#program','#feed']){
    $(id).replaceChildren(pic(program))
    if(visible)$(id).append(lower(title))
  }
  $('#outputLabel').textContent=$('#pg').textContent+(visible?'　·　字卡開啟':'　·　字卡關閉')
  $('#from').textContent='PVW 0'+(preview+1)
  $('#to').textContent='PGM 0'+(program+1)
  $('#caption').textContent=title.join(' ／ ')
  $('#overlay').textContent=visible?'●　字卡播出中　關閉':'開啟字卡'
  $('#overlay').setAttribute('aria-pressed',String(visible))
  Array.from($('#sources').children).forEach((b,i)=>{
    b.className=i===program?'pgm':i===preview?'pre':''
    b.querySelector('i').textContent=i===program?'PGM':i===preview?'PVW':''
    b.setAttribute('aria-pressed',String(i===preview))
  })
  $('#nextName').textContent='0'+(next+1)+'　'+cues[next][0]+'　／　'+cam(cues[next][1])
  Array.from($('#cues').children).forEach((row,n)=>{
    row.querySelector('small').textContent=n===pending?'預覽中':n===next?'下一段':''
  })
  proof()
  lock(false)
}
async function take(fade){
  if(busy||preview===program)return
  lock(true)
  const duration=Number($('#speed').value)
  if(fade&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const fades=['#program','#feed'].map(target=>{
      const incoming=pic(preview)
      $(target).querySelector('.plate').after(incoming)
      return incoming.animate([{opacity:0},{opacity:1}],{duration,fill:'forwards'}).finished
    })
    await Promise.allSettled(fades)
  }
  const action=(fade?'混合 '+duration+' ms':'直切')+'　'+cam(program)+' → '+cam(preview)
  record(action)
  const previous=program
  program=preview
  preview=previous
  if(pending!==null)next=(pending+1)%cues.length
  else if(cues[next][1]===program)next=(next+1)%cues.length
  pending=null
  $('#notice').textContent=action
  repaint()
}
$('#cut').onclick=()=>take(false)
$('#mix').onclick=()=>take(true)
$('#load').onclick=()=>select(cues[next][1],next)
$('#overlay').onclick=()=>{
  visible=!visible
  record(visible?'開啟字卡':'關閉字卡')
  repaint()
}
$('#edit').oninput=e=>{
  e.target.setCustomValidity('')
  proof()
}
function resetTitle(){
  fields.forEach((f,i)=>{f.value=title[i];f.setCustomValidity('')})
  proof()
}
$('#discard').onclick=resetTitle
$('#edit').onsubmit=e=>{
  e.preventDefault()
  if(busy)return
  const blank=fields.find(f=>!f.value.trim())
  if(blank){blank.setCustomValidity('請填入文字');blank.reportValidity();return}
  title=draft()
  record('套用字卡　'+title.join(' ／ '))
  repaint()
  location.hash='home'
}
let start=null, elapsed=0, ticker
function display(){
  const seconds=Math.floor((elapsed+(start===null?0:performance.now()-start))/1000)
  $('#clock').textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}
$('#timer').onclick=()=>{
  if(start===null){start=performance.now();ticker=setInterval(display,200)}
  else {elapsed+=performance.now()-start;start=null;clearInterval(ticker);display()}
  $('#timer').textContent=start===null?'繼續計時':'暫停計時'
  $('#timer').setAttribute('aria-pressed',String(start!==null))
}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||document.documentElement.dataset.view!=='home'||document.documentElement.classList.contains('menu-open'))return
  if(e.target.closest('input,select,textarea')||e.target.closest('button,a')&&[' ','Enter'].includes(e.key))return
  if(/^[1-4]$/.test(e.key))select(Number(e.key)-1)
  else if(e.key===' '||e.key==='Enter'){e.preventDefault();take(e.key==='Enter')}
  else if(e.key.toLowerCase()==='t')$('#overlay').click()
})
repaint()
