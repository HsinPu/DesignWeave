const $=s=>document.querySelector(s)
const shots=[
  ['月台等候','遠景','固定鏡頭',5,'留兩秒空景，從遠處帶出列車的聲音。'],
  ['傘下回望','近景','緩緩推近',4,'她聽到聲音，視線轉向畫外。'],
  ['握緊傘柄','特寫','固定鏡頭',2,'手指收緊，讓雨水打在衣袖上。'],
  ['列車進站','中景','橫向跟拍',6,'跟著車窗移動，最後留在紅傘上。']
].map(([title,scale,move,seconds,note],id)=>({id,title,scale,move,seconds,note,done:false}))
let active=shots[0], timer=null
const start=i=>shots.slice(0,i).reduce((n,s)=>n+s.seconds,0)
const total=()=>start(shots.length)
const code=s=>'01'+'ABCD'[s.id]
function el(tag,text,cls){
  const n=document.createElement(tag)
  if(text)n.textContent=text
  if(cls)n.className=cls
  return n
}
function image(s){
  const n=el('div','','plate '+'abcd'[s.id])
  n.setAttribute('role','img')
  n.setAttribute('aria-label',s.title)
  return n
}
function mark(){
  $('#cards').querySelectorAll('button').forEach((btn,i)=>{
    btn.setAttribute('aria-pressed',String(shots[i]===active))
    btn.classList.toggle('done',shots[i].done)
  })
  $('#earlier').disabled=active===shots[0]
  $('#later').disabled=active===shots.at(-1)
}
const fields=['scale','seconds','move','note']
function select(s){
  active=s
  $('#code').textContent=code(s)
  $('#title').textContent=s.title
  for(const k of fields)$('#'+k).value=s.draft?.[k]??s[k]
  $('#status').textContent=s.draft?'此鏡頭有未儲存的註記。':''
  mark()
}
function board(){
  $('#cards').replaceChildren()
  shots.forEach((s,i)=>{
    const card=el('button')
    const row=el('span','','row')
    row.append(el('i',code(s)),el('b',s.title),el('span',s.scale+'　'+s.seconds+'s','meta'))
    card.append(image(s),row)
    card.onclick=()=>select(s)
    $('#cards').append(card)
  })
  mark()
  $('#total').textContent='04 鏡　／　共 '+total()+' 秒'
  $('#scrub').max=total()-1
  $('#scrub').value=0
  progress()
}
function progress(){
  const n=shots.filter(s=>s.done).length
  $('#progress').textContent=n+' / '+shots.length+' 鏡已拍'
  $('#summary').textContent=$('#progress').textContent+'　·　成片預計 '+total()+' 秒'
  $('#tasks').replaceChildren()
  $('#paper').replaceChildren()
  for(const s of shots){
    const row=el('article'), details=el('div')
    details.append(el('h2',code(s)+'　'+s.title+'　／　'+s.seconds+' 秒'),el('p',s.scale+'　·　'+s.move+'　·　'+(s.done?'已拍':'待拍')),el('p',s.note))
    row.append(image(s),details)
    $('#paper').append(row.cloneNode(true))
    if($('#open').checked&&s.done)continue
    const check=el('input'),label=el('label')
    check.type='checkbox'
    check.checked=s.done
    check.dataset.id=s.id
    check.setAttribute('aria-label',s.title+' 已完成拍攝')
    check.onchange=()=>{
      s.done=check.checked
      mark()
      progress()
      const target=$('#tasks [data-id="'+s.id+'"]')||$('#tasks input')||$('#open')
      target.focus()
    }
    label.append(check,s.done?'已拍攝':'標為已拍')
    row.append(label)
    $('#tasks').append(row)
  }
  $('#empty').hidden=!!$('#tasks').children.length
}
$('#open').onchange=progress
$('#shot').oninput=()=>{
  active.draft=Object.fromEntries(fields.map(k=>[k,$('#'+k).value]))
  $('#status').textContent='尚未儲存，預演會使用上次的設定。'
}
$('#shot').onsubmit=e=>{
  e.preventDefault()
  for(const k of fields)active[k]=k==='seconds'?$('#seconds').valueAsNumber:$('#'+k).value.trim()
  delete active.draft
  board()
  select(active)
  $('#status').textContent='已儲存 '+code(active)
}
function reorder(delta){
  const i=shots.indexOf(active), target=i+delta
  if(target<0||target>=shots.length)return
  shots.splice(i,1)
  shots.splice(target,0,active)
  board()
  $('#status').textContent='已移至第 '+(target+1)+' 鏡'+(active.draft?'，註記尚未儲存。':'。')
}
$('#earlier').onclick=()=>reorder(-1)
$('#later').onclick=()=>reorder(1)
const scrub=$('#scrub')
const index=()=>shots.findIndex((s,i)=>Number(scrub.value)<start(i+1))
function preview(){
  const i=index(), s=shots[i]
  $('#frame').replaceChildren(image(s))
  $('#now').textContent=code(s)+'　'+s.title+'　／　'+s.move
  $('#direction').textContent=s.note
  $('#time').textContent=scrub.value+'s　/　'+total()+'s'
  $('#prev').disabled=i===0
  $('#next').disabled=i===shots.length-1
}
function stop(){
  clearInterval(timer)
  timer=null
  $('#play').textContent='播放分鏡'
}
function go(i){
  stop()
  scrub.value=start(i)
  preview()
}
$('#prev').onclick=()=>go(index()-1)
$('#next').onclick=()=>go(index()+1)
scrub.oninput=()=>{stop();preview()}
$('#play').onclick=()=>{
  if(timer!==null){stop();return}
  if(scrub.value===scrub.max)go(0)
  $('#play').textContent='暫停預演'
  timer=setInterval(()=>{
    if(scrub.value===scrub.max){stop();$('#play').textContent='重新播放';return}
    scrub.stepUp()
    preview()
  },1000)
}
document.addEventListener('siteview',e=>{stop();if(e.detail==='reel')preview()})
board()
select(active)
preview()
