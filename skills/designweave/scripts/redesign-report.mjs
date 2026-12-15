import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {writeFile,rename,unlink} from 'node:fs/promises'
import {digest,sha,json,ensure} from './spec-model.mjs'
import {fresh,readBytes,readJSON,stat,writeNew} from './spec-io.mjs'
import {openProject} from './spec-project.mjs'
import {local} from './redesign-core.mjs'
import {protectedRun,record,save,planHash,trace,keyFor,protectedAt,fingerprints} from './redesign-contract.mjs'
import {based,review,shot,phases} from './redesign-evidence.mjs'
import {history,locked,expected,undoContext} from './redesign-edit.mjs'
import {manualKeys} from './redesign-batches.mjs'
import {renderReport,redacted} from './redesign-report-view.mjs'

const statuses=['passed','failed','unverified','pending','stale','excluded']
const count=rows=>Object.fromEntries(statuses.map(k=>[k,rows.filter(r=>r.status===k).length]))
const now=()=>new Date().toISOString()
function imageSet(result,row){
  if(!result||!row)return null
  const images={}
  for(const phase of phases)if(row[phase])images[phase]={
    hash:row[phase],path:result.ref.path+'/'+shot(row.key,phase)}
  return {images,status:row.status,completed:row.completed??0,issues:row.issues}
}
async function context(raw){
  const ctx=await protectedRun(await undoContext(raw))
  const schedule=await record(ctx,'batches.json')
  const {decision}=ctx.selection
  const set=await record(ctx,'proposals/'+local(decision.proposal)+'/proposals.json')
  const option=set.options.find(o=>o.design.id===decision.choice)
  ensure(set.hash===decision.hash&&option&&schedule.proposal===set.hash,'Changed decision or proposal')
  const coverage=schedule.coverage??{scope:'partial',unknown:ctx.inventory.unknown.length,impact:[],
    routes:ctx.inventory.routes.map(r=>({route:r.path,kind:r.kind,batches:ctx.batches.filter(b=>
      ctx.flows.some(f=>f.route===r.path&&b.flows.includes(f.id))).map(b=>b.id)}))}
  return {...ctx,option,coverage}
}
// Missing bytes are an evidence gap. A different known input is stale. Do not
// silently drop either from the denominator or turn an old validation into a pass.
export async function assess(raw){
  const ctx=await context(raw)
  const state=await history(ctx),latest=state.validation
  const hashes=expected(ctx,state)
  const gaps=[],stale=[],alerts=[]
  let reference,candidate,base,spec
  if(state.pending)gaps.push('有未完成的寫入，請先檢查 recover。')
  if(!latest)alerts.push('目前版本尚未完成驗證。')
  if(ctx.plan.origin)alerts.push('本機服務結果限於執行時的版本。交付前重建並重跑 verify。')
  try{
    const site=join(ctx.dir,'proposals',local(ctx.selection.decision.proposal),local(ctx.option.design.id),'site')
    const preview={...ctx.guard.inputs,...ctx.option.changes}
    if(digest(await fingerprints(ctx,Object.keys(preview),site))!==digest(preview))stale.push('當時選定的提案已變動。')
  }catch{gaps.push('無法核對選案副本。')}
  try{
    const current=await fingerprints(ctx,Object.keys(hashes))
    if(digest(current)!==digest(hashes)||latest&&latest.sourceFiles!==digest(hashes))stale.push('網站或測試資料已變動。')
  }catch{gaps.push('無法讀取本輪必要的網站檔案。')}
  try{
    if(planHash(await readJSON(join(ctx.dir,'checks.json')))!==ctx.selection.checks)stale.push('測試計畫已變動。')
  }catch{gaps.push('測試計畫遺失或無法辨認。')}
  try{
    const project=await openProject(join(ctx.dir,'spec'))
    if(digest(project.data)!==ctx.selection.spec||project.meta.hash!==ctx.selection.spec||
      latest&&'spec/evidence/'+project.meta.proof?.id!==latest.ref.path)stale.push('規格或實測紀錄已變動。')
    else spec='spec/index.html'
  }catch{gaps.push('規格或產生的文件不完整。')}
  try{
    const baseline=await based(raw,{tolerant:true})
    reference=baseline.reference
    base=baseline.base
    if(base.variable.length)alerts.push('原站兩輪的截圖摘要有差異，請查核原始畫面與像素比較。')
  }catch{gaps.push('原站證據不完整或已改動。')}
  if(latest){
    try{
      candidate=await review(ctx,latest.ref,ctx.plan,'verify',{tolerant:true})
      if(reference&&(candidate.browser!==reference.browser||candidate.platform!==reference.platform))
        gaps.push('兩輪瀏覽器或平台不相同。')
    }catch{gaps.push('重構後的原始測試報告遺失或已改動。')}
  }
  const required=new Set(manualKeys(ctx,state))
  const rows=[]
  for(const f of ctx.flows){
    const task=ctx.batches.find(b=>b.flows.includes(f.id))
    const test=ctx.plan.cases.find(c=>c.id===f.test)
    const active=state.active.has(task.id)
    for(const size of ctx.plan.sizes){
      const key=keyFor(f.id,size),testKey=test&&keyFor(test.id,size)
      const old=reference?.rows.find(r=>r.key===testKey)
      const next=candidate?.rows.find(r=>r.key===testKey)
      const manual=state.reviews.get(key)
      const needsReview=required.has(key)
      const reasons=[]
      let status
      if(f.exclude){status='excluded';reasons.push(f.exclude)}
      else if(stale.length){status='stale';reasons.push(...stale)}
      else if(gaps.length){status='unverified';reasons.push(...gaps)}
      else if(test&&old?.status!=='passed'){status='unverified';reasons.push('缺少有效的原站對照。')}
      else if(test&&latest&&next?.status==='failed'){
        status='failed'
        reasons.push(...next.issues)
      }else if(test&&latest&&next?.status!=='passed'){
        status='unverified'
        reasons.push(...next?.issues||[],'重構後的證據不完整。')
      }else if(!active||!latest){
        status='pending'
        reasons.push(active?'套用後待重跑。':'批次尚未套用。')
      }else if(needsReview){
        status=manual?.status||'pending'
        if(!manual)reasons.push('等待人工覆核。')
      }else status='passed'
      rows.push({key,batch:task.id,active,size,flow:f,ids:trace(f),protected:test?protectedAt(test,size):false,
        status,reasons,needsReview,manual:manual??null,steps:test?.steps||[],
        variable:base?.variable.includes(testKey)??false,
        before:imageSet(reference,old),after:imageSet(candidate,next)})
    }
  }
  const counts=count(rows)
  const total=rows.length-counts.excluded
  const status=counts.failed?'failed':counts.stale?'stale':counts.unverified?'unverified':
    counts.pending||!total?'pending':'passed'
  const runs=state.events.filter(e=>e.kind==='verify').map(e=>({
    id:e.id,at:e.at,active:e.active,status:e.status,hash:e.ref.hash}))
  const active=[...state.active.keys()]
  const changes=[...state.active.values()].flatMap(e=>e.changes.map((f,i)=>({
    ...f,batch:e.batch,recovery:'runs/'+e.id+'/before/'+i+'.bin'})))
  return {id:randomUUID(),at:now(),projectId:ctx.brief.id,title:ctx.brief.goal,status,counts,total,
    baseline:base?.id??null,baselineAt:base?.at??null,version:ctx.run.inventory,
    plan:ctx.guard.plan,sourceFiles:digest(hashes),proposal:ctx.selection.decision,selected:ctx.option.design,
    latest:latest?.id??null,verifiedAt:latest?.at??null,browser:reference?.browser??null,
    platform:reference?.platform??null,environment:ctx.brief.environment,recovery:ctx.brief.recovery,
    coverage:ctx.coverage,unknown:ctx.inventory.unknown,changes,batches:ctx.batches,active,runs,
    spec:spec??null,notices:[...stale,...gaps,...alerts],rows}
}

const pageLimit=48*1024*1024
async function publish(ctx,model){
  const path=join(ctx.dir,'report.html')
  const current=await stat(path)?await readBytes(path,pageLimit):null
  if(current){
    const id=current.toString('utf8').match(/<!-- redesign report ([\da-f-]{36}) -->/)?.[1]
    ensure(id,'Refusing to overwrite an unrelated report')
    const previous=await record(ctx,'reports/'+id+'/summary.json')
    ensure(previous.current===sha(current),'Report was edited. Preserve the local file before rebuilding.')
  }
  const html=renderReport(model),archived=renderReport(model,'../../')
  ensure(Buffer.byteLength(html)<=pageLimit&&Buffer.byteLength(archived)<=pageLimit,'Split large reports')
  const folder='reports/'+model.id
  const dir=await fresh(join(ctx.dir,folder))
  await writeNew(dir,{'report.html':archived})
  await save(ctx,folder+'/summary.json',{model,current:sha(html),archive:sha(archived)})
  if(!current)await writeFile(path,html,{flag:'wx'})
  else{
    const temp=join(ctx.dir,'report-'+model.id+'.tmp')
    await writeFile(temp,html,{flag:'wx'})
    try{
      ensure((await readBytes(path,pageLimit)).equals(current),'Concurrent report change')
      await rename(temp,path)
    }catch(error){await unlink(temp);throw error}
  }
  return {path,archive:join(dir,'report.html')}
}
export async function report(raw,destination){
  ensure(await stat(join(raw.dir,'selection.json')),
    'No selection yet. For preview only, open the comparison index.html returned by propose. Use report after select.')
  return locked(raw,async()=>{
    const model=await assess(raw)
    const summary={status:model.status,counts:model.counts,total:model.total,verification:model.latest}
    if(destination!==undefined){
      const {data,html}=redacted(model)
      const folder=await fresh(destination)
      await writeNew(folder,{'index.html':html,'summary.json':json(data)})
      return {...summary,path:join(folder,'index.html'),redacted:true}
    }
    return {...summary,...await publish(raw,model)}
  })
}
