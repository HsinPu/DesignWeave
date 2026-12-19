const queue=[],loads=nodes.map(n=>n[2]),unreachable=new Set()
let seq=0
const name=i=>nodes[i][0]
const allowed=i=>loads[i]!=null&&!paused.has(i)&&!unreachable.has(i)
const available=i=>loads[i]==null?0:24-nodes[i][2]
const reserved=i=>nodes[i][2]-loads[i]
const next=s=>nodes.findIndex((n,i)=>allowed(i)&&available(i)>=base.required(s))
const active=(s,i)=>s.gpu===i&&s.phase==='執行中'
function notify(r,event){
  const message=r.key+' · '+name(r.gpu)+' · '+event
  r.trail.push(message)
  events.unshift(['QUEUE',message])
  render()
}
function release(r){
  if(active(r,r.gpu))nodes[r.gpu][2]-=r.need
}
function run(r,what){
  if(!r)return
  if(what==='start'&&['排隊','搶占','失敗'].includes(r.phase)){
    if(!allowed(r.gpu)||available(r.gpu)<r.need){
      r.phase='失敗';notify(r,'未分配資源 · 重新選卡');return
    }
    r.phase='執行中';r.round++
    nodes[r.gpu][2]+=r.need
    notify(r,'開始第 '+r.round+' 次 · +'+r.need+' GB')
  }else if(active(r,r.gpu)&&['done','pause','fail'].includes(what)){
    release(r)
    r.phase=what==='done'?'完成':what==='pause'?'搶占':'失敗'
    r.seconds+=what==='done'?r.batch*6+12:6
    notify(r,r.phase+' · 釋放 '+r.need+' GB')
  }else if(what==='retry'&&['失敗','搶占'].includes(r.phase)){
    const dest=next(r)
    if(dest<0){notify(r,'沒有可用節點');return}
    r.gpu=dest;r.phase='排隊';notify(r,'改派 · 等待啟動')
  }
}
const show=r=>`<article class="stack"><div class="head"><h3>${r.key} · ${name(r.gpu)}　/　${r.phase}</h3><b>${r.seconds} s</b></div>
  <p>${base.models[r.model][0]}　× ${r.batch} · ${r.need} GB · ${r.phase==='完成'?'完成 '+r.batch+' 筆':'第 '+r.round+' 次執行'}</p>
  <div class="row">${r.phase==='完成'?button('record:'+r.index,'回查派工單'):active(r,r.gpu)?
    button('done:'+r.index,'完成並釋放')+button('pause:'+r.index,'搶占')+button('fail:'+r.index,'模擬失敗'):
    button('start:'+r.index,'開始執行')+(r.phase!=='排隊'?button('retry:'+r.index,'選可用卡重試'):'')}${button('detail:'+r.gpu,'卡片紀錄')}</div>
  <details><summary>派工歷程 · ${r.trail.length}</summary><ol>${r.trail.map(line=>'<li>'+line+'</li>').join('')}</ol></details></article>`
const controls={
  plan(){open({ticket:++seq,gpu:4,model:0,batch:4})},
  detail(i){$('#host').value=i;detail();location.hash='gpu';card()},
  ...Object.fromEntries(['start','pause','done','fail','retry'].map(what=>[what,i=>run(queue[+i],what)]))
}
const workload=place('jobs','runner',()=>`<div class="stack"><div class="head"><h2>本班推論任務　/　${queue.length}</h2>${button('plan','新增推論工作')}</div>
  <p>上方為機房既有等待佇列。下方工作可手動啟動，執行時才會計入各卡用量。所有時間均為模擬。</p>
  ${queue.length?queue.slice().reverse().map(show).join(''):fields(base.models.map(([n,f,b])=>[n,f+' GB ＋ 每筆 '+b+' GB']))}</div>`,controls,{label:'本班任務'})
const card=place('gpu','allocation',()=>{
  const i=+$('#host').value
  return `<div class="stack"><h2>${name(i)}　本班任務</h2>${fields([['額外占用',loads[i]===null?'缺樣':reserved(i)+' GB'],['可用',allowed(i)?available(i)+' GB':'不接單']])}
  ${queue.filter(r=>r.gpu===i).map(show).join('')}${jump('jobs','派工佇列')}</div>`
},controls,{label:'本卡工作'})
$('#host').addEventListener('change',card)
$('#dispatch').addEventListener('click',()=>{
  for(const r of queue)if(active(r,r.gpu)&&paused.has(r.gpu))run(r,'pause')
  workload()
})
$('#reset').addEventListener('click',()=>{
  for(const r of queue)if(active(r,r.gpu))run(r,'pause')
  unreachable.clear();workload()
})
function invalid(s){
  if(queue.some(r=>r.ticket===s.ticket))return ['這份工作已建立。','建立另一份',v=>{v.ticket=++seq}]
  if(!allowed(s.gpu)||base.required(s)>available(s.gpu)){
    const dest=next(s)
    return [!allowed(s.gpu)?'節點離線或已暫停。':'卡片可用量已變更。',dest<0?'請減少批量':'改派 '+name(dest),dest<0?null:{gpu:dest},'gpu']
  }
}
Object.assign(p,{
  initial:{...base.initial,ticket:0},
  draw:s=>base.draw(s)+panel('本班即時容量',line(nodes.map(([id],i)=>[id,allowed(i)?available(i)+' GB 可用 · '+reserved(i)+' GB 執行中':'暫不接單']))+
    '<small>上方為排程起點的資源快照。指派前會再次檢查空間。</small>'+action('restore','恢復模擬離線節點')),
  review:s=>base.review(s)+action('drop','模擬確認前失聯')+(unreachable.has(s.gpu)?'<p>目前節點已離線，請改派。</p>':''),
  click(s,c){if(c==='drop'){unreachable.add(s.gpu);for(const r of queue)if(active(r,s.gpu))run(r,'fail')}
    if(c==='restore')unreachable.clear()},
  issue:s=>base.issue(s)||invalid(s),
  reviewIssue:invalid,
  summary:s=>[...base.summary(s),['本班任務','J-'+(s.ticket+701)]],
  apply(r){
    const job={...r,index:queue.length,key:'J-'+(701+r.ticket),need:base.required(r),trail:[],phase:'排隊',round:0,seconds:0}
    queue.push(job);notify(job,'已佇列')
  },
  reopen(s){s.ticket=++seq},
  after:()=>jump('jobs','啟動或追蹤工作'),export:s=>({jobNumber:701+s.ticket,node:name(s.gpu),need:base.required(s),batch:s.batch}),
  reset(){for(const r of queue)release(r);queue.length=0;unreachable.clear();seq=0;render()}
})
