import {classify} from './auto-intent.mjs'
import {beginStudy,closeStudy} from './sr-study.mjs'
import {prepareBlueprint} from './sr-plan.mjs'
import {compareStructures} from './sr-decision.mjs'
import {deliverStructural} from './sr-report.mjs'

export async function runStructural(options={}){
  const intent=classify(options.request,options.source)
  if(!intent.write)return {status:'not-started',route:intent.route,files:[]}
  let ctx,outcome,report,reportError
  try{
    options.progress?.('map')
    ctx=await beginStudy(options)
    options.progress?.('observe')
    await prepareBlueprint(ctx)
    options.progress?.('verify')
    outcome=await compareStructures(ctx)
  }catch(e){outcome={status:'unchanged',reason:e.message,unverified:true}}
  try{
    if(!ctx)return {...outcome,files:[]}
    try{report=await deliverStructural(ctx,outcome)}catch(e){reportError=e.message}
    return {...outcome,work:ctx.work,report,reportError,files:[],usage:ctx.usage,
      blocked:ctx.plan?.blocked,chosen:ctx.pick?.result.name,attempts:ctx.trials?.map(t=>t.result.name)}
  }finally{await closeStudy(ctx)}
}
