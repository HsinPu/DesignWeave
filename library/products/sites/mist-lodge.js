const {cost,nights,checkout,rooms}=base
const slots=['07:30','09:00']
const full=s=>s.month===4&&s.day===19
const shuttle=s=>!s.ride?'自行抵達':full(s)?'候補 · 尚無座位':'山腳茶站 14:10 · 退房日 11:15 返回'
const roomKey=(s,n)=>s.room+'-'+s.month+'-'+n
const keys=s=>nights(s).map(n=>roomKey(s,n))
const seats=s=>s.ride&&!full(s)?s.people:0
const signed=s=>{const n=cost(s)-s.previous;return (n>0?'+':'')+money(n)}
const items=s=>[...base.summary(s).slice(0,-1),['早餐時間',slots[s.slot]],['交通',shuttle(s)],['與上次價差',s.previous?signed(s):'首次預訂']]
const row=s=>table(['房晚','房型','小計'],nights(s).map(n=>[pad(s.month)+' / '+pad(n),rooms[s.room][0],money(rooms[s.room][1])]),'逐晚價格')
const prior=()=>stay?stay.plan?cost(stay.plan):+stay.nights*rooms[stay.room===rooms[1][0]?1:0][1]:0
const refreshItinerary=place('trip','stay',()=>{
  const r=stay?.plan
  return `<div class="stack">${r?fields(items(r))+row(r)+fields([['已保留',keys(r).length+' 房晚'],['接駁座位',seats(r)+' 位']]):msg('試排連住','可排 2 月或 4 月的行程，每次至多四晚。')}
    ${button('change',stay?'查看改期價差':'查看整月房況')}${links(records(),(r,i)=>'歷史 '+(i+1)+' · '+r.month+'/'+r.day+' · '+rooms[r.room][0])}</div>`
},{change(){editPlan()}},{where:'#itinerary',after:true,label:'住宿資源與歷史'})
function editPlan(){
  if(stay?.plan)open({...stay.plan,previous:prior(),editing:true})
  else{draft().selection=null;open({})}
}
const modify=()=>{
  if(stay?.plan)$('#edit').href='#workbench'
  else $('#edit').href='#booking'
  refreshItinerary()
}
const vehicle=s=>s.ride&&full(s)&&!s.wait?['本日接駁已滿，保留房晚，可改自駕或單獨候補。','只候補接駁',{wait:true},'ride']:null
Object.assign(p,{
  initial:{...base.initial,slot:0,wait:false,previous:0},
  ready(){
    $('#edit').addEventListener('click',e=>{
      if(stay?.plan){e.preventDefault();e.stopImmediatePropagation();editPlan()}
    },true)
    $('#action').addEventListener('click',modify)
    $('#panel').addEventListener('close',modify)
  },
  visit(s,key){if(key==='#trip')modify()},
  enter(s){
    const selected=s.selection
    if(!s.editing)base.enter(s)
    if(selected!==s.selection){s.slot=$('#time').selectedIndex;s.wait=false}
    s.editing=false;s.previous=prior()
  },
  change(s,k){base.change(s,k);if(['day','month','ride'].includes(k))s.wait=false},
  draw:s=>base.draw(s)+panel('改期試算',row(s)+line([['舊預訂',s.previous?money(s.previous):'無'],['確認後價差',s.previous?signed(s):'—'],['14:10 接駁',full(s)?'額滿 · 可候補':'有座位']])),
  summary:items,
  review:s=>base.review(s)+seg(s,'slot',slots,'用餐時間')+(s.ride&&full(s)?tick(s,'wait','只候補接駁，確定住宿'):'')+row(s),
  reviewIssue:vehicle,
  save(r){
    const summary=rooms[r.room][0]+' · '+pad(r.month)+' / '+pad(r.day)+' 至 '+checkout(r)+' · '+money(cost(r))
    stay={plan:structuredClone(r),summary,details:summary+'\n'+r.people+' 位大人 · '+slots[r.slot]+' 早餐\n'+shuttle(r)}
    itinerary();modify()
  },
  reopen(s){s.previous=prior()},
  export:r=>({roomNights:keys(r),seats:seats(r),cost:cost(r),checkout:checkout(r),delta:cost(r)-r.previous}),
  after:()=>jump('trip','我的行程與改期'),
  reset(){if(stay?.plan){stay=null;itinerary();modify()}}
})
