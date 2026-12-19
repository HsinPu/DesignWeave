const timeline=[]
let timer=null,current=null,notice='先挑一張已確認的提示。'
const target=r=>hues.map((_,i)=>r['level'+i])
const minimum=r=>Math.max(1,Math.ceil(Math.max(...target(r).map((v,i)=>Math.abs(v-levels[i])))/30))
const power=()=>levels.map(n=>dark?0:Math.round(+$('#master').value*n/100))
const sceneName=r=>scenes[r.scene][0]
function halt(message){
  clearInterval(timer);timer=null
  if(message)notice=message
}
function blackout(){
  halt('已緊急全暗，請解除後再叫場。')
  current=null;dark=true;update()
}
function arm(i){
  halt()
  const r=records()[i]
  current={i,r,start:[...levels],position:0,duration:r.fade}
  notice='待命 · '+sceneName(r)
}
function advance(){
  if(!current||dark)return
  const c=current
  if(c.position===0&&c.duration<minimum(c.r))return halt('變化太快，至少需要 '+minimum(c.r)+' 秒。')
  c.position=Math.min(c.duration,c.position+1)
  levels=target(c.r).map((n,i)=>Math.round(c.start[i]+(n-c.start[i])*c.position/c.duration))
  selected=-1;notice=sceneName(c.r)+' · '+c.position+' / '+c.duration+' 秒'
  if(c.position===c.duration){
    halt();timeline.push({cue:c.i+1,seconds:c.duration,levels:[...levels],output:power()})
    if(String(levels)===String(scenes[c.r.scene][1]))selected=c.r.scene
    current=null
    notice='完成 · '+sceneName(c.r)
    if(records()[c.i+1]?.trigger){
      arm(c.i+1)
      timer=setInterval(()=>{advance();rack()},1000)
    }
  }
  update()
}
function interrupt(){
  halt()
  if(current){
    const c=current
    c.duration=Math.max(c.duration-c.position,1);c.start=[...levels];c.position=0
    notice='已保留手動燈位，重新確認秒數後可接回。'
  }
}
const rack=place('run','lx',()=>`<div class="stack">
  ${msg('轉場預備區',notice)}${fields([['當前輸出',power().join(' · ')],['待命',current?sceneName(current.r)+' · '+current.duration+' 秒':'無']])}
  <div class="actions">${button('dark',dark?'解除全暗':'緊急全暗')}${current&&!dark?
    button('go',timer?'暫停':'GO · 連續預演')+button('step','走一秒')+button('fix','依目前燈位調整秒數'):''}</div>
  <label>手動調光 · L01<input type="range" data-key="fader" min="0" max="100" value="${levels[0]}"></label>
  <div class="actions">${records().map((r,i)=>button('arm:'+i,'預備 '+(i+1)+' · '+sceneName(r))).join('')}${jump('workbench','新增轉場提示')}</div>
  ${timeline.map(t=>fields([['完成提示',t.cue+' · '+t.seconds+' 秒'],['通道',t.levels.join(' · ')]])).join('')}</div>`,{
    arm(i){arm(+i)},dark(){if(dark){dark=false;notice='已解除全暗';update()}else blackout()},
    go(){
      if(timer)return halt('已暫停')
      notice='預演中'
      timer=setInterval(()=>{advance();rack()},1000)
    },
    step(){halt();advance()},
    fix(){if(current){interrupt();current.duration=Math.max(current.duration,minimum(current.r));notice='已調整至 '+current.duration+' 秒'}},
    input(k,el){if(!dark){levels[0]=+el.value;selected=-1;interrupt();update()}},
    change(){return true}
  },{where:'#sequence',after:true,label:'燈光串排'})
place('patch','log',()=>`<div class="stack">${links(records(),(r,i)=>'提示 '+(i+1)+' · '+sceneName(r))}
  ${timeline.map(v=>fields([['已演提示',v.cue],['輸出',v.output.join(' · ')],['秒數',v.seconds]])).join('')}</div>`,{},{where:'#fixtures',after:true,label:'提示執行記錄'})
Object.assign(p,{
  ready(){
    window.addEventListener('hashchange',()=>halt());window.addEventListener('pagehide',()=>halt())
    document.addEventListener('visibilitychange',()=>{if(document.hidden){halt('切換分頁，已暫停');rack()}})
    for(const id of ['#go','#back','#dark','#sequence','#quick','#presets'])$(id).addEventListener('click',()=>{halt();current=null;queueMicrotask(rack)})
    $('#faders').addEventListener('input',interrupt)
  },
  draw:s=>base.draw(s)+panel('現場輸出不受預演影響',line([['目前燈位',levels.join(' · ')],['實際輸出',power().join(' · ')]])+action('blackout','緊急全暗')),
  click(s,k,args,x){if(k==='blackout')blackout();else return base.click(s,k,args,x)},
  export:r=>({scene:sceneName(r),seconds:r.fade,levels:target(r),trigger:r.trigger?'follow':'manual'}),
  after:()=>jump('run','預備或執行已存提示'),
  reset(){halt();current=null;timeline.length=0}
})
