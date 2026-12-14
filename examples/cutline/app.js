const $ = s=>document.querySelector(s)
const fps=25, movie=$('#movie'), position=$('#position')
const assets=['稜線上的旅人','碎浪','海角燈塔','向前的腳步'].map((name,i)=>({name,frame:i,duration:300}))
const labels=['沿著海岸，往北。','聽見浪的呼吸','越過最後一座岬角','繼續走吧。']
let clips=[0,1,3,2].map(id=>({id,start:0,end:100,caption:labels[id]}))
let current=0, frame=42, playing=false, loop, epoch, muted=false
const undo=[], redo=[]
const duration=c=>c.end-c.start
const offset=i=>clips.slice(0,i).reduce((n,c)=>n+duration(c),0)
const total=()=>offset(clips.length)
const pad=(n,d=2)=>String(n).padStart(d,'0')
function time(f,srt=false){
  const seconds=Math.floor(f/fps)
  const clock=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>pad(n)).join(':')
  return clock+(srt?','+pad(f%fps*40,3):':'+pad(f%fps))
}
function node(tag,text,cls){
  const el=document.createElement(tag)
  if(text!==undefined)el.textContent=text
  if(cls)el.className=cls
  return el
}
function thumb(id){
  const asset=assets[id]
  if(asset.url)return node('div','MOV','film')
  const el=node('div','','plate '+'abcd'[id])
  el.setAttribute('role','img')
  el.setAttribute('aria-label',asset.name)
  return el
}
// Use the same five-second sound bed to produce the waveform and the audio loop.
const rate=24000, samples=new Float32Array(5*rate)
let random=521, noise=0
for(let i=0;i<samples.length;i++){
  random=random*16807%2147483647
  noise=noise*.94+(random/2147483647-.5)*.085
  samples[i]=noise*(.25+.75*Math.sin(i*Math.PI/samples.length)**2)
}
let context, source
function sound(){
  if(source){source.stop();source.disconnect();source=null}
  if(!playing||muted||!window.AudioContext)return
  context ||= new AudioContext()
  context.resume().catch(()=>{})
  source=context.createBufferSource()
  const buffer=context.createBuffer(1,samples.length,rate)
  buffer.copyToChannel(samples,0)
  source.buffer=buffer
  source.loop=true
  source.connect(context.destination)
  source.start(0,frame/fps%5)
}
function waveform(){
  let lines=''
  for(let i=0;i<500;i++){
    const start=Math.floor(i*total()/500/fps*rate)
    let peak=0
    for(let j=0;j<65;j++)peak=Math.max(peak,Math.abs(samples[(start+j)%samples.length]))
    const h=Math.min(20,peak*100+1).toFixed(2)
    lines+='M'+(i*2)+' '+(22-h)+'v'+(2*h)
  }
  $('#bed').innerHTML='<svg aria-label="合成海浪底音波形" role="img" viewBox="0 0 1000 44" preserveAspectRatio="none"><path d="'+lines+'" stroke="#64d9bc" stroke-width="1.3"/></svg>'
}
function stop(){
  playing=false
  cancelAnimationFrame(loop)
  movie.pause()
  sound()
  $('#play').setAttribute('aria-label','播放')
}
function sync(force=false){
  const c=clips[current], asset=assets[c.id]
  const changed=$('#monitor').dataset.asset!==String(c.id)
  if(changed){
    movie.pause()
    movie.hidden=!asset.url
    $('#still').hidden=!!asset.url
    if(asset.url)movie.src=asset.url
    else $('#still').replaceChildren(thumb(c.id))
    $('#monitor').dataset.asset=c.id
  }
  if(!asset.url)return
  const target=(Math.min(frame,total()-1)-offset(current)+c.start)/fps
  if(changed||force||Math.abs(movie.currentTime-target)>.16)movie.currentTime=target
  if(playing&&movie.paused){
    const url=asset.url
    movie.play().catch(err=>{
      if(err.name==='AbortError'||!playing||url!==assets[clips[current].id].url)return
      stop()
      $('#problem').textContent='無法播放此影片，請選擇瀏覽器支援的編碼。'
    })
  }
}
function inspector(){
  const c=clips[current], asset=assets[c.id]
  $('#name').textContent=asset.name
  $('#editing').textContent=pad(current+1)+' / '+pad(clips.length)
  $('#start').value=(c.start/fps).toFixed(2)
  $('#end').value=(c.end/fps).toFixed(2)
  $('#start').max=(asset.duration-1)/fps
  $('#end').max=asset.duration/fps
  $('#caption').value=c.caption
  $('#warning').textContent=''
  $('#earlier').disabled=!current
  $('#later').disabled=current===clips.length-1
  $('#remove').disabled=clips.length===1
  Array.from($('#clips').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)))
}
function seek(value,refresh=false){
  frame=Math.max(0,Math.min(value,total()))
  const i=clips.findIndex((c,k)=>offset(k+1)>frame)
  const selected=i<0?clips.length-1:i
  const changed=selected!==current
  current=selected
  if(refresh||changed)inspector()
  $('#text').textContent=clips[current].caption
  position.value=frame
  $('#tc').textContent=time(frame)
  position.setAttribute('aria-valuetext',time(frame))
  $('#needle').style.left=100*frame/total()+'%'
  const scroller=$('#scroll')
  const x=scroller.scrollWidth*frame/total()
  if(x<scroller.scrollLeft||x>scroller.scrollLeft+scroller.clientWidth)scroller.scrollLeft=x-scroller.clientWidth/2
  sync(!playing||changed)
}
function tick(){
  if(!playing)return
  const f=Math.floor((performance.now()-epoch)*fps/1000)
  if(f!==frame)seek(f)
  if(frame>=total())stop()
  else loop=requestAnimationFrame(tick)
}
function play(){
  if(playing){stop();return}
  if(frame===total())seek(0)
  $('#problem').textContent=''
  epoch=performance.now()-frame/fps*1000
  playing=true
  $('#play').setAttribute('aria-label','暫停')
  sync(true)
  sound()
  tick()
}
function focusClip(i){
  stop()
  seek(offset(i),true)
  $('#status').textContent='已選取片段 '+pad(i+1)
}
function render(){
  const length=total()
  $('#clips').replaceChildren()
  $('#subs').replaceChildren()
  $('#list').replaceChildren()
  clips.forEach((c,i)=>{
    const asset=assets[c.id]
    const width=(duration(c)*100/length)+'%'
    const b=node('button')
    b.style.width=width
    b.title=asset.name
    b.setAttribute('aria-label','片段 '+(i+1)+' '+asset.name)
    const strip=node('div','','strip')
    for(let j=0;j<Math.ceil(80*duration(c)/length);j++)strip.append(thumb(c.id))
    b.append(node('span',pad(i+1)+'　'+asset.name),strip)
    b.onclick=()=>focusClip(i)
    $('#clips').append(b)
    const label=node('span',c.caption)
    label.style.width=width
    $('#subs').append(label)
    const link=node('a')
    link.href='#home'
    link.append(node('small',time(offset(i))+' – '+time(offset(i+1))),node('span',c.caption||'（無字幕）'))
    link.onclick=()=>focusClip(i)
    $('#list').append(link)
  })
  position.max=length
  $('#ticks').replaceChildren(...Array.from({length:5},(_,i)=>node('span',(i*length/4/fps).toFixed(1))))
  $('#segments').textContent=clips.length+' 段'
  $('#total').textContent=time(length)
  $('#undo').disabled=!undo.length
  $('#redo').disabled=!redo.length
  const subtitles=clips.filter(c=>c.caption).length
  $('#summary').textContent='海岸線　／　'+clips.length+' 段　·　'+subtitles+' 條字幕　·　'+time(length)+'　／　25 fps'
  $('#srt').disabled=!subtitles
  waveform()
  seek(frame,true)
}
function snapshot(){
  return {clips:clips.map(c=>({...c})),frame}
}
function remember(){
  stop()
  undo.push(snapshot())
  if(undo.length>50)undo.shift()
  redo.length=0
}
function restore(from,to,action){
  if(!from.length)return
  stop()
  to.push(snapshot())
  const previous=from.pop()
  clips=previous.clips
  frame=previous.frame
  render()
  $('#status').textContent=action
}
function split(){
  stop()
  const c=clips[current], point=frame-offset(current)
  if(clips.length>=24){$('#status').textContent='已達 24 段上限';return}
  if(point<=0||point>=duration(c)){$('#status').textContent='請移到片段內再切割';return}
  remember()
  clips.splice(current,1,{...c,end:c.start+point},{...c,start:c.start+point})
  render()
  $('#status').textContent='已在 '+time(frame)+' 切割'
}
function move(delta){
  const target=current+delta
  if(target<0||target>=clips.length)return
  remember()
  const [c]=clips.splice(current,1)
  clips.splice(target,0,c)
  frame=offset(target)
  render()
  $('#status').textContent='移至片段 '+pad(target+1)
}
$('#earlier').onclick=()=>move(-1)
$('#later').onclick=()=>move(1)
$('#remove').onclick=()=>{
  if(clips.length===1)return
  remember()
  clips.splice(current,1)
  frame=offset(Math.min(current,clips.length-1))
  render()
  $('#status').textContent='已移除，可復原'
}
$('#edit').onfocusin=stop
$('#edit').onsubmit=e=>{
  e.preventDefault()
  const c=clips[current]
  const start=Math.round($('#start').valueAsNumber*fps)
  const end=Math.round($('#end').valueAsNumber*fps)
  const caption=$('#caption').value.trim()
  if(start>=end){$('#warning').textContent='出點必須晚於入點。';return}
  remember()
  Object.assign(c,{start,end,caption})
  frame=offset(current)
  render()
  $('#status').textContent='已套用片段'
}
$('#reset').onclick=inspector
$('#split').onclick=split
$('#undo').onclick=()=>restore(undo,redo,'已復原')
$('#redo').onclick=()=>restore(redo,undo,'已重做')
position.oninput=()=>{stop();seek(Number(position.value))}
$('#zoom').onchange=e=>{$('#reel').style.width=e.target.value*100+'%';seek(frame)}
$('#play').onclick=play
$('#back').onclick=()=>{stop();seek(frame-1)}
$('#forward').onclick=()=>{stop();seek(frame+1)}
$('#mute').onclick=()=>{
  muted=!muted
  $('#mute').setAttribute('aria-pressed',String(muted))
  $('#mute span').textContent=muted?'靜音':'底音'
  $('#bed').style.opacity=muted?'.36':'1'
  sound()
}
function message(text){
  $('#error').textContent=$('#libError').textContent=text
}
function add(id){
  if(clips.length>=24){message('最多 24 個片段，請先移除一段。');return}
  message('')
  remember()
  frame=total()
  clips.push({id,start:0,end:assets[id].url?assets[id].duration:100,caption:''})
  render()
  $('#status').textContent='已加入片尾'
  if(document.documentElement.dataset.view!=='home')location.hash='home'
}
function library(){
  $('#media').replaceChildren()
  $('#collection').replaceChildren()
  $('#size').textContent=assets.length+' 個素材'
  assets.forEach((asset,i)=>{
    const btn=node('button')
    btn.append(thumb(i),node('span',asset.name))
    btn.title='加入片尾　'+asset.name
    btn.setAttribute('aria-label',btn.title)
    btn.onclick=()=>add(i)
    $('#media').append(btn)
    const article=node('article'), append=node('button','＋ 加入片尾','flat')
    append.onclick=()=>add(i)
    article.append(thumb(i),node('h3',asset.name),node('p',asset.url?'影片　'+time(asset.duration):'定格　／　預設 4 秒'),append)
    $('#collection').append(article)
  })
}
const file=$('#file')
$('#import').onclick=$('#choose').onclick=()=>{
  stop()
  if(clips.length===24){message('最多 24 個片段，請先移除一段。');return}
  file.click()
}
file.onchange=async()=>{
  const input=file.files[0]
  file.value=''
  if(!input)return
  const url=URL.createObjectURL(input)
  const probe=document.createElement('video')
  probe.preload='metadata'
  $('#import').disabled=$('#choose').disabled=true
  message('正在檢查影片…')
  let timeout
  try{
    await new Promise((resolve,reject)=>{
      timeout=setTimeout(reject,10000)
      probe.onloadedmetadata=resolve
      probe.onerror=reject
      probe.src=url
    })
    const duration=Math.floor(probe.duration*fps)
    if(!probe.videoWidth||!Number.isFinite(duration)||duration<1||probe.duration>600)throw Error()
    const index=assets.push({name:input.name,url,duration})-1
    library()
    add(index)
  }catch{
    URL.revokeObjectURL(url)
    message('無法讀取。請選用 0.04 秒到 10 分鐘、具有時長資訊的本機影片。')
  }finally{
    clearTimeout(timeout)
    probe.removeAttribute('src')
    probe.load()
    $('#import').disabled=$('#choose').disabled=false
  }
}
function download(extension,text){
  const link=node('a')
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  link.href=url
  link.download='coastline.'+extension
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
$('#json').onclick=()=>download('json',JSON.stringify({fps,frames:total(),clips:clips.map((c,i)=>({
  source:assets[c.id].name,type:assets[c.id].url?'movie':'still',sourceIn:c.start,sourceOutExclusive:c.end,
  timelineIn:offset(i),timelineOutExclusive:offset(i+1),caption:c.caption
}))},null,2))
$('#srt').onclick=()=>{
  let n=0
  download('srt',clips.flatMap((c,i)=>c.caption?
    [String(++n),time(offset(i),true)+' --> '+time(offset(i+1),true),c.caption,'']:[]).join('\r\n'))
}
document.addEventListener('siteview',e=>{
  stop()
  if(e.detail==='home')seek(frame)
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
document.addEventListener('keydown',e=>{
  if(document.documentElement.dataset.view!=='home'||document.documentElement.classList.contains('menu-open')||e.target.closest('input,select,textarea')||e.altKey)return
  if(e.metaKey||e.ctrlKey){
    if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}
    return
  }
  if(e.key===' '&&!e.target.closest('a,button')){e.preventDefault();if(!e.repeat)play()}
  if(e.key==='s'&&!e.repeat)split()
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();$(e.key==='ArrowLeft'?'#back':'#forward').click()}
})
library()
render()
