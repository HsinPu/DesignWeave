const {legs,closedIndex}=base
const windows=[[480,1080],[570,1020],[600,1020],[540,930],[420,1140],[660,960]]
function schedule(s){
  const segments=legs(s)
  let start=s.begin
  return s.route.map((id,j)=>{
    const walk=segments[j-1]?.minutes||0,arrival=start+walk
    const [opening,closing]=windows[id],wait=Math.max(0,opening-arrival)
    const [name,,,,stay]=places[id]
    start=arrival+wait+stay
    return {id,name,walk,arrival,wait,stay,end:start,late:start>closing}
  })
}
const itinerary=s=>table(['地點','步行','抵達','等候','離開','閉館'],schedule(s).map(v=>[v.name,v.walk+' 分',clock(v.arrival),v.wait+' 分',clock(v.end),clock(windows[v.id][1])+(v.late?' · 超時':'')]),'開放與通行時間')
const scheduleNow=()=>({...draft(),route:route.slice(),begin:parseInt($('#hour').value)*60+(($('#hour').value.endsWith(':30'))?30:0)})
const routeKey=()=>JSON.stringify([route,$('#hour').value])
let last=''
const print=place('guide','walking',()=>{
  const v=scheduleNow()
  return `<h2>步行指引　/　${v.detour?'避開封路':'預計路線'}</h2>${itinerary(v)}
    ${line(base.export(v).legs.map(leg=>[leg.from+' → '+leg.to,leg.roads.map(x=>x.join('・')).join(' ／ ')]))}
    ${v.closed&&!v.detour?'<p>尚有封路待核對。</p>':''}${jump('workbench','查看路段與替代走法')}`
},{},{label:'列印行程'})
const stops=place('route','availability',()=>itinerary(scheduleNow())+jump('workbench','避開封路區段'))
const original=paint
function nativeTimes(){
  const s=scheduleNow(),rows=schedule(s)
  rows.forEach((v,i)=>{
    for(const k of ['short','times'])$('#'+k).children[i].querySelector('span').textContent=clock(v.arrival)
    $('#order').children[i].querySelector('b').textContent=clock(v.arrival)+'　'+v.name
  })
  const end=rows.at(-1)?.end
  if(end!=null){
    $('#total').textContent=rows.length+' 站 · '+(end-s.begin)+' 分鐘'
    $('#end').textContent='預計 '+clock(end)+' 結束'+(rows.some(v=>v.late)?' · 有閉館衝突':'')
  }
  const indexes=s.route.slice(0,1)
  for(const leg of base.export(s).legs){
    let a=leg.from
    for(const road of leg.roads){
      const b=road.find(v=>v!==a)
      indexes.push(places.findIndex(v=>v[0]===b));a=b
    }
  }
  if(!indexes.includes(-1))$('#trail').setAttribute('points',indexes.map(i=>places[i].slice(2,4).join(',')).join(' '))
  stops();print()
}
paint=()=>{original();nativeTimes()}
$('#hour').add(new Option('13:30','13:30'))
$('#hour').onchange=paint
function problem(s){
  const late=schedule(s).find(v=>v.late)
  if(!late)return
  const earlier=[810,780,600,540].find(begin=>begin<s.begin&&!schedule({...s,begin}).some(v=>v.late))
  return [late.name+' 將晚於閉館時間。',earlier?'改為 '+clock(earlier)+' 出發':'請調整順序或移除地點',earlier?{begin:earlier}:null,'begin']
}
Object.assign(p,{
  ready:paint,
  enter(s){
    if(last!==routeKey()){const a=scheduleNow();Object.assign(s,{route:a.route,begin:a.begin});last=routeKey()}
  },
  review:s=>seg(s,'begin',[540,600,780,810].map(v=>[v,clock(v)]),'出發時間')+itinerary(s),
  summary:s=>[...base.summary(s).slice(0,4),['等候',sum(schedule(s).map(v=>v.wait))+' 分鐘'],['總時間',(schedule(s).at(-1).end-s.begin)+' 分鐘']],
  draw:s=>base.draw(s)+panel('開放時間與等候',itinerary(s)+seg(s,'begin',[540,600,780,810].map(v=>[v,clock(v)]),'出發時間')),
  issue:s=>base.issue(s)||problem(s),reviewIssue:problem,
  saved(r){
    route.splice(0,route.length,...r.route)
    $('#hour').value=clock(r.begin);last=routeKey();paint()
  },
  export:s=>({...base.export(s),schedule:schedule(s),closedEdge:closedIndex(s)}),
  after:()=>jump('guide','列印目前行程')
})
