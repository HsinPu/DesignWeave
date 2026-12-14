const $=s=>document.querySelector(s)
const tracks=['鼓組','低音','電琴','旋律']
const preset=['1010101110101010','1001100110011011','1010101010101010','0101011101010101']
const defaults=()=>preset.map(mask=>[...mask].map(x=>x==='1'))
let mix={
  bpm:96, master:75, notes:defaults(),
  strips:[82,68,55,64].map((vol,i)=>({vol,pan:[0,-12,-44,38][i],mute:false,solo:false}))
}
const banks=[null,null], rate=32000
let signals, ticks, length, engine, running=false, start=0, elapsed=0, raf
let nodes=[], merger
const frequencies=[220,261.63,329.63,392,293.66,349.23,440,523.25,174.61,220,261.63,329.63,196,246.94,293.66,392]
const wave=(f,t)=>Math.sin(2*Math.PI*f*t)
function generate(){
  ticks=Math.round(60*rate/mix.bpm)
  length=ticks*16
  signals=tracks.map((_,i)=>{
    const data=new Float32Array(length)
    let seed=17
    for(let b=0;b<16;b++){
      if(!mix.notes[i][b])continue
      const root=frequencies[b-b%4]
      for(let k=0;k<ticks;k++){
        const t=k/rate
        const envelope=Math.min(1,t*160,(ticks-k)/210)
        let sample
        if(i===0){
          seed=seed*16807%2147483647
          const drum=wave(54+72*Math.exp(-t*36),t)*Math.exp(-t*13)
          sample=.5*drum+(seed/2147483647-.5)*Math.exp(-t*35)*.32
        }
        if(i===1)sample=.32*wave(root/4,t)*Math.exp(-t*3)
        if(i===2)sample=.105*(wave(root,t)+wave(root*1.5,t)+wave(root*1.25,t))*Math.exp(-t*4)
        if(i===3)sample=.22*wave(frequencies[b]*2,t)*Math.exp(-t*6)
        data[b*ticks+k]=sample*envelope
      }
    }
    return data
  })
}
// Equal-power panning uses the same coefficients in the live graph and the WAV.
function volume(i){
  const track=mix.strips[i]
  if(track.mute||!track.solo&&mix.strips.some(t=>t.solo))return [0,0]
  const theta=(track.pan+100)*Math.PI/400
  const gain=track.vol*mix.master/10000
  return [gain*Math.cos(theta),gain*Math.sin(theta)]
}
function audible(){
  return tracks.filter((_,i)=>volume(i).some(x=>x>0)&&mix.notes[i].some(Boolean))
}
function draw(root,data,amplitude){
  let path=''
  for(let k=0;k<220;k++){
    let peak=0
    const from=Math.floor(k*length/220), end=Math.floor((k+1)*length/220)
    for(let j=from;j<end;j+=7)peak=Math.max(peak,Math.abs(data(j)))
    const h=Math.max(.35,Math.min(28,peak*amplitude))
    path+='M'+(2*k)+' '+(30-h).toFixed(1)+'v'+(2*h).toFixed(1)
  }
  root.innerHTML='<svg viewBox="0 0 440 60" preserveAspectRatio="none" aria-hidden="true"><path d="'+path+'" stroke="currentColor" stroke-width="1.4"/></svg>'
}
function update(){
  const gains=tracks.map((_,i)=>volume(i))
  mix.strips.forEach((s,i)=>{
    const root=$('#ch'+i), find=selector=>root.querySelector(selector)
    find('.volume').value=s.vol
    find('output').textContent=s.vol+'%'
    find('.balance').value=s.pan
    find('.knob').style.transform='rotate('+(s.pan*1.4)+'deg)'
    find('.read').textContent=s.pan?(s.pan<0?'左 ':'右 ')+Math.abs(s.pan):'中央'
    find('.mute').setAttribute('aria-pressed',String(s.mute))
    find('.solo').setAttribute('aria-pressed',String(s.solo))
    if(running)nodes[i].pair.forEach((gain,j)=>gain.gain.setTargetAtTime(gains[i][j],engine.currentTime,.008))
  })
  $('#tempo').textContent=mix.bpm+' BPM'
  $('#master').value=mix.master
  $('#level').textContent=mix.master+'%'
  const names=audible()
  $('#heard').textContent=names.length+' 軌可聽'
  $('#tracks').textContent=names.length?'輸出軌道　'+names.join('、'):'目前沒有可聽軌道。'
  $('#save').disabled=!names.length
  $('#settings').textContent=mix.bpm+' BPM　·　'+(length/rate)+' 秒　·　32 kHz　·　16-bit WAV'
  const weights=gains.map(([l,r])=>(l+r)*.5)
  draw($('#masterScope'),j=>signals[0][j]*weights[0]+signals[1][j]*weights[1]+signals[2][j]*weights[2]+signals[3][j]*weights[3],100)
  $('#wave').innerHTML=$('#masterScope').innerHTML
}
function rebuild(){
  generate()
  signals.forEach((data,i)=>{
    draw($('#ch'+i+' .trace'),j=>data[j],80)
    const buttons=$('#steps').children[i].querySelectorAll('button')
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(mix.notes[i][j])))
  })
  $('#bpm').value=mix.bpm
  update()
}
tracks.forEach((name,i)=>{
  const strip=document.createElement('section')
  strip.className='channel'
  strip.dataset.id=i
  strip.id='ch'+i
  strip.innerHTML='<h2><span>0'+(i+1)+'</span> '+name+'</h2><div class="trace"></div>'+
    '<div class="pan">L<i class="knob"></i>R</div>'+
    '<input class="balance" type="range" min="-100" max="100" aria-label="'+name+'聲像"><span class="read"></span>'+
    '<div class="keys"><button class="mute" aria-label="'+name+'靜音">M</button><button class="solo" aria-label="'+name+'獨聽">S</button></div>'+
    '<div class="fader"><div class="ticks"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div>'+
    '<input class="volume" aria-label="'+name+'音量" type="range" min="0" max="100"><div class="meter"><i></i></div></div><output></output>'
  const find=s=>strip.querySelector(s)
  find('.volume').oninput=e=>{mix.strips[i].vol=e.target.valueAsNumber;update()}
  find('.balance').oninput=e=>{mix.strips[i].pan=e.target.valueAsNumber;update()}
  for(const key of ['mute','solo'])find('.'+key).onclick=()=>{mix.strips[i][key]=!mix.strips[i][key];update()}
  $('#strips').append(strip)
  const row=document.createElement('article')
  row.dataset.id=i
  row.innerHTML='<h2>'+name+'</h2><div class="pads"></div>'
  for(let j=0;j<16;j++){
    const b=document.createElement('button')
    b.textContent=j+1
    b.setAttribute('aria-label',name+' 第 '+(j+1)+' 拍')
    b.onclick=()=>{mix.notes[i][j]=!mix.notes[i][j];rebuild()}
    row.lastElementChild.append(b)
  }
  $('#steps').append(row)
})
$('#master').oninput=e=>{mix.master=e.target.valueAsNumber;update()}
$('#clear').onclick=()=>{mix.strips.forEach(s=>{s.mute=s.solo=false});update()}
$('#original').onclick=()=>{mix.notes=defaults();rebuild()}
$('#bpm').onchange=e=>{mix.bpm=Number(e.target.value);rebuild()}
banks.forEach((_,i)=>{
  const row=document.createElement('article')
  row.innerHTML='<h2>快照 '+'AB'[i]+'</h2><p>尚未儲存</p><button>儲存目前混音</button><button disabled>套用</button>'
  const [save,load]=row.querySelectorAll('button')
  save.onclick=()=>{
    banks[i]=structuredClone(mix)
    row.querySelector('p').textContent=mix.bpm+' BPM　／　總音量 '+mix.master+'%　／　'+audible().length+' 軌'
    save.textContent='更新快照'
    load.disabled=false
    $('#recall').textContent='已儲存快照 '+'AB'[i]
  }
  load.onclick=()=>{mix=structuredClone(banks[i]);rebuild();$('#recall').textContent='已套用快照 '+'AB'[i]}
  $('#banks').append(row)
})
function paint(){
  const position=Math.max(0,Math.floor((engine.currentTime-start)*rate))%length
  const beat=Math.floor(position/ticks)
  $('#beat').textContent='0'+(Math.floor(beat/4)+1)+'.0'+(beat%4+1)
  nodes.forEach(({light},i)=>{
    let peak=0
    for(let j=0;j<1600;j+=5)peak=Math.max(peak,Math.abs(signals[i][(position+j)%length]))
    const gain=Math.max(...volume(i))
    light.style.setProperty('--gap',(100-Math.min(100,Math.sqrt(peak*gain)*195))+'%')
  })
  raf=requestAnimationFrame(paint)
}
function stop(reset=true){
  if(running){
    elapsed=Math.max(0,engine.currentTime-start)%(length/rate)
    for(const n of nodes){
      n.source.stop()
      n.source.disconnect()
      n.pair.forEach(g=>g.disconnect())
      n.light.style.setProperty('--gap','100%')
    }
    merger.disconnect()
    nodes=[]
    running=false
    cancelAnimationFrame(raf)
  }
  if(reset){elapsed=0;$('#beat').textContent='01.01'}
  $('#play span').textContent=elapsed?'繼續':'播放'
}
$('#play').onclick=()=>{
  if(running){stop(false);return}
  try{
    engine ||= new AudioContext()
    engine.resume().catch(()=>{stop();$('#error').textContent='請允許瀏覽器播放聲音。'})
    start=engine.currentTime+.04-elapsed
    merger=engine.createChannelMerger(2)
    merger.connect(engine.destination)
    nodes=signals.map((data,i)=>{
      const buffer=engine.createBuffer(1,length,rate)
      buffer.copyToChannel(data,0)
      const source=engine.createBufferSource()
      source.buffer=buffer
      source.loop=true
      const pair=volume(i).map((val,side)=>{
        const g=engine.createGain()
        g.gain.value=val
        source.connect(g)
        g.connect(merger,0,side)
        return g
      })
      source.start(start+elapsed,elapsed)
      return {source,pair,light:$('#ch'+i+' .meter i')}
    })
    running=true
    $('#play span').textContent='暫停'
    $('#error').textContent=''
    paint()
  }catch{
    stop()
    $('#error').textContent='此瀏覽器無法預聽，仍可匯出 WAV。'
  }
}
$('#stop').onclick=()=>stop()
document.addEventListener('siteview',()=>stop())
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(false)})
window.addEventListener('pagehide',()=>stop())
function wav(){
  const size=length*4
  const file=new DataView(new ArrayBuffer(44+size))
  function text(i,value){for(const c of value)file.setUint8(i++,c.charCodeAt(0))}
  const word=(i,n)=>file.setUint16(i,n,true)
  const number=(i,n)=>file.setUint32(i,n,true)
  text(0,'RIFF')
  number(4,36+size)
  text(8,'WAVEfmt ')
  number(16,16)
  word(20,1)
  word(22,2)
  number(24,rate)
  number(28,rate*4)
  word(32,4)
  word(34,16)
  text(36,'data')
  number(40,size)
  const gains=tracks.map((_,i)=>volume(i))
  for(let i=0;i<length;i++)for(let side=0;side<2;side++){
    let sample=0
    for(let ch=0;ch<4;ch++)sample+=signals[ch][i]*gains[ch][side]
    file.setInt16(44+4*i+side*2,Math.round(32767*Math.max(-1,Math.min(1,sample))),true)
  }
  return new Blob([file],{type:'audio/wav'})
}
$('#save').onclick=()=>{
  const link=document.createElement('a')
  const url=URL.createObjectURL(wav())
  link.href=url
  link.download='midnight-'+mix.bpm+'.wav'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
rebuild()
