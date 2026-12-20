import {join} from 'node:path'
import {writeNew,readBytes} from './spec-io.mjs'
import {digest,sha,json,ensure,fields} from './spec-model.mjs'
import {imageBytes} from './sr-quality.mjs'
import {preflight,measure,mayRepeat,fixedInputs} from './sr-measure.mjs'
import {createVariant,hostChecks,readCopy,assertGenerated} from './sr-transform.mjs'
import {structuralTree} from './sr-map.mjs'
import {charge,ask} from './sr-study.mjs'
import {verifyCatalog} from './sr-catalog.mjs'
import {visualCheck} from './sr-review.mjs'

const sort=(xs)=>[...xs].sort()
export function checkStable(a,b){
  ensure(a.view===b.view&&a.seal===b.seal&&digest(a.flows)===digest(b.flows)&&
    digest(a.assets)===digest(b.assets)&&digest(a.qa.cells)===digest(b.qa.cells)&&
    a.screens.length&&a.screens.length===b.pixels.length&&b.pixels.every(r=>r.equal),
    'Original run is not repeatable. Both sets of observations were retained')
}
const issueCount=run=>run.qa.cells.filter(r=>r.status==='failed'||r.status==='unverified').length
const viewStats=run=>[run.effects.reduce((n,e)=>n+e.after-e.before,0),
  run.effects.filter(e=>e.behavior.resume).length,run.effects.filter(e=>e.paired&&e.behavior.resume).length]
function assess(ctx,c,run,visual){
  const {before,testSpec}=ctx
  const required=testSpec.matrix.filter(p=>p.change).map(p=>p.key)
  ensure(before.screens.length===run.screens.length&&run.pixels.length===run.screens.length&&
    digest(required)===digest(run.effects.map(e=>e.key))&&required.length,'Incomplete comparison')
  const blocks=[]
  if(!run.pixels.every(p=>p.equal))blocks.push('protected-pixels')
  if(!run.metrics?.within)blocks.push('project-performance-budget')
  if(run.qa.exit||!run.qa.coverage||run.qa.coverage<1||run.screens.some(s=>s.rows.some(r=>r.why?.startsWith('text-stress-'))))blocks.push('design-qa')
  if(run.effects.some(e=>e.after<=e.before||!e.behavior.return))blocks.push('structural-gain')
  if(visual.status==='failed')blocks.push('visual-review')
  const oldGaps=before.qa.cells.filter(r=>r.rule==='GAP-01'&&r.status==='failed')
  if(run.qa.cells.some(r=>r.rule==='GAP-01'&&r.status==='failed'&&!oldGaps.some(g=>g.point===r.point)))blocks.push('spacing-regression')
  const missing=[...c.checks.outstanding]
  if(visual.status!=='passed')missing.push('independent-visual-review')
  const tokens=viewStats(run)
  const touches=c.diff.length
  return {id:c.id,name:c.name,repair:c.repair,identity:c.identity,measure:run.id,visual,blocks,missing,
    technical:!blocks.length,eligible:!blocks.length&&!missing.length,benefit:tokens,score:run.qa.score,
    changed:touches,scope:c.diff.map(d=>d.file),issues:issueCount(run),bytes:c.diff.reduce((n,d)=>n+c.files.get(d.file).length,0)}
}
// The case-ranking score is deliberately absent. Compare measured outcomes and smaller changes only.
export function rankCandidates(a,b){
  return Number(b.eligible)-Number(a.eligible)||b.benefit[0]-a.benefit[0]||b.benefit[1]-a.benefit[1]||
    b.benefit[2]-a.benefit[2]||b.score-a.score||a.changed-b.changed||a.bytes-b.bytes||a.name.localeCompare(b.name,'en')
}
export function correctionFor(measured,already=[]){
  const issues=measured.qa.cells.filter(r=>['failed','unverified'].includes(r.status))
  const options=[]
  if(issues.some(x=>['TAP-01','GAP-01'].includes(x.rule)))options.push(1)
  if(issues.some(x=>['RWD-01','LAY-01','TYP-01'].includes(x.rule)))options.push(2)
  if(issues.some(x=>x.rule==='COL-01'))options.push(3)
  return options.find(n=>!already.includes(n))
}
export async function recheckSources(ctx){
  const tree=await structuralTree(ctx.root,{parserRoot:ctx.options.parserRoot,driverRoot:ctx.driverRoot})
  ensure(tree.id===ctx.tree.id&&tree.graph.identity===ctx.scope.graph,'Site, tests or project rules changed')
  await verifyCatalog({...ctx.options,skip:ctx.matches.policy.skip},ctx.matches.catalog)
}
export async function checkedEvidence(ctx,run){
  const {id,...data}=run
  ensure(id===digest(data)&&run.seal===ctx.seal&&run.origin===ctx.tree.id,'Invalid structural evidence identity')
  const receipt=await readBytes(join(ctx.work,'measurements',run.name+'.json'),48*1024*1024)
  ensure(sha(receipt)===sha(json(run)),'Evidence file changed')
  for(const r of run.screens)for(const f of [r,r.outer,r.detail])if(f)await imageBytes(ctx,f.file,f.sha)
}
export async function verifyDecision(ctx){
  fixedInputs(ctx)
  const {decision:d,pick}=ctx
  const {id,...data}=d
  ensure(id===digest(data)&&d.plan===ctx.plan.id&&d.seal===ctx.seal&&d.selected===pick?.result.name&&
    d.measure===pick?.run.id&&d.identity===pick?.candidate.identity&&pick.result.technical&&
    digest(d.attempts)===digest(ctx.trials.map(a=>a.result)),'Unbound final decision')
  const raw=await readBytes(join(ctx.work,'decision.json'),8*1024*1024)
  ensure(sha(raw)===sha(json(d)),'Decision changed')
  for(const [key,value] of [['scope',{...ctx.scope,limits:ctx.limits}],['site-map',ctx.tree.graph],['acceptance',ctx.testSpec],['blueprint',ctx.plan],['tasks',ctx.study],['matches',ctx.matches]]){
    const file=await readBytes(join(ctx.work,key+'.json'),96*1024*1024)
    ensure(sha(file)===sha(json(value)),'Changed evidence '+key)
  }
  if(ctx.previous){
    let last=ctx.access.claim
    for(const record of ctx.consultations){
      const file=await readBytes(join(ctx.work,'consultation-'+record.turn+'.json'))
      ensure(sha(file)===sha(json(record))&&record.previous===last,'Changed consultation receipt')
      last=digest(record)
    }
    ensure(ctx.previous===last&&d.consultation===last,'Wrong consultation chain')
  }
  for(const r of [ctx.before,ctx.repeat,pick.run])await checkedEvidence(ctx,r)
  checkStable(ctx.before,ctx.repeat)
  const files=await readCopy(pick.candidate.folder,pick.candidate.hashes)
  assertGenerated(ctx,pick.candidate,files)
  ensure(pick.candidate.view.id===pick.run.view,'Selection points at another build')
}
export async function compareStructures(ctx,{writing=false}={}){
  const {plan,work}=ctx
  if(plan.status!=='planned')return {status:'unchanged',reason:plan.blocked[0]?.reason||'No structural need was verified'}
  await preflight(ctx,writing)
  await recheckSources(ctx)
  ctx.originalChecks=await hostChecks(ctx,ctx.tree.sources,'original')
  const a=ctx.before=await measure(ctx,'before',ctx.view)
  const b=ctx.repeat=await measure(ctx,'repeat',ctx.view,{against:a,exact:true,timing:false})
  checkStable(a,b)
  const trials=ctx.trials=[]
  const evaluate=async(id,repair=0,parent)=>{
    const name=id+(repair?'-'+repair:'')
    await ctx.access.check('measure')
    try{
      const candidate=await createVariant(ctx,id,repair)
      const run=await measure(ctx,name,candidate.view,{candidate,against:a})
      const visual=await visualCheck(ctx,candidate,run)
      const result=assess(ctx,candidate,run,visual)
      if(parent){
        result.parent=parent.result.name
        if(result.issues>=parent.result.issues&&result.blocks.length>=parent.result.blocks.length){
          result.technical=result.eligible=false
          result.blocks.push('no-progress')
        }
      }
      trials.push({candidate,run,result})
    }catch(e){
      const result={id,name,repair,technical:false,eligible:false,blocks:['unverified'],reason:e.message}
      if(parent)result.parent=parent.result.name
      trials.push({result})
    }
    await writeNew(work,{['attempts/'+name+'.json']:json(trials.at(-1).result)})
  }
  for(const {id} of plan.proposals)await evaluate(id)
  const good=()=>trials.filter(t=>t.result.technical).sort((a,b)=>rankCandidates(a.result,b.result))
  let stalls=0
  while(!good().length&&stalls<2&&ctx.usage.rounds<ctx.limits.rounds&&mayRepeat(ctx)&&
    (!ctx.options.reviewScreens||ctx.usage.modelCalls+2<=ctx.limits.modelCalls)){
    const ordered=trials.filter(t=>t.run&&t.result.blocks.every(b=>['design-qa','spacing-regression','no-progress'].includes(b)))
      .sort((a,b)=>a.result.issues-b.result.issues||a.result.id.localeCompare(b.result.id))
    const next=ordered.map(parent=>{
      const repairs=trials.filter(t=>t.result.id===parent.result.id).map(t=>t.result.repair)
      return {parent,repair:correctionFor(parent.run,repairs)}
    }).find(t=>t.repair)
    if(!next)break
    if(ctx.options.assistant||ctx.options.assistRepairs){
      const {parent,repair}=next
      const approaches={1:'Increase target sizes and spacing',2:'Stack constrained regions',3:'Use inherited or system contrast'}
      const issues=parent.run.qa.cells.filter(c=>['failed','unverified'].includes(c.status)).map(c=>({point:c.point,rule:c.rule,status:c.status}))
      const answer=await ask(ctx,'repair',{attempt:parent.result.name,issues,proposed:repair,approach:approaches[repair]})
      ensure(answer,'Missing repair decision')
      fields(answer,'schema source graph stage choice','repair response')
      if(answer.choice===null)break
      ensure(answer.choice===repair,'Repair must address the measured defect')
    }
    await charge(ctx,'rounds')
    await evaluate(next.parent.result.id,next.repair,next.parent)
    const last=trials.at(-1)
    stalls=last.run&&last.result.issues<next.parent.result.issues?0:stalls+1
  }
  fixedInputs(ctx)
  const pick=ctx.pick=good()[0]
  const decision={schema:1,plan:plan.id,seal:ctx.seal,source:ctx.tree.id,claim:ctx.access.claim,
    original:a.id,repeat:b.id,consultation:ctx.previous,attempts:trials.map(t=>t.result),selected:pick?.result.name,
    identity:pick?.candidate.identity,measure:pick?.run.id,eligible:!!pick?.result.eligible,
    scope:sort(mutableFiles(plan)),usage:{...ctx.usage}}
  decision.id=digest(decision)
  ctx.decision=decision
  await writeNew(work,{'decision.json':json(decision)})
  if(!pick)return {status:'unchanged',reason:'No candidate met the frozen behavior, structure and QA criteria'}
  await recheckSources(ctx)
  await verifyDecision(ctx)
  ctx.access.freeze(decision.id)
  return {status:'preview',choice:decision.selected,decision:decision.id,eligible:decision.eligible,
    outstanding:pick.result.missing,reason:decision.eligible?'Isolated preview':'Pending independent or project checks'}
}
const mutableFiles=plan=>plan.changes.map(c=>c.file)
