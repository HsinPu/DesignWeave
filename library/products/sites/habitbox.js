const {habits,weekTotal,daySum}=base
const dates=s=>Array.from({length:7},(_,d)=>new Date(Date.UTC(2026,3,s.week+d)).toISOString().slice(0,10))
function sync(s){
  for(let i=habits.length;i<items.length;i++)habits.push([items[i].title,10])
  while(s.plans.length<habits.length)s.plans.push([])
}
const pauses=new Map()
const plan=()=>records().at(-1)
const overview=s=>{
  const labels=dates(s)
  const covered=new Set()
  const rows=s.plans.flatMap((days,i)=>days.slice().sort().map(d=>{
    const id=labels[d]+'/'+i
    if(covered.has(id))return ''
    covered.add(id)
    const stopped=pauses.get(id)
    return `<div class="head"><span>${labels[d].slice(5)} · ${esc(habits[i][0])}　${stopped?'暫停，不列入目標':habits[i][1]+' 分'}</span>
      ${button('pause:'+id,stopped?'恢復':'暫停')}</div>`
  }))
  const mins=sum(s.plans.map((days,i)=>days.filter(d=>!pauses.get(labels[d]+'/'+i)).length*habits[i][1]))
  return `<div class="stack"><h2>${labels[0]} 起　/　已排 ${weekTotal(s)} 分鐘</h2><output>有效目標 ${mins} 分鐘 · ${rows.length} 個安排</output>${rows.join('')}</div>`
}
place('review','targets',()=>{
  const r=plan()
  return `<div class="stack"><h2>從本週調整下週</h2><div class="grid">${items.map((v,i)=>{
    const count=sum(v.days)
    return `<article>${msg(v.title,count+' / '+v.goal+' 天 · 達成 '+round(Math.min(1,count/v.goal)*100)+'%')}${button('plan:'+i,(count<v.goal?'調整':'延續')+'下週')}</article>`
  }).join('')}</div>${r?overview(r):''}${links(records(),r=>dates(r)[0]+' · '+r.info[0][1])}</div>`
},{plan(i){sync(draft());open({focus:+i})},pause(id){pauses.set(id,!pauses.get(id))}},{label:'下週安排'})
Object.assign(p,{
  initial:{...base.initial,week:13},
  enter:sync,
  draw:s=>seg(s,'week',[[13,'4/13–19'],[20,'4/20–26'],[27,'4/27–5/3']],'排程週')+
    base.draw(s)+panel('調整重點',msg(habits[s.focus][0],'單純移動會保留總分鐘，按下格子則會新增或移除。新增的自訂習慣以每次 10 分鐘估算。')+
      line(dates(s).map((v,d)=>[v,daySum(s,d)+' / '+s.budget+' 分']))),
  issue(s){
    const gap=weekTotal(s)-s.budget*7
    if(gap>0)return ['整週缺少 '+gap+' 分鐘，原排程保持不變。','返回原排程']
    const e=base.issue(s)
    if(e?.[1]==='改用下一級時間上限'){
      const lack=Math.max(weekTotal(s)-s.budget*7,...dates(s).map((_,d)=>daySum(s,d)-s.budget))
      return ['找不到可移動的空檔。至少缺少 '+lack+' 分鐘，仍保留原排程。','返回原排程']
    }
    return e
  },
  apply(r){
    r.info=[...base.summary(r),['排程週',dates(r)[0]]]
    r.days=dates(r).map((date,d)=>[date,daySum(r,d)])
    r.selected=base.export(r)
  },
  receipt:r=>line(r.days.map(([date,n])=>[date,n+' 分'])),
  summary:s=>s.info||base.summary(s),
  reopen(s){delete s.info;sync(s)},
  export:r=>({...r.selected,dates:r.days}),
  after:()=>jump('review','檢視有效目標與暫停日'),reset(){pauses.clear()}
})
