import {assessDomain,currentCatalog} from './flagship-adopt.mjs'
import {join} from 'node:path'
import {ensure,digest,json} from './spec-model.mjs'
import {writeNew} from './spec-io.mjs'
import {propose} from './redesign-proposals.mjs'
import {select,selected} from './redesign-selection.mjs'
import {append,charge,mutate,copyInputs,session,attempts,resultFor} from './qa-session.mjs'
import {selectRound} from './qa-repair.mjs'
import {fence} from './auto-source.mjs'
import {redRun,serial} from './auto-plan.mjs'
import {gate} from './auto-compare.mjs'
import {available} from './auto-budget.mjs'

export const rank=(a,b)=>b.decision.coverage-a.decision.coverage||
  b.decision.score-a.decision.score||(b.domain?.extra||0)-(a.domain?.extra||0)||Object.keys(a.changes).length-Object.keys(b.changes).length||
  a.id.localeCompare(b.id)
function schedule(ctx,item){
  const jobs=ctx.contract.flows
  const files=item.design.files
  const groups=new Map()
  for(const file of files){
    const targets=ctx.tree.pages.filter(p=>p.dependencies.includes(file)||file===p.file)
    const job=jobs.find(j=>targets.some(p=>j.route.split('#')[0]===p.file)&&!groups.has(j.id))
    if(!job){
      const existing=[...groups.values()].find(b=>targets.some(p=>b.routes.includes(p.file)))
      ensure(existing,'No matching workflow for '+file)
      existing.files.push(file)
    }else groups.set(job.id,{title:'驗證 '+job.route,files:[file],flows:[job.id],routes:targets.map(t=>t.file)})
  }
  const batches=[...groups.values()].sort((a,b)=>a.routes.length-b.routes.length)
  ensure(batches.length,'Missing implementation batch')
  for(const j of jobs)if(!groups.has(j.id))
    (batches.find(b=>b.routes.includes(j.route.split('#')[0]))||batches[0]).flows.push(j.id)
  return batches.map(({title,files,flows},i)=>({id:'batch'+(i+1),title,files,flows,depends:i?['batch'+i]:[]}))
}
async function register(ctx,items,findings){
  const folder=join(ctx.work,'choices')
  for(const item of items)await copyInputs(join(folder,item.id),new Map(item.design.files.map(k=>[k,item.sources.get(k)])))
  const data={schemaVersion:1,options:items.map(i=>i.design),findings:findings||[
    {target:'行動版與桌機',problem:'操作空間、閱讀寬度與可讀性',basis:'原版與三個獨立副本的瀏覽器量測',
      measure:'核實指定物件、未選對象、保護畫面、有效點擊區及文字對比'}]}
  await writeNew(folder,{'options.json':json(data)})
  return propose(await redRun(ctx),join(folder,'options.json'))
}
export async function choose(ctx,comparison){
  await ctx.access.check('select')
  await fence(ctx)
  const args=serial(ctx)
  const s=await session(ctx.qa,args)
  ensure(!comparison.reason&&s.meta.automatic===ctx.access.id,'Selection needs the active comparison')
  const base=await resultFor(s,attempts(s)[0],{verifySource:true})
  const items=comparison.current
  ensure(items.map(i=>i.id).sort().join('')==='ABC','Missing alternatives')
  await currentCatalog(ctx.flagship)
  const pool=[]
  for(const item of items){
    const assessment=s.events.findLast(e=>e.kind==='assessment'&&e.direction===item.id)
    ensure(assessment&&assessment.name===item.name&&assessment.receipt===item.receipt&&
      digest(assessment.changes)===digest(item.changes)&&assessment.layout===item.layout,'Changed branch or assessment')
    const result=await resultFor(s,attempts(s).find(e=>e.name===item.name),{verifySource:true})
    ensure(result.run.receipt.id===item.receipt&&digest(result.decision)===digest(item.decision),'Changed QA decision')
    if(ctx.flagship){
      const measured=assessDomain(ctx,item.rows)
      ensure(assessment.domain===digest([ctx.flagship,measured])&&digest(measured)===digest(item.domain),
        'Changed reference evidence')
      if(measured.result.invalid||measured.gaps.length)continue
    }
    if(assessment.qualified&&gate(base.decision,item).qualified)pool.push(item)
  }
  ensure(pool.length,'There is no eligible design')
  return linkDecision(ctx,items,pool)
}
// The same QA selection and redesign journal bind both workflows to actual source bytes.
export async function linkDecision(ctx,items,pool,optimization){
  const args=serial(ctx)
  await mutate(ctx.qa,args,async active=>{
    ensure(available(active,ctx.costs.reserve,30000),'Not enough time or evidence budget for application and recovery')
    await charge(active,'proposals',{screens:ctx.costs.registration})
  })
  const group=await register(ctx,items,optimization?.findings)
  const item=pool.sort(rank).find(i=>group.options.some(o=>o.id===i.id&&o.status==='passed'))
  ensure(item,'No proposal passed both checks')
  const batches=schedule(ctx,item)
  const decision={schemaVersion:1,proposal:group.id,hash:group.hash,choice:item.id,by:'assistant',
    scope:'site',batches,reason:optimization?.reason||'原站保護條件與 QA 均通過。依覆蓋率、分數、已登記的領域改善、變更檔數及案號排序。',
    rules:['保留原始內容與未選取的資料','確認每批與最終版本的操作結果']}
  const approved=await selectRound(ctx.qa,args,item.name)
  const selection=await select(await redRun(ctx),decision)
  const frozen=await selected(await redRun(ctx))
  ensure(frozen.coverage.scope==='site'&&digest(frozen.option.changes)===digest(item.changes),
    'Selection does not match the measured files')
  await fence(ctx)
  const binding={...optimization?{optimization:digest(ctx.optimization)}:{},...ctx.flagship?{adoption:digest([ctx.flagship,ctx.guidance]),domain:item.domain.result}:{},automatic:ctx.access.id,claim:ctx.access.claim,source:ctx.tree.id,runtime:ctx.runtime,qa:approved.approval,
    interactions:ctx.interactions,delegated:ctx.delegated,selection:selection.hash,group:group.hash,plan:digest(ctx.plan),version:item.name,
    receipt:item.receipt,files:item.changes,schedule:frozen.selection.schedule}
  const hash=digest(binding)
  await writeNew(ctx.work,{'decision.json':json({...binding,hash})})
  await mutate(ctx.qa,args,s=>append(s,{kind:'linked',binding:hash,selection:selection.hash}))
  ctx.access.freeze(hash)
  return {hash,approved,group,selection,item,batches,binding}
}
