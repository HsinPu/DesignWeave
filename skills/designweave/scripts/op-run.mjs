import {routeOptimization} from './op-intent.mjs'
import {openOptimization,discover} from './op-scope.mjs'
import {dispose} from './auto-build.mjs'
import {baselineOperations,verifyCandidate} from './op-verify.mjs'
import {repairCopies} from './op-fix.mjs'
import {report} from './op-report.mjs'
import {diagnose} from './op-diagnose.mjs'

export async function runOptimization(options={}){
  const intent=routeOptimization(options.request,options.source)
  if(!intent.inspect)return {status:'not-started',route:intent.route,files:[]}
  const ctx=await openOptimization(options)
  const result={status:'unchanged',mode:intent.route,work:ctx.work,files:[]}
  try{
    const outcome=await execute(ctx,result,intent,options)
    try{return Object.assign(outcome,await report(ctx,outcome))}
    catch{return {...outcome,reportError:'Report unavailable. Check the private workspace.'}}
  }finally{ctx.access.close();await dispose(ctx)}
}
async function execute(ctx,result,intent,options){
  try{
    ctx.scope=await discover(ctx,options)
    result.missing=ctx.scope.missing
    result.routes=ctx.scope.routes
    if(!ctx.frames)return {...result,reason:'incomplete-scope'}
    await diagnose(ctx,options)
    result.missing=ctx.advice.missing
    result.findings=ctx.advice.items.length
    result.qa={status:ctx.initial.status,coverage:ctx.initial.coverage,points:ctx.baseQA.records.length}
    result.reason='audit'
    await baselineOperations(ctx)
    result.operations={total:ctx.operations.total,verified:ctx.operations.verified,stable:ctx.repeated.passed}
    if(!ctx.repeated.passed)result.missing=[...result.missing,'incomplete-or-unstable-operations']
    if(!intent.copy)return result
    const item=await repairCopies(ctx)
    result.rounds=ctx.rounds
    if(item){
      ctx.item=item
      result.candidate=item.path
      result.changes=Object.keys(item.changes)
      result.reason='preview'
      const proof=ctx.proof=await verifyCandidate(ctx,item)
      result.acceptance={passed:proof.passed,blockers:proof.blockers}
    }else result.reason=result.missing.length?'incomplete-scope':result.findings?'review':'no-fix-needed'
    return result
  }catch(error){
    return {...result,reason:'unverified',missing:[...result.missing||[],error.message]}
  }
}
