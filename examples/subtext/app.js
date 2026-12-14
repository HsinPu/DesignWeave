'use strict'
const $ = selector => document.querySelector(selector)
const cues=[
  [0,4,'每一件玻璃都有自己的時間。','Each piece of glass has its own time.'],
  [4,8,'透過顏色，讓光有了形狀。','Color gives light a shape.'],
  [8,12,'午後的工房格外安靜。','The workshop falls quiet in the afternoon.'],
  [12,16,'直到它冷卻，才算完成。','It is only finished when it cools.']
]
let index=0
const time=s=>'00:00:'+String(s).padStart(2,'0')+'.000'
const shown=([,,zh,en])=>$('#lang').value==='both'?zh+'\n'+en:$('#lang').value==='zh'?zh:en
const escapeVtt=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function render(){
  $('#position').textContent=index+1+' / 4'
  $('#time').textContent=time(cues[index][0])
  $('#prev').disabled=!index
  $('#next').disabled=index===3
  for(const id of ['#frame','#demo']){
    $(id).className='plate '+'abcd'[index]
    const cap=$(id+' span')
    cap.textContent=shown(cues[index])
    cap.style.color=$('#ink').value
    const top=$('#place').value==='top'
    cap.style.top=top?'7%':'auto'
    cap.style.bottom=top?'auto':'7%'
  }
  for(const id of ['#lines','#pairs','#track'])$(id).replaceChildren()
  cues.forEach((cue,i)=>{
    const b=document.createElement('button')
    b.dataset.cue=i
    b.setAttribute('aria-pressed',i===index)
    b.innerHTML='<b></b><span></span><small></small>'
    b.firstChild.textContent=time(cue[0]).slice(3,8)+' → '+time(cue[1]).slice(3,8)
    b.children[1].textContent=cue[2]
    b.lastChild.textContent=cue[3]
    $('#lines').append(b)
    const copy=b.cloneNode(true)
    copy.removeAttribute('aria-pressed')
    $('#pairs').append(copy)
    const part=b.cloneNode(false)
    part.textContent=i+1
    part.style.left=cue[0]*6.25+'%'
    part.style.width=(cue[1]-cue[0])*6.25+'%'
    $('#track').append(part)
  })
  $('#vtt').textContent='WEBVTT\n\n'+cues.map(c=>`${time(c[0])} --> ${time(c[1])}\n${escapeVtt(shown(c))}`).join('\n\n')+'\n'
}
function select(i){
  index=i
  ;['start','end','zh','en'].forEach((key,j)=>{$('#'+key).value=cues[index][j]})
  $('#message').textContent=''
  render()
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-cue]')
  if(!b)return
  const proof=b.closest('#pairs')
  select(+b.dataset.cue)
  if(proof)location.hash='home'
})
$('#save').onclick=()=>{
  const a=$('#start').valueAsNumber,b=$('#end').valueAsNumber
  const zh=$('#zh').value.trim(),en=$('#en').value.trim()
  if(![a,b].every(Number.isInteger)||a>=b||a<(cues[index-1]?.[1]??0)||b>(cues[index+1]?.[0]??16)){
    $('#message').textContent='請使用整秒，避免倒置或與相鄰字幕重疊。'
    return
  }
  if(!zh||!en){$('#message').textContent='請填妥兩種語言。';return}
  cues[index]=[a,b,zh,en]
  render()
  $('#message').textContent='已套用第 '+(index+1)+' 句'
}
$('#lang').onchange=$('#ink').onchange=$('#place').onchange=render
$('#prev').onclick=()=>select(index-1)
$('#next').onclick=()=>select(index+1)
$('#download').onclick=()=>{
  const link=document.createElement('a')
  link.download='glass.vtt'
  link.href=URL.createObjectURL(new Blob([$('#vtt').textContent],{type:'text/vtt;charset=utf-8'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
select(0)
