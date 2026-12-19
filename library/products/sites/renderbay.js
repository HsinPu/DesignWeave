const {jobs,machines,dispatch,missing}=base
const batches=new Map()
const expand=([lo,hi])=>Array.from({length:hi-lo+1},(_,i)=>lo+i)
const sorted=items=>[...items].sort((a,b)=>a-b)
function group(numbers){
  const ranges=[]
  for(const n of sorted(numbers)){
    if(ranges.at(-1)?.[1]===n-1)ranges.at(-1)[1]=n
    else ranges.push([n,n])
  }
  return ranges
}
const list=a=>group(a).map(([x,y])=>'F'+pad(x)+(x===y?'':'–'+pad(y))).join('、')||'無'
const state=b=>[['完成',b.done.size+' / '+b.total],['未派送',list(b.todo)],['處理中',list(b.active)],
  ['節點',b.active.length?machines[b.worker][0]:'閒置'],['確認回報',b.reported.length+' 格']]
function staged(i){
  const b=batches.get(i)
  const ranges=b?group(b.todo):jobs[i][1]
  return {job:i,ranges,chunks:ranges.map((_,j)=>j),total:items[i].total,worker:b?.worker===0?2:0}
}
function reconcile(b){
  const job=items[b.id]
  job.count=b.done.size;job.state=job.count===job.total?3:2
  delete job.station
  render()
  document.querySelectorAll('[data-job="'+b.id+'"]').forEach(el=>{el.disabled=true;el.textContent='補算中'})
  pixels()
}
function pixels(){
  const b=batches.get(+$('#project').value)
  if(b)[...$('#pixels').children].forEach((el,i)=>{el.classList.toggle('ok',b.done.has(i+1));el.title='F'+pad(i+1)+(b.done.has(i+1)?' 完成':b.active.includes(i+1)?' 處理中':' 未派送')})
}
const refreshGaps=place('frames','missing',()=>{
  const i=+$('#project').value,b=batches.get(i)
  return `<div class="stack">${msg(titles[i]+' · 缺格核對','模擬工作結算後檢查缺口。確認派送後更新本專案，其餘格視為已收齊。')}
    ${b?fields(state(b)):fields([['發現缺格',list(missing({job:i}))]])}
    ${!b||b.todo.size?button('audit','挑選缺口'):''} ${jump('nodes','追蹤補算節點')}</div>`
},{audit(){open(staged(+$('#project').value))}},{where:'#pixels',after:true,label:'影格狀態'})
place('nodes','workers',()=>`<div class="stack">${[...batches.values()].map(b=>`<article>
  <h3>${titles[b.id]}</h3>${fields(state(b))}<div class="row">
  ${b.active.length?button('tick:'+b.id,'回報三格')+button('offline:'+b.id,'模擬節點斷線')+button('finish:'+b.id,'收齊已派送影格'):''}
  ${b.todo.size&&!b.active.length?button('retry:'+b.id,'只改派未完成格'):''}${button('view:'+b.id,'檢查影格分布')}</div></article>`).join('')||jump('frames','檢查專案')}</div>`,{
    tick(i){advanceBatch(+i,3)},finish(i){advanceBatch(+i,Infinity)},
    offline(i){const b=batches.get(+i);for(const n of b.active)b.todo.add(n);b.active=[];reconcile(b)},
    retry(i){open(staged(+i))},
    view(i){$('#project').value=i;frames();location.hash='frames'}
  },{where:'#farm',after:true,label:'補算節點'})
place('done','results',()=>[...batches.values()].filter(b=>b.done.size===b.total).map(b=>fields([['作品',titles[b.id]],...state(b),['補算範圍',list(b.reported)]])).join('')||jump('nodes','查補算進度'))
function advanceBatch(id,n){
  const b=batches.get(id)
  for(const v of b.active.splice(0,n)){b.done.add(v);b.reported.push(v)}
  reconcile(b)
}
function issue(s){
  const batch=batches.get(s.job)
  if(s.replay&&batch)return null
  if(batch?.active.length)return ['此專案仍有處理中影格。','請到工作站先完成或中斷']
  const occupied=[...batches.values()].find(v=>v.id!==s.job&&v.worker===s.worker&&v.active.length)
  if(occupied)return ['該節點正在替另一項工作補算。','改派其他可用節點',{worker:s.worker?0:2}]
  const fresh=staged(s.job)
  if(!fresh.ranges.length)return ['所有影格都已完成，請改看其他專案。']
  if(JSON.stringify(fresh.ranges)!==JSON.stringify(s.ranges))return ['影格清單已更新。','載入目前缺格',fresh]
  return base.issue(s)
}
Object.assign(p,{
  initial:{...base.initial,...staged(0),replay:false},
  ready(){
    $('#project').addEventListener('change',()=>{pixels();refreshGaps()})
    $('#reset').addEventListener('click',()=>{batches.clear();Object.assign(draft(),staged(0),{replay:false})})
    document.addEventListener('click',e=>{
      const b=e.target.closest('[data-job]')
      if(b&&batches.has(+b.dataset.job))e.stopImmediatePropagation()
    },true)
  },
  visit(s,k){if(k==='#frames')pixels()},
  enter(s){if(!s.replay&&!s.ranges.length)Object.assign(s,staged(s.job))},
  change(s,k){if(k==='job')Object.assign(s,staged(s.job),{replay:false})},
  draw:s=>base.draw(s)+(s.replay?panel('保存紀錄副本','<p>這筆已派送。另存紀錄不會重送影格。</p>'):''),
  issue,reviewIssue:issue,
  summary:s=>s.replay?[['作品',jobs[s.job][0]],['紀錄','副本 · 不重送影格'],['新派送','0 格']]:base.summary(s),
  reopen(s){s.replay=true},
  save(r,s){
    const init=missing(r),id=r.job
    const b=batches.get(id)||{id,total:r.total,done:new Set(expand([1,r.total]).filter(n=>!init.includes(n))),todo:new Set(init),active:[],reported:[]}
    batches.set(id,b)
    const send=r.replay?[]:dispatch(r).flatMap(expand).filter(n=>b.todo.has(n))
    for(const n of send)b.todo.delete(n)
    if(send.length){b.worker=r.worker;b.active.push(...send)}
    r.sent=send;r.finished=sorted(b.done);r.remaining=sorted(b.todo);r.processing=sorted(b.active)
    $('#project').value=id;reconcile(b);Object.assign(s,staged(id),{replay:false})
  },
  export:r=>({rangesInclusive:group(r.sent),sent:r.sent,finished:r.finished,remaining:r.remaining,processing:r.processing,total:r.total}),
  after:()=>jump('nodes','追蹤補算與故障移轉'),
  reset(){batches.clear();reset()}
})
