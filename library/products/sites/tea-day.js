const {steep}=base
const seasons=['春摘','冬摘']
const lot=r=>seasons[r.season]+' · T'+(r.tea+1)+(r.season?'W':'S')
const pots=[]
let row=-1
const activePot=()=>pots[row]
const infusion=()=>$('#infusion').selectedIndex
function drawClock(){
  if(interval)remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000))
  $('#time').textContent=pad(Math.floor(remaining/60))+':'+pad(remaining%60)
  if(!remaining)stop()
  $('#play').textContent=interval?'暫停':remaining?'開始':'再沖'
  $('#status').textContent=!remaining?'可以出湯了':interval?'浸泡中':'準備就緒'
}
function prepare(i=infusion()){
  stop();$('#infusion').selectedIndex=i;setup()
  const pot=activePot()
  $('#name + p').textContent=pot?'壺容量 '+pot.ml+' ml　／　茶葉 '+round(pot.ml/20)+' g':'壺容量 150 ml　／　茶葉 4 g'
  if(!pot)return
  remaining=pot.seconds[i]
  $('#guide').textContent=pot.temp+' °C，浸泡 '+remaining+' 秒'
  $('#current').textContent+=' · '+lot(pot)+' · '+remaining+' 秒'
  $('#note').value=pot.notes[i]
  drawClock()
}
place('leaves','harvest',()=>`<div class="grid">${teas.map(([name],i)=>`<article><h3>${name}</h3><p>春摘清雅，冬摘厚實。冬摘各泡多 5 秒。</p><div class="row">
  ${seasons.map((s,n)=>button('brew:'+i+':'+n,s)).join('')}</div></article>`).join('')}</div>`,{
  brew(i,n){open({tea:+i,season:+n,temp:teas[i][1],notes:''})}
},{label:'選擇採摘批次'})
const timeline=place('steep','pot',()=>{
  const pot=activePot()
  return pot?`<div class="stack">${msg(lot(pot),pot.ml+' ml · '+pot.temp+' °C')}
    <div class="row">${pot.seconds.map((n,i)=>button('round:'+i,(pot.notes[i]?'✓ ':'')+'第 '+(i+1)+' 泡 · '+n+' 秒')).join('')}</div>
    ${button('finish','模擬計時完成並寫手記')}</div>`:button('recipe','用這款茶調整三泡茶譜')
},{
  round(i){prepare(+i)},recipe(){open({tea:chosen,temp:teas[chosen][1]})},
  finish(){remaining=0;stop();drawClock();location.hash='journal'}
},{where:'#write',after:true,label:'本壺沖泡紀錄'})
const diary=place('journal','tastings',()=>`<div class="stack">${pots.map((v,j)=>`<article>
  <h3>${teas[v.tea][0]} · ${lot(v)}</h3>${fields(v.seconds.map((n,i)=>['第 '+(i+1)+' 泡 · '+v.temp+' °C · '+n+' 秒',v.notes[i]||'尚未記錄']))}
  <div class="row">${v.notes.map((_,i)=>button('edit:'+j+':'+i,'記第 '+(i+1)+' 泡')).join('')}${button('record:'+j,'茶譜')}</div></article>`).join('')}</div>`,{
  edit(n,i){row=+n;chosen=activePot().tea;prepare(+i);$('#note').focus()}
},{where:'#entries',before:true,label:'批次品飲紀錄'})
Object.assign(p,{
  initial:{...base.initial,season:0},
  ready(){
    for(const b of document.querySelectorAll('[data-tea]'))b.addEventListener('click',()=>{
      row=-1;prepare(0);Object.assign(draft(),{tea:chosen,temp:teas[chosen][1],season:0})
    })
    $('#reset').onclick=$('#infusion').onchange=()=>{prepare();timeline()}
    $('#play').onclick=()=>{
      if(interval){stop();drawClock();$('#status').textContent='已暫停';return}
      if(!remaining)prepare()
      deadline=Date.now()+remaining*1000;interval=setInterval(drawClock,200);drawClock()
    }
    $('form').addEventListener('submit',e=>{
      if(!activePot())return
      e.preventDefault();e.stopImmediatePropagation()
      const text=$('#note').value.trim()
      if(!text)return $('#note').focus()
      const i=infusion()
      activePot().notes[i]=text;$('#empty').hidden=true
      if(i<2)prepare(i+1)
      diary();timeline()
    },true)
  },
  draw:s=>base.draw(s)+panel('採摘批次',seg(s,'season',seasons,'季節')+line([['批次',lot(s)],['冬摘','每泡多 5 秒']])),
  summary:s=>[...base.summary(s),['批次',lot(s)]],
  save(r){
    chosen=r.tea
    row=pots.push({tea:r.tea,ml:r.ml,temp:r.temp,season:r.season,seconds:steep(r),notes:['','','']})-1
    prepare(0)
  },
  after:()=>jump('steep','依茶譜計時')+jump('journal','逐泡記錄'),
  export:s=>({lot:lot(s),temperature:s.temp,seconds:steep(s),ml:s.ml}),
  reset(){pots.length=0;row=-1;chosen=0;prepare(0);$('#empty').hidden=!!$('#entries').children.length}
})
