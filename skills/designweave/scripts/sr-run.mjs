import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {realpath} from 'node:fs/promises'
import {ensure,sha} from './spec-model.mjs'
import {directory,fresh,readBytes} from './spec-io.mjs'
import {classify} from './auto-intent.mjs'
import {copyInputs} from './qa-session.mjs'
import {separate} from './qa-plan.mjs'
import {structuralTree} from './sr-map.mjs'
import {beginStudy,closeStudy,trustedHost} from './sr-study.mjs'
import {prepareBlueprint} from './sr-plan.mjs'
import {compareStructures} from './sr-decision.mjs'
import {deliverStructural} from './sr-report.mjs'
import {applyRehearsal} from './sr-transaction.mjs'

async function sandbox(options,site){
  ensure(options.synthetic===true,'Rehearsals require synthetic local input')
  const original=await realpath(await directory(join(options.root||process.cwd(),site||'')))
  const driverRoot=await trustedHost(original,options.driverRoot)
  if(options.parserRoot)await trustedHost(original,options.parserRoot)
  if(options.toolchain)await trustedHost(original,options.toolchain)
  ensure(!options.signal?.aborted&&(!options.allowed||await options.allowed({op:'inspect',root:original})===true),'Permission to rehearse is unavailable')
  const tree=await structuralTree(original,{...options,driverRoot})
  ensure(!tree.graph.unknown.length,'A disposable copy requires a complete local source map')
  const path=resolve(options.work||join(tmpdir(),'dw-trial-'+randomUUID()))
  separate(original,path)
  const box=await fresh(path)
  separate(original,box)
  const files=new Map(tree.sources)
  for(const [file,expected] of Object.entries(tree.rules)){
    const raw=await readBytes(join(original,file),8*1024*1024)
    ensure(sha(raw)===expected,'Rule or test changed during copying')
    files.set(file,raw)
  }
  const root=join(box,'trial')
  const trial=join(root,site||'')
  await copyInputs(trial,files)
  const ctx=await beginStudy({...options,root,work:join(box,'session'),driverRoot})
  ensure(ctx.root===trial&&ctx.tree.id===tree.id,'Disposable snapshot mismatch')
  ctx.site=site
  ctx.freshRehearsal=trial
  return ctx
}
async function execute(options,writing){
  const intent=classify(options.request,options.source)
  if(!intent.write)return {status:'not-started',route:intent.route,files:[]}
  let ctx,outcome,report,reportError
  try{
    options.progress?.('map')
    ctx=writing?await sandbox(options,intent.site):await beginStudy(options)
    options.progress?.('observe')
    await prepareBlueprint(ctx)
    options.progress?.('verify')
    outcome=await compareStructures(ctx,{writing})
    if(writing&&outcome.status==='preview'){
      options.progress?.('rehearse')
      outcome=await applyRehearsal(ctx,outcome)
    }
  }catch(e){outcome={status:ctx?.batchEntered?'restore-unverified':'unchanged',reason:e.message,unverified:true}}
  try{
    if(!ctx)return {...outcome,files:[]}
    if(writing)outcome={...outcome,disposable:true,trial:ctx.root,choice:ctx.pick?.result.name,
      outstanding:outcome.outstanding||ctx.pick?.result.missing}
    try{report=await deliverStructural(ctx,outcome)}catch(e){reportError=e.message}
    const result={...outcome,mode:'structural-preview',writesToInput:false,work:ctx.work,report,reportError,
      files:outcome.files||[],usage:ctx.usage,paths:ctx.study?.paths,tasks:ctx.study?.tasks.map(t=>t.id),
      catalog:ctx.matches?.status,compared:ctx.matches?.groups.reduce((n,g)=>n+g.cells.length,0),
      references:ctx.matches?.picks.map(p=>({id:p.id,flow:p.flow,axes:p.axes})),
      assistant:ctx.options.assistant?'local':ctx.options.assist?'host':'none',
      blocked:ctx.plan?.blocked,chosen:ctx.pick?.result.name,attempts:ctx.trials?.map(t=>t.result.name)}
    if(!writing)return result
    return {...result,status:outcome.status==='applied'?'rehearsed':outcome.status,rehearsal:outcome.status,
      trialFiles:result.files,files:[]}
  }finally{await closeStudy(ctx)}
}
export const runStructural=(options={})=>execute(options,false)
export const rehearseStructural=(options={})=>execute(options,true)
