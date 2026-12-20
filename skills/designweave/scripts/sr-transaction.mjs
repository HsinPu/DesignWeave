import {randomUUID} from 'node:crypto'
import {realpath} from 'node:fs/promises'
import {join} from 'node:path'
import {digest,ensure,json} from './spec-model.mjs'
import {directory,readJSON,writeNew} from './spec-io.mjs'
import {exclusive} from './auto-apply.mjs'
import {releaseAbandoned} from './auto-recover.mjs'
import {clean,capacity,implementation} from './auto-source.mjs'
import {locked} from './redesign-edit.mjs'
import {structuralBatch} from './qa-apply.mjs'
import {verifyCatalog} from './sr-catalog.mjs'
import {verifyDecision,recheckSources,checkStable,checkedEvidence} from './sr-decision.mjs'
import {fixedInputs,measure,mayRepeat} from './sr-measure.mjs'
import {checkFile} from './sr-files.mjs'
import {initializeJournal,openJournal,journalState,remaining,unlockAfterExit,rollbackFiles} from './sr-journal.mjs'
import {structuralTree} from './sr-map.mjs'
import {hostChecks,assertGenerated} from './sr-transform.mjs'
import {snapshot,launchSR} from './sr-browser.mjs'
import {trustedHost} from './sr-study.mjs'

const same=(a,b)=>digest(a)===digest(b)
const scan=ctx=>structuralTree(ctx.root,{driverRoot:ctx.driverRoot,parserRoot:ctx.options.parserRoot})
const load=(work,name)=>readJSON(join(work,name+'.json'),96*1024*1024)
const signal=async(ctx,stage,file,index)=>{
  const hook=ctx.options.rehearsalStep
  if(hook)await hook({stage,file:file?.path,index,trial:ctx.root,work:ctx.work})
}
async function fence(ctx,j,completed){
  await ctx.access.permit(ctx.decision.id)
  fixedInputs(ctx)
  ensure(Date.now()<ctx.deadline&&await implementation()===ctx.runtime,'Tool or time changed during selection')
  await verifyCatalog({...ctx.options,skip:ctx.matches.policy.skip},ctx.matches.catalog)
  const expected={...ctx.tree.hashes}
  for(const [file,state] of completed)expected[file]=state.hash
  const live=await scan(ctx)
  ensure(same(ctx.tree.rules,live.rules)&&same(live.hashes,expected)&&same(live.graph.tools,ctx.tree.graph.tools),
    'Site drift outside the approved steps')
  for(const c of j.run.changes)await checkFile(j.root,c.path,completed.get(c.path)??c.prior)
  const sealed=await openJournal(ctx.root,ctx.work)
  ensure(same(j.run,sealed.run)&&j.selection.hash===sealed.selection.hash,'Structural journal changed')
  await journalState(sealed)
}
async function liveRebuild(ctx){
  await verifyDecision(ctx)
  const {candidate,run}=ctx.pick
  const current=await scan(ctx)
  ensure(same(current.hashes,candidate.hashes)&&same(current.rules,ctx.tree.rules)&&!current.graph.unknown.length,
    'Live source inventory or contracts differ')
  assertGenerated(ctx,candidate,current.sources)
  const checks=await hostChecks(ctx,current.sources,'applied')
  ensure(!checks.outstanding.length&&same(checks.types,candidate.checks.types),'Live host checks differ')
  const live=await snapshot(current,ctx)
  ensure(live.id===run.view,'Different live build')
  const measurement=await measure(ctx,'written',live,{candidate,against:run,exact:true})
  checkStable(run,measurement)
  const behavior=run=>run.effects.map(({sha,...rest})=>rest)
  ensure(!measurement.qa.exit&&measurement.metrics.within&&same(behavior(measurement),behavior(run)),'Live task result changed')
  await checkedEvidence(ctx,measurement)
  await verifyDecision(ctx)
  return measurement
}
async function restoredCheck(ctx,j){
  await ctx.access.check('restore')
  const original=await scan(ctx)
  ensure(!original.graph.unknown.length&&original.id===j.run.source&&original.graph.identity===ctx.plan.scope.graph,
    'Another project input changed. Original source and operation parity are unverified')
  ensure(ctx.runtime===j.run.runtime&&await implementation()===j.run.runtime,'Verifier version changed')
  ctx.tree=original
  const checks=await hostChecks(ctx,original.sources,'restored')
  ensure(!checks.outstanding.length,'Original project checks are outstanding')
  const view=await snapshot(original,ctx)
  ensure(view.id===ctx.before.view&&ctx.before.id===j.run.original&&ctx.plan.id===j.run.plan&&ctx.seal===j.run.checks,
    'Recovery build or baseline mismatch')
  await checkedEvidence(ctx,ctx.before)
  ctx.browser??=await launchSR(ctx.driverRoot)
  const run=await measure(ctx,'restored-'+randomUUID(),view,{against:ctx.before,exact:true,timing:false})
  checkStable(ctx.before,run)
  ensure((await scan(ctx)).id===original.id&&!(await remaining(j)).length,'Site changed during recovery checks')
  return run.id
}
async function rollback(ctx,j,why){
  const permit=()=>ctx.access.check('restore')
  ctx.recovering=true
  try{
    const restore=await rollbackFiles(j,permit)
    if(restore.remaining.length)return {status:'partial',reason:why,remaining:restore.remaining,errors:restore.errors}
    if(!restore.changed&&!ctx.verifyOnly)return {status:'unchanged',reason:why,remaining:[]}
    const evidence=await restoredCheck(ctx,j)
    await writeNew(j.dir,{['receipts/'+randomUUID()+'.json']:json({evidence,status:'restored',before:j.run.original})})
    return {status:'restored',reason:why,remaining:[],evidence}
  }catch(e){
    const left=await remaining(j)
    return {status:left.length?'partial':'restore-unverified',reason:why+' / '+e.message,remaining:left}
  }
}
// Only the new sibling created for this rehearsal can reach the writer. A preview object carries no capability.
export async function applyRehearsal(ctx,preview){
  const {access,decision:d,pick,work,root}=ctx
  ensure(ctx.testSpec?.writing&&ctx.freshRehearsal===root&&root===join(work,'..','trial',ctx.site||'')&&
    !!pick&&preview.decision===d.id&&d.claim===access.claim&&d.selected===pick.candidate.name&&pick.result.technical&&
    pick.result.missing.every(m=>m==='independent-visual-review')&&!ctx.originalChecks.outstanding.length,
    'Only disposable synthetic trials with complete technical checks can exercise writing')
  await access.permit(d.id)
  return exclusive(ctx,async()=>{
    await verifyDecision(ctx)
    await recheckSources(ctx)
    await signal(ctx,'selected')
    ensure(await implementation()===ctx.runtime&&mayRepeat(ctx,0),'Changed runtime or insufficient live verification reserve')
    await capacity(work,ctx.testSpec.totals.disk/ctx.testSpec.required*2)
    await clean(root,d.scope)
    await recheckSources(ctx)
    const j=await initializeJournal(ctx)
    return locked(j,async()=>{
      try{
        ctx.batchEntered=true
        const receipt=await structuralBatch(ctx,j,{
          fence:completed=>fence(ctx,j,completed),
          step:(...args)=>signal(ctx,...args),
          verify:()=>liveRebuild(ctx)
        })
        return {...preview,status:'applied',reason:'Disposable rehearsal rebuilt and verified',receipt:receipt.id,
          files:d.scope,backup:join(j.dir,'runs',j.run.op,'before')}
      }catch(error){return rollback(ctx,j,error.message)}
    })
  })
}
async function recoveryContext(j,options){
  const {work,root,run}=j
  const driverRoot=await trustedHost(root,options.driverRoot)
  const toolchain=await trustedHost(root,options.toolchain||driverRoot)
  if(options.parserRoot)await trustedHost(root,options.parserRoot)
  const testSpec=await load(work,'acceptance'),plan=await load(work,'blueprint')
  const before=await load(work,'measurements/before'),study=await load(work,'tasks'),matches=await load(work,'matches')
  const limits=testSpec.limits
  ensure(digest(testSpec)===run.checks&&testSpec.writing&&run.plan===plan.id&&run.original===before.id&&
    run.changes.length===plan.changes.length&&run.changes.every((c,i)=>c.path===plan.changes[i].file&&c.before===plan.changes[i].before),
    'Recovery does not match the original session')
  const access={id:run.id,async check(op){
    ensure(op==='restore'&&options.write===true&&!options.signal?.aborted&&
      (!options.allowed||await options.allowed({op,id:run.id,root})===true),'Explicit recovery authorization required')
  }}
  const ctx={root,work,access,driverRoot,toolchain,options,tree:{id:run.source},testSpec,plan,study,matches,before,
    runtime:await implementation(),limits,seal:run.checks,deadline:Date.now()+limits.seconds*1000,
    usage:{screens:0,observations:0,modelCalls:0,rounds:0},recovering:true,verifyOnly:true}
  fixedInputs(ctx)
  return ctx
}
export async function restoreStructural(options){
  ensure(options.work&&options.root&&!options.request,'Supply the disposable root and its matching session')
  const work=await realpath(await directory(options.work)),root=await realpath(await directory(options.root))
  const j=await openJournal(root,work)
  const {state}=await journalState(j)
  if(options.write!==true)return {status:'preview',root,work,active:[...state.active.keys()],pending:state.pending?.op||null,
    remaining:await remaining(j),files:[]}
  const ctx=await recoveryContext(j,options)
  await ctx.access.check('restore')
  await releaseAbandoned(ctx)
  try{
    return await exclusive(ctx,async()=>{
      await unlockAfterExit(j)
      return locked(j,async()=>{
        const current=await openJournal(root,work)
        ensure(current.selection.hash===j.selection.hash,'Recovery selection changed')
        return rollback(ctx,current,'Explicit structural recovery')
      })
    })
  }finally{await ctx.browser?.close()}
}
