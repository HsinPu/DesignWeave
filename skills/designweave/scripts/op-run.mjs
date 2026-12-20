import {routeOptimization} from './op-intent.mjs'
import {openOptimization,discover} from './op-scope.mjs'
import {dispose} from './auto-build.mjs'
import {diagnose} from './op-diagnose.mjs'

export async function runOptimization(options={}){
  const intent=routeOptimization(options.request,options.source)
  if(!intent.inspect)return {status:'not-started',route:intent.route,files:[]}
  const ctx=await openOptimization(options)
  const result={status:'unchanged',mode:intent.route,work:ctx.work,files:[]}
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
    return result
  }catch(error){
    return {...result,reason:'unverified',missing:[...result.missing||[],error.message]}
  }finally{await dispose(ctx)}
}
