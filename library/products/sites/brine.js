const {matchesTide,tideDays,lessons,oceanTime,tides}=base
const roster=new Map(),closed=new Set()
const staff=['小原','小雨','貝克']
const where=['浪校木棧板','東側器材屋','北面涼亭']
let active=null
const key=s=>[s.day,s.course,s.slot].join('-')
const coach=s=>staff[(s.day+s.course+s.slot)%3]
const free=s=>(s.course?3:6)-sum([...roster.values()].filter(r=>key(r)===key(s)).map(r=>r.people))
const fits=s=>matchesTide(s,s.slot)&&!closed.has(key(s))&&free(s)>=s.people&&(6+s.slot)*60-20>=s.earliest
function findNext(s){
  for(const delta of [0,1,2])for(let n=1;n<=12;n++){
    const v={...s,day:(s.day+delta)%3,slot:(s.slot+n)%12}
    if(fits(v))return {day:v.day,slot:v.slot}
  }
}
const fee=s=>lessons[s.course][3]*s.people
const summary=s=>[...base.summary(s).slice(0,4),['教練',coach(s)],['集合點',where[s.day]],['人數',s.people+' 人'],['示範費用',money(fee(s))]]
function chooseClass(){
  const s=draft();s.day=day;s.course=type
  if(s.course&&s.people>3)s.people=3
  if(!fits(s))Object.assign(s,findNext(s))
  active=null
}
function notify(){
  const r=roster.get(active)
  if(!r){render();$('#meet').textContent='參考安排（尚未選定預約） · '+$('#meet').textContent;return}
  $('#meet').textContent=tideDays[r.day]+' · '+lesson[r.course]+' · '+clock((6+r.slot)*60-20)+' 於'+where[r.day]+'集合。'+oceanTime(r.slot)+' 開始。'
}
place('lessons','school',()=>`<div class="stack">${msg('確認課程名額','畫面上方為課種單價。依可到時間與人數安排練習，費用已含借板。')}
  ${button('choose','安排此日與班別')}</div>`,{choose(){chooseClass();open({})}},{where:'#detail',after:true})
place('plan','notice',()=>`<div class="stack">${[...roster].map(([n,r])=>`<article>${fields(summary(r))}${fields([['本時段剩餘',free(r)+' 位']])}
  <div class="row">${button('record:'+n,'原通知')}${button('cancel:'+n,'取消這堂課')}</div></article>`).join('')||'尚未保留場次。'}</div>`,{
  cancel(i){roster.delete(+i);if(active===+i)active=null;notify()}
},{where:'#meet',after:true,label:'已留的練習課'})
Object.assign(p,{
  initial:{...base.initial,people:1,earliest:420},
  ready(){for(const control of [...dates,...courses])control.addEventListener('click',chooseClass)},
  visit(s,k){if(k==='#plan')notify()},
  draw(s){
    return base.draw(s)+panel('課前安排',seg(s,'people',[1,2,3].map(i=>[i,i+' 人']),'同組人數')+
      select(s,'earliest','最早可集合',[360,420,540,660,780].map(n=>[n,clock(n)]))+
      line([['示範教練',coach(s)],['名額',closed.has(key(s))?'停課':free(s)+' 位'],['場地',where[s.day]],['總價',money(fee(s))]])+
      action('storm','模擬本場停課'))
  },
  click(s,k){
    if(k==='storm'){
      closed.add(key(s))
      for(const [n,r] of roster)if(key(r)===key(s)){roster.delete(n);if(active===n)active=null}
    }else if(k==='next-tide')Object.assign(s,findNext(s))
  },
  issue(s){
    if(fits(s))return
    const next=findNext(s)
    const reason=closed.has(key(s))?'本場停課。':free(s)<s.people?'名額不足。':'時段不符合示範條件或到場時間。'
    return [reason,next?'改為 '+tideDays[next.day]+' '+oceanTime(next.slot)+' · '+coach({...s,...next}):'提早抵達',next||{earliest:360},'slot']
  },
  review:s=>tick(s,'rental','借用課程附的板子')+line([['集合點',where[s.day]],['示範潮高',tides[s.day][s.slot]+' cm']]),
  reviewIssue:s=>p.issue(s),summary,
  save(r){day=r.day;type=r.course;render();active=records().length;roster.set(active,structuredClone(r));notify()},
  export:r=>({day:tideDays[r.day],meet:clock((6+r.slot)*60-20),time:oceanTime(r.slot),place:where[r.day],coach:coach(r),people:r.people,total:fee(r)}),
  after:()=>jump('plan','課前通知與裝備清單'),
  reset(){closed.clear();roster.clear();active=null;notify()}
})
