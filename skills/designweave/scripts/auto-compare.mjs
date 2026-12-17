import {assessDomain} from './flagship-adopt.mjs'
import {join} from 'node:path'
import {digest,ensure} from './spec-model.mjs'
import {snapshot} from './qa-plan.mjs'
import {measure} from './qa-run.mjs'
import {append,attempts,charge,mutable,mutate,note,resultFor,usage} from './qa-session.mjs'
import {changed,cssCorrection,improve,regression} from './qa-repair.mjs'
import {serial} from './auto-plan.mjs'
import {appendCSS,candidate} from './auto-design.mjs'
import {available} from './auto-budget.mjs'
import {readScreen} from './auto-review.mjs'
import {fence} from './auto-source.mjs'

function metrics(ctx,item){
  const gaps=ctx.goals.filter(({i,key,min,max,domain})=>{
    if(domain)return false
    const value=item.rows[i].metrics[key]
    return !Number.isFinite(value)||value<(min??0)||value>(max??Infinity)
  })
  const domain=assessDomain(ctx,item.rows)
  ensure(digest(domain)===digest(item.domain),'Changed domain measurements')
  return {gaps:[...gaps,...domain.gaps],labels:item.intact&&!domain.result?.invalid}
}
export function rankRepairs(a,b){
  return a.gaps.length-b.gaps.length||a.major-b.major||
    Object.keys(a.changes).length-Object.keys(b.changes).length||a.id.localeCompare(b.id)
}
export function gate(base,item){
  const {decision:d}=item
  const major=d.findings.filter(x=>x.status==='failed'&&x.level==='P1').length
  const critical=d.findings.some(x=>x.status==='failed'&&x.level==='P0')
  const lost=d.cells.some(c=>!['passed','failed','excluded'].includes(c.status))||
    d.coverage!==1||d.score===null||!!d.missing.length
  const faulty=!item.labels||critical||lost||regression(base,d)||
    d.cells.some(c=>c.rule==='REG-02'&&c.status!=='passed')
  const qualified=!faulty&&d.exit===0&&!item.gaps.length&&item.gain
  return {major,qualified,repairable:!faulty&&!qualified,critical,lost}
}
async function assess(ctx,s,item,parent){
  const {plan}=ctx
  mutable(s)
  await ctx.access.check('measure')
  await fence(ctx)
  const baseline=await resultFor(s,attempts(s)[0],{verifySource:true})
  const before=baseline.decision
  ensure(before.coverage===1&&!before.missing.length&&!before.blocks.some(b=>b.level==='P0'),
    'The original task needs reliable outcomes and complete evidence')
  const input=await snapshot(plan,item.path)
  ensure(!attempts(s).some(e=>e.source===input.id),'Repeated candidate')
  const files=changed(plan,baseline.run.inputs.hashes,input.hashes)
  ensure(Object.entries(item.changes).every(([file,h])=>input.hashes[file]===h),'Candidate changed before QA')
  if(parent)ensure(item.parent===parent.name&&parent.id===item.id,'Wrong revision lineage')
  const measured=await measure(plan,{root:item.path,out:join(ctx.qa,item.name,'qa'),driverRoot:ctx.driverRoot,
    baseline:join(ctx.qa,'baseline','qa'),origin:item.server?.origin,deadline:usage(s).deadline})
  ensure(measured.inputs.source===input.id,'Candidate drifted during QA')
  const event=await note(s,measured,item.name,{changed:files,direction:item.id,parent:item.parent})
  await readScreen(ctx,measured,s,item.name)
  const {run,decision}=await resultFor(s,event,{verifySource:true})
  const evaluation=metrics(ctx,item)
  Object.assign(item,evaluation,{decision,run,receipt:event.receipt,
    gain:ctx.goals.length>0&&!evaluation.gaps.length||before.blocks.length>0&&decision.blocks.length===0})
  Object.assign(item,gate(before,item))
  const better=!!parent&&(item.gaps.length<parent.gaps.length||improve(parent.decision,decision))
  if(parent&&regression(parent.decision,decision))item.repairable=item.qualified=false
  await append(s,{kind:'assessment',name:item.name,direction:item.id,parent:item.parent,
    qualified:item.qualified,score:decision.score,remaining:item.gaps.length,receipt:event.receipt,
    ...ctx.flagship?{domain:digest([ctx.flagship,item.domain])}:{},
    layout:item.layout,changes:item.changes,better,labels:item.labels})
  ctx.attempts.push(item)
  return {better}
}
function correction(ctx,item){
  const plan=ctx.style.locked?{...ctx.plan,design:{...ctx.plan.design,locked:[':root']}}:ctx.plan
  for(const file of plan.writable){
    const pages=ctx.tree.pages.filter(p=>p.file===file||p.dependencies.includes(file))
    const ids=new Set(plan.check.cases.filter(c=>!c.protect&&pages.some(p=>p.file===c.path)).map(c=>c.id))
    const points=new Set(item.run.records.filter(r=>ids.has(r.point.case)).map(r=>r.point.id))
    const findings=item.decision.findings.filter(f=>points.has(f.point))
    // A compiled page is eligible only when it fetched this exact, untransformed style file.
    if(ctx.tree.compiled&&(!file.endsWith('.css')||!item.rows.some(r=>ids.has(r.case)&&
      r.loaded['/'+file]===item.changes[file])))continue
    const sheet=ctx.tree.compiled?{...plan,check:{files:[file]}}:plan
    const fix=cssCorrection(sheet,{run:item.run,decision:{findings}},file)
    if(!fix)continue
    const sources=new Map(item.sources)
    const wide=plan.check.cases.some(c=>c.protectWidths)
    const css='\n@media screen'+(wide?' and (max-width: 1919px)':'')+' {\n'+fix.css+'\n}\n'
    sources.set(file,appendCSS(sources.get(file),file,css))
    return {sources,reason:fix.rule}
  }
}
export async function compare(ctx,options,items){
  ctx.attempts=[]
  const current=new Map()
  const result=await mutate(ctx.qa,serial(ctx),async s=>{
    ensure(!attempts(s).some(i=>i.direction),'Start another comparison for new directions')
    const cost=ctx.costs
    if(ctx.review){
      const original=await resultFor(s,attempts(s)[0],{verifySource:true})
      await readScreen(ctx,original.run,s,'baseline')
    }
    for(const item of items){
      await charge(s,item.name,{screens:cost.qa})
      await assess(ctx,s,item,null)
      current.set(item.id,item)
    }
    ensure(current.size===3,'Incomplete comparison')
    let stall=0,reason
    const stopped=new Set()
    while(![...current.values()].some(i=>i.qualified)){
      const used=usage(s)
      if(used.rounds>=s.limits.rounds){reason='round-limit';break}
      if(!available(s,cost.reserve+cost.qa,30000)){reason='protected-budget';break}
      if(stall>=2){reason='two-rounds-without-progress';break}
      const parent=[...current.values()].filter(v=>v.repairable&&!stopped.has(v.id)).sort(rankRepairs)[0]
      if(!parent){reason='no-safe-correction';break}
      await ctx.access.check('repair')
      const name='round-'+(used.rounds+1)
      const fix=correction(ctx,parent)
      if(!fix&&!options.refine){stopped.add(parent.id);continue}
      if(used.modelCalls+(fix?0:1)+(ctx.review?4:0)>s.limits.modelCalls){reason='model-limit';break}
      await charge(s,name,{screens:cost.qa,rounds:1,modelCalls:fix?0:1})
      const sources=fix?.sources||await options.refine({id:parent.id,parent:parent.name,
        sources:Object.fromEntries(ctx.tree.editable.map(k=>[k,parent.sources.get(k).toString()])),
        writable:[...ctx.tree.editable],findings:structuredClone(parent.decision.findings)})
      if(!sources){reason='no-safe-correction';break}
      const edits=fix?sources:new Map(parent.sources)
      if(!fix)for(const [key,text] of Object.entries(sources)){
        ensure(ctx.tree.editable.includes(key)&&typeof text==='string','Outside repair scope')
        edits.set(key,Buffer.from(text))
      }
      const next=await candidate(ctx,parent.id,name,edits,parent.name)
      if(ctx.attempts.some(i=>digest(i.changes)===digest(next.changes))){reason='repeated-content';break}
      for(const key of ['name','approach','tradeoff'])next.design[key]=parent.design[key]
      next.reason=fix?.reason||'host'
      const {better}=await assess(ctx,s,next,parent)
      stall=better?0:stall+1
      current.set(next.id,next)
    }
    if(reason)await append(s,{kind:'stop',reason})
    return {reason,used:usage(s),current:[...current.values()].sort((a,b)=>a.id.localeCompare(b.id))}
  })
  return result
}
