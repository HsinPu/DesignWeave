const {scenes,capacity,seconds,timecode}=base
const shots=new WeakMap()
const conditions=['完整觀測','窗口減半','雲層覆蓋']
let sequence=0
const valid=s=>s.trial&&s.trial.scene===s.scene&&s.trial.time===s.expose
const shutter=s=>'ISO '+s.iso+' · '+s.expose+' s'
const suggestion=s=>s.trial?('試拍 #'+s.trial.id+(valid(s)?' · 沿用設定':' · 已改拍攝條件')):'手動設定'
const night=s=>names[s.scene]+' · 第 '+(s.scene+1)+' 夜'
const schedule=s=>s.indoor?'室內選片 · 20:00 – 21:00':'21:00:00 – '+clock(1260+Math.floor(seconds(s)/60))+':'+pad(seconds(s)%60)
const summary=s=>s.indoor?[['備案',night(s)],['活動',schedule(s)],['保留設定',shutter(s)],['原規劃',s.count+' 張 · 間隔 '+s.gap+' 秒']]:
  [...base.summary(s),['試鏡',suggestion(s)],['感光度','ISO '+s.iso],['行程',schedule(s)]]
place('nights','sky',()=>table(['地點','觀測','示範亮度係數'],scenes.map(([title,minutes],i)=>[title,minutes+' 分',levels[i]]),'觀測夜比較'),
  {},{label:'觀測夜比較'})
const album=place('album','nights',()=>{
  const list=[...$('#frames').children].map(el=>shots.get(el)).filter(Boolean)
  return `<div class="stack">${list.map(r=>button('apply:'+r.id,'#'+r.id+' · '+names[r.scene]+' · ISO '+r.iso+' · '+r.time+' s 排程')).join('')||jump('camera','先存一張試拍')}
    <h3>我的觀測行程</h3>${links(records(),r=>night(r)+' · '+schedule(r))}</div>`
},{
  apply(id){
    const trial=[...$('#frames').children].map(el=>shots.get(el)).find(r=>r.id===+id)
    if(trial)open({scene:trial.scene,iso:trial.iso,expose:trial.time,trial,indoor:false,condition:0})
  }
},{where:'#frames',before:true,label:'試拍與夜間行程'})
Object.assign(p,{
  initial:{...base.initial,condition:0,indoor:false,trial:null,iso:800},
  ready(){
    for(const b of buttons)b.addEventListener('click',()=>Object.assign(draft(),{scene,indoor:false,condition:0}))
    $('#snap').addEventListener('click',()=>{
      const el=$('#frames').firstElementChild
      const trial={id:++sequence,iso:+$('#iso').value,time:+$('#time').value,scene}
      shots.set(el,trial)
      el.querySelector('p').prepend('#'+trial.id+' · ')
      el.querySelector('button').addEventListener('click',album)
      Object.assign(draft(),{scene,iso:trial.iso,expose:trial.time,trial})
    })
  },
  draw:s=>base.draw(s)+panel('當晚天候',seg(s,'condition',conditions,'觀測狀況')+
    live(line([['試鏡',suggestion(s)],['感光度','ISO '+s.iso],['計畫',s.indoor?'室內選片':capacity(s)?'拍攝序列':'請改排室內活動']]))),
  change(s,k){if(k==='condition'||k==='scene')s.indoor=false},
  issue(s){
    if(!capacity(s))return s.indoor?null:['這一夜沒有可用的觀測窗口。','改排室內選片',{indoor:true}]
    return base.issue(s)
  },
  summary,proof:s=>s.indoor?pill('無戶外拍攝','warn'):base.proof(s),
  review:s=>s.indoor?'<p>保留取景參數，今晚沒有排入快門。</p>':base.review(s),
  export:s=>({night:night(s),schedule:schedule(s),trial:s.trial,iso:s.iso,windowSeconds:capacity(s),
    exposures:s.indoor?[]:base.export(s).exposures}),
  after:()=>jump('album','回取景簿對照試拍')
})
