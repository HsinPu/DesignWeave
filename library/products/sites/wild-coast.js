const {schedule,backAt}=base
const bags=()=>[...$('#kit').querySelectorAll('label')].filter(v=>v.querySelector('input').checked).map(v=>v.textContent)
const distance=s=>round(trails[s.trail].km[s.stop]*2,1)
function start(i){open({trail:+i,stop:2,closed:false,equipment:bags()})}
for(const [i,t] of trails.entries())place(t.id,'walk-'+i,()=>button('turn','比較折返點與日落'),{turn:()=>start(i)},{where:page(t.id).querySelector('.profile'),after:true})
const routeView=place('plan','back',()=>`<div class="stack">${msg('折返路書','上方合計為整條步道單程。以下路書按折返點計算來回與休息。')}
  <div class="row">${plan.map(t=>button('edit:'+trails.indexOf(t),t.name+' · 安排折返')).join('')||jump('routes','加入步道')}</div>
  ${records().map((r,i)=>`<article>${msg(trails[r.trail].name+' · '+distance(r)+' km',r.equipment.join('、')||'製表時尚未勾選裝備')}
    ${fields(schedule(r).map(k=>[(k.turn?'折返 · ':'')+k.place,clock(k.time)+' · '+k.height+' m']))}
    ${button('record:'+i,'查看路書 '+(i+1))}</article>`).join('')}</div>`,
  {edit:start},{where:'#totals',after:true})
place('gear','pack',()=>`<div class="row">${plan.map(t=>button('edit:'+trails.indexOf(t),'帶裝備到'+t.name)).join('')||jump('routes','先挑選步道')}</div>`,{edit:start},{where:$('#unpack').parentElement,after:true})
Object.assign(p,{
  initial:{...base.initial,closed:false,equipment:[]},
  ready(){
    $('#trip').addEventListener('click',()=>{if(plan.length)draft().trail=trails.indexOf(plan[0]);routeView()})
    for(const button of document.querySelectorAll('[data-trail]'))button.addEventListener('click',()=>{
      draft().trail=trails.findIndex(v=>v.id===button.dataset.trail)
    })
  },
  enter(s){s.equipment=bags()},
  draw(s){
    return base.draw(s)+panel('裝備與路況',line([['已整理',s.equipment.join('、')||'尚無'],['折返距離',distance(s)+' km']])+
      tick(s,'closed','模擬從第二段開始封閉')+jump('gear','檢查裝備清單'))
  },
  issue(s){
    if(s.closed&&s.stop>=2)return ['第二段起封閉。','在第一站折返，保留配速',{stop:1},'stop']
    return base.issue(s)
  },
  summary:s=>[...base.summary(s),['來回',distance(s)+' km'],['裝備',s.equipment.join('、')||'未勾選']],
  export:s=>({...base.export(s),distance:distance(s),pace:s.pace,rest:s.rest,minutes:backAt(s)-s.start,equipment:s.equipment}),
  after:()=>jump('plan','對照每一段時間')
})
