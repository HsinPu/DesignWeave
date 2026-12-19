const {cuts,stamp}=base
const original=parts.map((v,i)=>sum(parts.slice(0,i).map(q=>q[1])))
const mapping=s=>cuts(s).map(v=>({...v,sourceIn:original[v.source-1],sourceOut:original[v.source-1]+v.length}))
const ledger=s=>table(['章節','素材','原始區間','成片區間'],mapping(s).map(v=>[esc(v.name),'S'+pad(v.source),stamp(v.sourceIn)+'–'+stamp(v.sourceOut),stamp(v.start)+'–'+stamp(v.end)]),'剪接來源對照')
let audio,node
function stopListen(){
  if(node){node.onended=null;node.stop();node.disconnect();node=null}
}
function hear(s,n){
  const [a,b]=mapping(s).slice(n,n+2)
  if(!a||!b)return
  const label=scope.querySelector('[data-junction]')
  try{
    audio??=new AudioContext()
    const hz=24000,buffer=audio.createBuffer(1,hz*2,hz),sample=buffer.getChannelData(0)
    for(let i=0;i<sample.length;i++){
      const r=i<hz?a:b,t=i/hz%1,time=t+(r===a?r.sourceOut-1:r.sourceIn)
      sample[i]=Math.sin(2*Math.PI*time*(r.source*38+140))*.09*Math.sin(Math.PI*t)
    }
    const play=audio.createBufferSource()
    node=play;play.buffer=buffer;play.connect(audio.destination)
    label.textContent='接點 '+stamp(a.end)+' · S'+pad(a.source)+' → S'+pad(b.source)
    play.onended=()=>{play.disconnect();if(node===play){node=null;label.textContent+=' · 試聽完成'}}
    audio.resume().then(()=>{if(node===play)play.start()}).catch(()=>{if(node===play)label.textContent='請確認瀏覽器音訊權限'})
  }catch{label.textContent='無法播放，仍可核對來源與剪輯表。'}
  return false
}
place('order','chapters',()=>button('edl','帶入目前訪談順序與章名'),{
  edl(){open({order:[...order,...parts.map((_,i)=>i).filter(i=>!order.includes(i))],keep:[...order],titles:parts.map(r=>r[3])})}
},{where:'#sequence',after:true})
place('proof','cut',()=>`<div class="stack">${records().map((r,i)=>`<article>${ledger(r)}${button('record:'+i,'第 '+(i+1)+' 版剪輯表')}</article>`).join('')||jump('order','調整章節')}</div>`,{},{where:'#article',after:true})
Object.assign(p,{
  initial:{...base.initial,titles:parts.map(r=>r[3])},
  ready(){window.addEventListener('pagehide',stopListen);window.addEventListener('hashchange',stopListen)},
  change:stopListen,
  draw(s){
    return base.draw(s)+panel('原始聲帶定位',ledger(s)+'<div class="row">'+mapping(s).slice(1).map((r,i)=>action('junction:'+i,'試聽接點 '+stamp(r.start))).join('')+
      action('stop-audio','停止')+'</div><p role="status" data-junction>各取接點前後一秒。不同音高標示不同素材，未收錄真人訪談。</p>')
  },
  click(s,k,args){
    stopListen()
    if(k==='junction')return hear(s,+args[0])
    if(k!=='stop-audio')base.click(s,k,args)
  },
  summary:s=>[...base.summary(s),['來源',mapping(s).map(v=>'S'+pad(v.source)).join(' → ')]],
  proof:s=>base.proof(s)+ledger(s),
  save(r){
    historyStack.push([...order]);order=cuts(r).map(v=>v.source-1)
    parts.forEach((v,i)=>{v[3]=r.titles[i]});render()
  },
  export:s=>({edits:mapping(s).map(({text,...part})=>s.notes?{...part,text}:part)}),
  after:()=>jump('proof','回查章節與聲帶來源')
})
