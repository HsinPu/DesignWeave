// A private session lives outside the site. Reserve work before launching a browser or model.
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {open,readdir,rename,realpath,unlink} from 'node:fs/promises'
import {ensure,sha,digest,json} from './spec-model.mjs'
import {stat,directory,readBytes,readJSON,fresh,writeNew} from './spec-io.mjs'
import {locked} from './redesign-edit.mjs'
import {policy} from './qa-rules.mjs'
import {defaults,separate,validatePlan,snapshot} from './qa-plan.mjs'
import {measure,allowance} from './qa-run.mjs'
import {engine,loadRun} from './qa-evidence.mjs'
import {decide} from './qa-decision.mjs'
import {readReviews} from './qa-review.mjs'

const serial=n=>String(n).padStart(6,'0')+'.json'
export async function append(ctx,event){
  const folder=await directory(join(ctx.dir,'events'),true)
  const parent=ctx.events.at(-1)?.hash||ctx.meta.hash
  const data={...event,parent,at:Date.now()},row={...data,hash:digest(data)}
  const temp=join(folder,randomUUID()+'.tmp')
  const handle=await open(temp,'wx')
  try{await handle.writeFile(json(row));await handle.sync()}finally{await handle.close()}
  const file=join(folder,serial(ctx.events.length+1))
  ensure(!await stat(file),'Concurrent journal change')
  await rename(temp,file)
  ctx.events.push(row)
  return row
}
export async function session(dir,{root=process.cwd(),driverRoot=root,recovery=false}={}){
  dir=await realpath(await directory(dir))
  root=await realpath(await directory(root))
  separate(root,dir)
  const meta=await readJSON(join(dir,'session.json'))
  const {hash,...data}=meta
  const plan=validatePlan(await readJSON(join(dir,'plan.json')))
  ensure(meta.schemaVersion===1&&hash===digest(data)&&meta.plan===digest(plan)&&meta.root===sha(root),'Changed session, site or plan')
  if(!recovery)ensure(meta.engine===await engine(),'QA engine changed. Start a new comparison.')
  const folder=await directory(join(dir,'events'))
  const events=[]
  for(const name of (await readdir(folder)).filter(n=>n.endsWith('.json')).sort()){
    ensure(name===serial(events.length+1),'Missing journal event')
    const {hash,...event}=await readJSON(join(folder,name))
    ensure(event.parent===(events.at(-1)?.hash||meta.hash)&&digest(event)===hash,'Damaged session history')
    events.push({...event,hash})
  }
  return {root,dir,meta,events,plan,driverRoot,limits:{...defaults,...plan.budget}}
}
export async function mutate(dir,options,fn){
  // Validate ownership and scope before even creating a lock. Re-read after acquiring it.
  const initial=await session(dir,options)
  return locked(initial,async()=>fn(await session(initial.dir,options)))
}
export function usage(ctx){
  const charges=ctx.events.filter(e=>e.kind==='reserve')
  const sum=k=>charges.reduce((n,e)=>n+(e[k]||0),0)
  const deadline=ctx.meta.started+ctx.limits.seconds*1000
  return {rounds:sum('rounds'),screens:sum('screens'),modelCalls:sum('modelCalls'),deadline,expired:Date.now()>=deadline}
}
export async function charge(ctx,job,{rounds=0,screens=0,modelCalls=0}={}){
  const used=usage(ctx)
  ensure(!used.expired,'Session time exhausted')
  for(const [k,n] of Object.entries({rounds,screens,modelCalls}))
    ensure(Number.isSafeInteger(n)&&n>=0&&used[k]+n<=ctx.limits[k],'Budget exhausted: '+k)
  return append(ctx,{kind:'reserve',job,rounds,screens,modelCalls,id:randomUUID()})
}
export const attempts=ctx=>ctx.events.filter(e=>e.kind==='measured')
export const last=(ctx,kind)=>ctx.events.findLast(e=>e.kind===kind)
export const frozen=ctx=>last(ctx,'selection')
export function mutable(ctx){
  ensure(!frozen(ctx),'Frozen selection. Compare revised candidates in a new session.')
  ensure(!last(ctx,'stop'),'Stopped session. Inspect its history.')
}
export async function note(ctx,run,name,extra={}){
  return append(ctx,{kind:'measured',name,receipt:run.receipt.id,source:run.inputs.source,
    screens:run.inputs.screens,elapsedMs:run.inputs.elapsedMs,...extra})
}
export async function sessionReviews(ctx,name,run){
  const review=ctx.events.findLast(e=>e.kind==='review'&&e.name===name)
  if(!review)return []
  const pairs=await readReviews(run,join(ctx.dir,'reviews',review.id+'.json'))
  ensure(digest(pairs)===review.digest,'Changed human or model evidence')
  return pairs
}
export async function resultFor(ctx,item,{verifySource=false}={}){
  ensure(item&&/^(baseline|control|option-[ABC]|round-[1-3])$/.test(item.name),'Unknown round')
  const root=item.name==='baseline'?ctx.root:join(ctx.dir,item.name,'site')
  const run=await loadRun(join(ctx.dir,item.name,'qa'),{expected:item.receipt,currentPlan:ctx.plan,
    root:verifySource?root:undefined})
  ensure(!run.errors.length,'Stale measurement or changed site')
  const pairs=await sessionReviews(ctx,item.name,run)
  return {item,root,run,decision:decide(run,pairs),pairs}
}
export async function copyInputs(root,assets){
  await fresh(root)
  for(const [name,bytes] of assets){
    const parts=name.split('/'),file=parts.pop()
    const dir=await directory(join(root,...parts),true)
    const handle=await open(join(dir,file),'wx')
    try{await handle.writeFile(bytes)}finally{await handle.close()}
  }
}
export async function startSession(plan,dir,{root=process.cwd(),driverRoot=root,automatic}={}){
  validatePlan(plan)
  ensure(plan.data==='synthetic'&&policy(plan.mode).copy,'Session requires a copy-capable mode with synthetic data')
  root=await realpath(await directory(root))
  separate(root,dir)
  const initial=await snapshot(plan,root)
  const data={schemaVersion:1,id:randomUUID(),root:sha(root),plan:digest(plan),source:initial.id,
    started:automatic?.started??Date.now(),engine:await engine(),...automatic?{automatic:automatic.id}:{}}
  dir=await fresh(dir)
  await writeNew(dir,{'plan.json':json(plan),'session.json':json({...data,hash:digest(data)})})
  await directory(join(dir,'events'),true)
  return mutate(dir,{root,driverRoot},async ctx=>{
    if(automatic)await charge(ctx,'redesign-reference',{screens:automatic.reference})
    const screens=allowance(plan)
    await charge(ctx,'baseline',{screens})
    const baseline=join(dir,'baseline','qa')
    const base=await measure(plan,{root,out:baseline,driverRoot,deadline:usage(ctx).deadline})
    await note(ctx,base,'baseline')
    ensure(base.inputs.source===initial.id&&!base.inputs.coverage.missing.length,'Baseline incomplete')
    if(!plan.check.origin){
      await charge(ctx,'control',{screens})
      const copy=join(dir,'control','site')
      await copyInputs(copy,initial.assets)
      const control=await measure(plan,{root:copy,out:join(dir,'control','qa'),driverRoot,baseline,deadline:usage(ctx).deadline})
      await note(ctx,control,'control')
      const stable=r=>digest(r.records.map(v=>[v.point.id,v.images.map(i=>i.sha),v.gaps,
        v.rows.map(i=>[i.rule,i.status]).filter(([id])=>id!=='REG-02')]))
      if(stable(base)!==stable(control)||control.inputs.source!==initial.id||control.inputs.coverage.missing.length||
        control.records.some(r=>r.rows.some(i=>i.rule==='REG-02'&&i.status!=='passed'))){
        await append(ctx,{kind:'stop',reason:'unstable-control'})
        throw Error('Unstable replay of the untouched copy')
      }
    }
    return summary(ctx)
  })
}
export function summary(ctx){
  return {mode:ctx.plan.mode,limits:ctx.limits,used:usage(ctx),runs:attempts(ctx).map(e=>e.name),
    stop:last(ctx,'stop')?.reason,selection:frozen(ctx)?.hash,history:ctx.events.map(e=>({
      kind:e.kind,id:e.id,job:e.job,name:e.name,reason:e.reason,status:e.status,at:e.at,
      screens:e.screens,modelCalls:e.modelCalls,elapsedMs:e.elapsedMs,source:e.source,receipt:e.receipt}))}
}
export async function reserveReview(dir,options,name,count){
  return mutate(dir,options,async ctx=>{
    mutable(ctx)
    ensure(attempts(ctx).some(i=>i.name===name)&&count>0,'Choose an existing round and positive call budget')
    const row=await charge(ctx,'review-'+name,{modelCalls:count})
    return {reservation:row.id,used:usage(ctx)}
  })
}
export async function attachReview(dir,options,name,file,reservation){
  return mutate(dir,options,async ctx=>{
    mutable(ctx)
    const {run}=await resultFor(ctx,attempts(ctx).find(i=>i.name===name),{verifySource:true})
    const pairs=await readReviews(run,file)
    const models=pairs.filter(p=>p.first.kind==='model').length
    if(models){
      const cost=ctx.events.find(e=>e.kind==='reserve'&&e.job==='review-'+name&&e.id===reservation)
      ensure(cost?.modelCalls>=2*models&&!ctx.events.some(e=>e.kind==='review'&&e.reservation===reservation),'Missing or spent model budget')
    }
    const id=randomUUID()
    await writeNew(ctx.dir,{['reviews/'+id+'.json']:json(pairs)})
    await append(ctx,{kind:'review',name,id,reservation,digest:digest(pairs)})
    return {status:decide(run,pairs).status,used:usage(ctx)}
  })
}
// No automatic lock stealing. Confirm a dead process and compare the exact lock before removal.
export async function clearDeadLock(dir,write,options){
  const ctx=await session(dir,{...options,recovery:true})
  const file=join(ctx.dir,'mutation.lock')
  const lock=await readJSON(file)
  ensure(Number.isSafeInteger(lock.pid)&&lock.pid>0&&typeof lock.token==='string','Invalid lock')
  let dead=false
  try{process.kill(lock.pid,0)}catch(e){dead=e.code==='ESRCH'}
  ensure(dead,'The session owner may still be running')
  if(write){
    ensure(digest(await readJSON(file))===digest(lock),'Concurrent lock change')
    await unlink(file)
  }
  return {dead,cleared:write}
}
