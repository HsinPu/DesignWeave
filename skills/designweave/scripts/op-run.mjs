import {routeOptimization} from './op-intent.mjs'
import {openOptimization,discover} from './op-scope.mjs'
import {dispose} from './auto-build.mjs'
import {baselineOperations,verifyCandidate,projectTrial} from './op-verify.mjs'
import {repairCopies} from './op-fix.mjs'
import {applyOptimization} from './op-live.mjs'
import {disposable,validateDisposable} from './op-sandbox.mjs'
import {report} from './op-report.mjs'
import {diagnose} from './op-diagnose.mjs'

export const runOptimization=(options={})=>run(options)
export async function rehearseOptimization(options={}){
  const target=await disposable(options)
  return run(target.options,target)
}
async function run(options,target){
  const intent=routeOptimization(options.request,options.source)
  if(!intent.inspect)return {status:'not-started',route:intent.route,files:[]}
  const ctx=await openOptimization(options)
  const result={status:'unchanged',mode:intent.route,work:ctx.work,files:[],...target?{rehearsal:true,provisioned:!!target.marker,target:ctx.root}:{}}
  try{
    const outcome=await execute(ctx,result,intent,options,target)
    try{return Object.assign(outcome,await report(ctx,outcome))}
    catch{
      return {...outcome,acceptance:{passed:false,blockers:[...new Set([...outcome.acceptance?.blockers||[],'report-unavailable'])]},
        missing:[...outcome.missing||[],'report-unavailable'],reportError:'Report unavailable. Check the private workspace.'}
    }
  }finally{ctx.access.close();await dispose(ctx)}
}
async function execute(ctx,result,intent,options,target){
  try{
    ctx.scope=await discover(ctx,options)
    result.missing=ctx.scope.missing
    result.routes=ctx.scope.routes
    if(!ctx.frames)return {...result,reason:'incomplete-scope'}
    ctx.precheck=await projectTrial(ctx,'original',ctx.tree.sources)
    if(ctx.precheck)result.project={original:ctx.precheck.passed}
    await diagnose(ctx,options)
    result.missing=ctx.advice.missing
    result.findings=ctx.advice.items.length
    result.qa={status:ctx.initial.status,coverage:ctx.initial.coverage,points:ctx.baseQA.records.length}
    result.reason='audit'
    await baselineOperations(ctx)
    result.operations={total:ctx.operations.total,verified:ctx.operations.verified,stable:ctx.repeated.passed}
    if(!ctx.repeated.passed)result.missing=[...new Set([...result.missing,'incomplete-or-unstable-operations',
      ...ctx.repeated.missing.map(m=>m.reason)])]
    if(!intent.copy)return result
    const item=await repairCopies(ctx)
    result.rounds=ctx.rounds
    if(item){
      ctx.item=item
      result.candidate=item.path
      result.changes=Object.keys(item.changes)
      result.reason='preview'
      const proof=ctx.proof=await verifyCandidate(ctx,item)
      if(proof.project)result.project.preview=proof.project.after.passed
      result.acceptance={passed:proof.passed,blockers:proof.blockers}
      if(proof.passed&&intent.apply&&target){
        await validateDisposable(ctx,target)
        const transaction=await applyOptimization(ctx,options)
        result.transaction=transaction
        result.status=transaction.status
        result.recovery='redesign/'
        if(transaction.status==='applied'){
          result.reason='rehearsed'
          result.targetFiles=result.changes
        }else{
          result.reason=({partial:'conflict','restore-unverified':'pending',restored:'restored'})[transaction.status]||'unverified'
          result.missing=[...result.missing,transaction.reason,...transaction.warnings||[]].filter(Boolean)
        }
      }
    }else result.reason=result.missing.length?'incomplete-scope':result.findings?'review':'no-fix-needed'
    return result
  }catch(error){
    return {...result,reason:'unverified',missing:[...result.missing||[],error.message]}
  }
}
