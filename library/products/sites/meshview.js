const phases=['平日 09:00','尖峰 17:30','故障 17:45','雙路中斷 17:48','恢復 17:55']
const currentPhase=i=>[[2,2,2,2,2],[42,48,43,43,42],[44,54,52,52,46],[36,48,39,null,38],[71,108,null,null,78]][i]
const lossRows=[[0,0,0,0,0],[0,.1,0,0,0],[.1,.5,.3,.3,.1],[0,.2,0,100,0],[0,2.4,100,100,0]]
const historyFor=(i,period)=>({zone:zones[i][0],period:phases[period],delay:currentPhase(i)[period],loss:lossRows[i][period],
  bw:currentPhase(i)[period]===null?0:Math.floor([1500,900,520,850,780][i]*(period===1?.6:1))})
const detail=(i,period)=>{
  const h=historyFor(i,period)
  return [h.zone,h.delay==null?'斷線':h.delay+' ms',h.loss+'%',h.bw+' Mbps']
}
let period=2
const segments=s=>base.paths[s.route].map(i=>{
  const [a,b,ms,speed]=base.links[i]
  const blocked=s.period===3||(!i&&s.period===2)
  const delay=blocked?null:!i?currentPhase(4)[s.period]:ms+[-3,12,0,0,-1][s.period]
  const mbps=blocked?0:Math.floor((!i?780:speed)*(s.period===1?.6:1))
  return {from:zones[a][1],to:zones[b][1],ms:delay,mbps}
})
const metrics=s=>{
  const hops=segments(s),limit=Math.min(...hops.map(r=>r.mbps))
  return {hops,limit,ms:limit?sum(hops.map(r=>r.ms)):null}
}
const load=s=>metrics(s).limit?metrics(s).ms+' ms':'無可用路線'
const tableOf=s=>table(['來源','接收端','延遲','頻寬'],metrics(s).hops.map(h=>[h.from,h.to,h.ms===null?'—':h.ms+' ms',h.mbps+' Mbps']),'分段路徑')
place('routes','eras',()=>`<div class="stack"><h2>台北至新加坡　/　事故回播</h2><div class="row">${phases.map((v,i)=>button('phase:'+i,(period===i?'● ':'')+v)).join('')}</div>
  <output>${phases[period]} · ${period===3?'所有出口失聯，最後可用為 17:45 經香港 82 ms':period===2?'直連無回應，最後樣本 17:30 量得 108 ms':'新加坡直連 '+currentPhase(4)[period]+' ms'}</output>
  ${table(['區域','直達延遲','丟包','可用頻寬'],zones.map((_,i)=>detail(i,period)),'區域監測')}
  ${button('try','依此時段試走備援')}</div>`,
  {phase:i=>{period=+i},try(){open({period,route:period===2?1:0})}},{label:'時段對照'})
place('history','drills',()=>`<h2>演練封存</h2>${links(records(),r=>phases[r.period]+' · '+base.routeName(r.route)+' · '+load(r))}
  <div class="grid">${zones.map(([name],i)=>`<article>${msg(name,'五次區域直連取樣 · × 為失聯')}${graph(currentPhase(i),name,' ms')}
  ${fields(phases.map((v,j)=>[v,detail(i,j).slice(1,3).join(' ／ ')]))}</article>`).join('')}</div>`)
Object.assign(p,{
  initial:{...base.initial,period:2},
  draw(s){
    const header=seg(s,'period',phases,'量測時間')
    return header+split(panel('當班紀錄　/　'+phases[s.period],tableOf(s)+
      (s.period===3?'<p>17:48 中斷。最後可用為 17:45 經香港，先前讀值不計入本次。</p>':
       s.period===2?base.proof(s):table(['區域','延遲','丟包','容量'],zones.map((_,i)=>detail(i,s.period)),'區域直連'))),
      panel('備援路徑',base.paths.map((_,i)=>choice('route',i,s.route,'<b>'+base.routeName(i)+'</b>'+load({...s,route:i}),'route')).join('')+
      range(s,'demand','所需頻寬',100,800,' Mbps',20)+live(facts(['延遲',load(s)],['最窄頻寬',metrics(s).limit+' Mbps'],['尚餘',metrics(s).limit?metrics(s).limit-s.demand+' Mbps':'—']))))
  },
  issue(s){
    if(s.period===3)return ['兩路均中斷。等待新取樣。','前往 17:55 恢復點',{period:4,route:0},'period']
    if(!metrics(s).limit)return ['直連目前中斷。','改經香港',{route:1},'route']
    if(s.demand>metrics(s).limit)return ['超過可用頻寬。','調整到最近整級',{demand:Math.floor(metrics(s).limit/20)*20},'demand']
  },
  proof:tableOf,
  summary:s=>[['時段',phases[s.period]],['路徑',base.routeName(s.route)],['路徑延遲',load(s)],['最窄頻寬',metrics(s).limit+' Mbps'],['需求',s.demand+' Mbps'],['保留時間',[5,15,30][s.minutes]+' 分鐘']],
  after:()=>jump('history','檢視路徑歷史'),export:s=>({segments:segments(s),period:phases[s.period]})
})
