const {sights}=base
const order=a=>a.map(i=>sights[i]).join(' → ')
const walk=s=>s.stops.map((i,k)=>[sights[i],visits.has(i)?'已蓋章':s.rest===i?'本日休息':clock(s.arrive+35*k)+' · 逛 25 分鐘'])
const simulated=i=>{
  if(!visits.has(i))visits.add(i)
  album()
  if(visits.has(active))$('#msg').textContent='已收下「'+sights[active]+'」紀念章。'
  $('#mark').disabled=visits.has(active)
}
const itinerary=s=>{
  const old=[...visits]
  const todo=s.stops.filter(i=>!visits.has(i)&&i!==s.rest)
  const alternate=[0,1,2].find(i=>!visits.has(i)&&i!==s.rest&&!todo.includes(i))
  if(alternate!==undefined)todo.push(alternate)
  const stops=[...old,...todo]
  return {stops,stamp:stops.includes(s.stamp)?s.stamp:stops.at(-1)}
}
const collected=place('book','mail',()=>`<div class="stack">${fields([['到訪順序',order([...visits])||'還沒有郵戳']])}
  ${button('card','用已取得郵戳排版')}${links(records(),r=>r.hello+' · '+sights[r.stamp])}</div>`,{
  card(){if(visits.size)open({stops:[...visits],stamp:[...visits].at(-1)});else location.hash='spots'}
},{where:'#progress',after:true,label:'明信片與紀念冊'})
Object.assign(p,{
  initial:{...base.initial,arrive:810,rest:-1},
  ready(){$('#mark').addEventListener('click',()=>{
    draft().stops=[...new Set([...visits,...draft().stops])]
    collected()
  })},
  draw(s){
    return base.draw(s)+panel('模擬港口散步',select(s,'arrive','抵達時間',[810,900,975].map(n=>[n,clock(n)]))+
      select(s,'rest','臨時休息',[[-1,'全數開放'],...sights.map((v,i)=>[i,v])])+line(walk(s))+
      '<div class="row">'+action('walk','模擬到訪下一站')+pill(visits.size+' 枚已收集')+'</div>')
  },
  change(s,k){if(k==='visit'&&!visits.has(s.visit))base.change(s,k)},
  click(s,k){
    if(k!=='walk')return
    const i=s.stops.find(v=>!visits.has(v))
    if(i===undefined)return '已走完這條路線'
    if(i===s.rest)return '這站休息中，請調整路線'
    simulated(i)
  },
  issue(s){
    if(!visits.has(s.rest)&&s.stops.includes(s.rest))return ['路線中有休息的景點。','保留已蓋章地點並改道',itinerary(s)]
    if(!s.stops.includes(s.stamp)&&s.rest===s.stamp)return ['選取的郵戳是休息站。','換到可到訪站',itinerary(s)]
    if(!s.stops.includes(s.stamp)||s.stops.some(i=>!visits.has(i))){
      return ['尚未到訪所有選定景點，郵戳只能使用實際取得的圖樣。','模擬依序走訪並取得郵戳',v=>{
        if(!v.stops.includes(v.stamp))v.stops.push(v.stamp)
        v.stops.forEach(simulated)
      }]
    }
  },
  reviewIssue:s=>p.issue(s),
  save(r){r.collected=[...visits]},
  summary:s=>[...base.summary(s),['抵達',clock(s.arrive)]],
  export:s=>({route:s.stops.map(i=>sights[i]),postmark:sights[s.stamp],earned:s.collected.map(i=>sights[i]),message:s.hello}),
  after:()=>jump('book','回集章本看郵戳')
})
