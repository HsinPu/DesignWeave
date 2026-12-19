const events=[
  ['林芯','09:25','邊界代理重載','逐區檢查請求佇列，維持連線直到舊工作返回。'],
  ['李謙','12:05','報表查詢堆積','核對長查詢與緩衝池。先停報表排程，再觀察使用量。'],
  ['紀茗','08:15','快取冷啟動','分批預熱，核對命中率及回源流量。'],
  ['徐穎','14:10','每日工作相撞','先暫停低優先佇列，確認五分鐘後的負載。'],
  ['羅祐','10:30','區域連線增加','比對東京與台北的請求量，保留現有路由。'],
  ['郭南','16:50','儲存網路失聯','從第二個觀測點重取樣本。無回報時保留未知，勿推算用量。'],
  ['郭南','11:40','快取鍵集中到期','依分片檢查淘汰紀錄，再安排重建時窗。'],
  ['林芯','07:50','訓練佇列累積','核對作業責任人，延後可中斷的實驗。'],
  ['紀茗','12:35','靜態資產回源','對照近一小時流量，確認快取規則已更新。']
]
const key=s=>base.nodes[s.node][0]
const index=s=>hosts.findIndex(([n])=>n===key(s))
const eventId=(s,i=index(s))=>'EV-'+pad(i+1)+'-'+s.fleet.time.replace(':','')
const follow=i=>fields([['上次事件',events[i][1]+' · '+events[i][2]],['處置人',events[i][0]]])+msg('當時的處置',events[i][3])
const label=(r,i)=>'交班 '+(i+1)+' · '+key(r)+' · '+r.fleet.time+(r.fresh?' 複測':r.unknown?' 未知':'')
const profile=place('node','past',()=>{
  const i=+$('#host').value,{state,reason}=reading(i)
  return `<div class="grid"><article><h2>${hosts[i][0]}　/　${states[state]}</h2>${follow(i)}</article>
    <article>${msg('本次觀察',reason)}${button('relay','帶入本次讀值交班')}
    <p>${records().filter(r=>key(r)===hosts[i][0]).length} 筆交班 · ${jump('alerts','事件與交班紀錄')}</p></article></div>`
},{relay(){open({unknown:false,note:events[+$('#host').value][3]})}},{label:'主機事件與前次處置'})
$('#host').addEventListener('change',profile)
place('alerts','logbook',()=>`<h2>交班簿</h2>${links(records(),label)}
  <div class="grid">${records().slice(-3).reverse().map(r=>`<article>${msg(eventId(r)+' · '+key(r),r.note)}<p>${r.unknown?'未知 · 未取得樣本':base.summary(r)[4][1]}</p></article>`).join('')}</div>`,{},{label:'交班簿'})
Object.assign(p,{
  initial:{...base.initial,unknown:false},
  enter(s,from){
    const old=s.fleet?.time
    base.enter(s,from)
    if(old!==s.fleet.time)s.unknown=false
  },
  draw(s){
    return base.draw(s)+panel(eventId(s)+'　'+key(s),follow(index(s))+
      (base.sample(s).ms==null?tick(s,'unknown','以未知狀態交接，保留缺樣'):''))
  },
  change(s,k){base.change(s,k);if(k==='node'||k==='filter')s.unknown=false},
  click(s,c){s.unknown=false;return base.click(s,c)},
  issue:s=>s.unknown&&base.sample(s).ms==null?null:base.issue(s),
  summary(s){
    const a=base.summary(s)
    if(base.sample(s).ms==null){a[4][1]='未知';a[5][1]='未知'}
    return [...a,['事件',eventId(s)],['前次處置人',events[index(s)][0]]]
  },
  save(r){r.unknown=base.sample(r).ms==null},
  after:()=>jump('alerts','從事件查回交班單'),
  export:s=>({...base.export(s),event:eventId(s),operator:events[index(s)][0]})
})
