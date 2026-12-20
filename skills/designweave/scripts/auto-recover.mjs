import {randomUUID} from 'node:crypto'
import {join,resolve} from 'node:path'
import {realpath,readdir,unlink} from 'node:fs/promises'
import {digest,ensure,json,sha} from './spec-model.mjs'
import {readBytes,readJSON,directory,stat,writeNew} from './spec-io.mjs'
import {readTree,fence} from './auto-source.mjs'
import {dispose,render,serve} from './auto-build.mjs'
import {redRun,serial} from './auto-plan.mjs'
import {exclusive,lockName,rebuild,verifyLive,writeBatches,projectChecks} from './auto-apply.mjs'
import {edit,history,recover,undoContext,verify} from './redesign-edit.mjs'
import {attempts,clearDeadLock,session} from './qa-session.mjs'
import {engine,loadRun} from './qa-evidence.mjs'

const changedEngine='QA engine changed. Use the trusted version that recorded the baseline to verify recovery.'

async function outstanding(ctx,source){
  const open=[]
  for(const [path,hash] of Object.entries(source)){
    try{if(sha(await readBytes(join(ctx.root,path),2*1024*1024))===hash)continue}catch{}
    open.push(path)
  }
  return open
}
export async function releaseAbandoned(ctx){
  const path=lockName(ctx.root)
  if(!await stat(path))return
  const lock=await readJSON(path)
  ensure(lock.run===ctx.access.id&&Number.isSafeInteger(lock.pid)&&lock.pid>0&&lock.token,
    'Another site session owns this lock')
  try{
    process.kill(lock.pid,0)
    throw Error('The site writer is still running')
  }catch(error){if(error.code!=='ESRCH')throw error}
  ensure(digest(lock)===digest(await readJSON(path)),'Lock owner changed')
  await unlink(path)
}
async function replay(ctx,options,source){
  const s=await session(ctx.qa,{...serial(ctx),recovery:true})
  ensure(s.meta.automatic===ctx.access.id&&s.meta.plan===digest(ctx.plan),'Recovery plan mismatch')
  const ref=await loadRun(join(ctx.qa,'baseline','qa'),{expected:attempts(s)[0].receipt,currentPlan:ctx.plan})
  const current=await readTree(ctx.root)
  ensure(current.id===source,'The restored tree differs from the original')
  if(!ctx.tree)ctx.tree=current
  if(!ctx.original)ctx.original=await render(ctx,current.sources)
  if(ctx.original.build&&!ctx.service)
    ctx.service=await serve(ctx,ctx.original,Number(new URL(ctx.plan.check.origin).port))
  await rebuild(ctx,{},ctx.original)
  await projectChecks(ctx,options,'restore')
  // Only a matching QA engine can compare this reference. Preserve the restoration and its journal.
  ensure(!ref.errors.some(e=>e.file==='engine'),changedEngine)
  const result=await verifyLive(ctx,{},ref,'restore')
  ensure(result.status==='matched','Incomplete restoration')
  await fence(ctx)
  return result
}

// Reverse only the batches still active in the redesign journal, including after a process death.
export async function rollback(ctx,options={},reason='requested'){
  const raw=await redRun(ctx)
  const owned=await undoContext(raw)
  const scope=await readJSON(join(ctx.work,'scope.json'))
  ensure(raw.run.automatic===ctx.access.id&&scope.id===ctx.access.id&&scope.plan===digest(ctx.plan),
    'This run does not own the requested work')
  const initial=await history(owned)
  const restored=[],warnings=[]
  if(!initial.pending&&!initial.active.size&&!initial.events.length){
    if(await stat(join(ctx.red,'mutation.lock'))){
      await ctx.access.check('restore')
      await recover(raw,true)
    }
    return {status:'unchanged',reason,restored,remaining:[]}
  }
  if(!initial.pending&&!initial.active.size&&!options.checks){
    // No source edit or budget charge on a repeated, already verified undo.
    for(const name of await readdir(ctx.work)){
      if(!/^restore-[a-f0-9-]{36}\.json$/.test(name))continue
      const done=await readJSON(join(ctx.work,name))
      if(done.status!=='restored'||done.id!==ctx.access.id||done.verified?.phase!=='restore')continue
      const stamp=done.verified.stamp
      ensure(/^[a-f0-9-]{36}$/.test(stamp),'Invalid verification key')
      if((await readTree(ctx.root)).id!==scope.source)break
      const run=await loadRun(join(ctx.work,'verified',stamp,'qa'),{expected:done.verified.receipt,currentPlan:ctx.plan})
      if(!run.errors.length)return {...done,reason,restored,previous:true}
    }
  }
  let verified
  try{
    await ctx.access.check('restore')
    await recover(raw,true)
    const state=await history(owned)
    for(const [batch] of [...state.active].reverse()){
      await ctx.access.check('restore')
      const step=await edit(raw,batch,'undo',true)
      ensure(step.changed,'Unexpected batch status')
      restored.push(batch)
      // A check failure cannot turn a failed build into a reason to leave earlier edits in place.
      try{
        const remaining=await history(owned)
        const expected=Object.fromEntries([...remaining.active.values()].flatMap(v=>v.changes.map(f=>[f.path,f.after])))
        if(!ctx.tree){
          const tree=await readTree(ctx.root)
          ctx.tree={...tree,hashes:{...tree.hashes,...raw.run.hashes}}
        }
        if(ctx.tree.compiled&&!ctx.service){
          const view=await render(ctx,(await readTree(ctx.root)).sources)
          ctx.service=await serve(ctx,view,Number(new URL(ctx.plan.check.origin).port))
        }
        await rebuild(ctx,expected)
        ensure((await verify(raw)).status==='passed','Protected task did not replay')
      }catch(error){warnings.push(batch+' · '+error.message)}
    }
    const end=await history(owned)
    ensure(!end.pending&&!end.active.size,'Unfinished recovery')
    verified=await replay(ctx,options,scope.source)
  }catch(error){warnings.push(error.message)}
  const remaining=await outstanding(ctx,raw.run.hashes)
  const state=await history(owned)
  const incomplete=remaining.length||state.pending||state.active.size
  const status=incomplete?'partial':verified?'restored':'restore-unverified'
  const record={id:ctx.access.id,status,reason,restored,remaining,warnings,verified}
  await writeNew(ctx.work,{['restore-'+randomUUID()+'.json']:json(record)})
  return record
}
export async function applyVerified(ctx,pick,options={}){
  return exclusive(ctx,async()=>{
    const state=await history(await undoContext(await redRun(ctx)))
    ensure(!state.pending&&!state.events.length&&!state.active.size,'Cannot replay an application')
    try{return await writeBatches(ctx,pick,options)}
    catch(error){
      try{return await rollback(ctx,options,error.message)}
      catch(problem){
        return {status:'restore-unverified',reason:error.message,warnings:[problem.message],
          remaining:await outstanding(ctx,Object.fromEntries(ctx.tree.editable.map(f=>[f,ctx.tree.hashes[f]])))}
      }
    }
  })
}
export async function restoreAuto(work,options={}){
  const root=await realpath(await directory(options.root||process.cwd()))
  work=await realpath(await directory(work))
  const scope=await readJSON(join(work,'scope.json'))
  const qa=join(work,'qa'),plan=await readJSON(join(qa,'plan.json'))
  const ctx={root,work,optimization:scope.optimization,guidance:scope.guidance,flagship:scope.flagship,interactions:scope.interactions,delegated:scope.delegated,red:join(work,'redesign'),qa,plan,qaRoot:plan.check.origin?join(work,'build'):root,
    toolchain:resolve(options.toolchain||root),driverRoot:resolve(options.driverRoot||root),servers:[],
    access:{id:scope.id,close(){},async check(op){
      ensure(op==='restore'&&options.write===true&&(!options.allowed||await options.allowed({op,root,id:scope.id})===true),
        'Explicit recovery authorization required')
    }}}
  const raw=await redRun(ctx)
  if(raw.brief.id==='optimization'&&raw.run.automatic){
    const binding=await readJSON(join(work,'decision.json'))
    const {hash,...details}=binding
    ensure(scope.optimization&&hash===digest(details)&&binding.automatic===scope.id&&
      binding.optimization===digest(scope.optimization)&&digest(binding.interactions)===digest(scope.interactions)&&
      binding.source===scope.source&&binding.plan===scope.plan,'Changed optimization recovery record')
  }
  ensure(raw.run.automatic===scope.id&&scope.plan===digest(plan),'Mismatched recovery scope')
  const state=await history(await undoContext(raw))
  if(!options.write){
    const recorded=await readJSON(join(qa,'session.json'))
    const warnings=recorded.engine===await engine()?[]:[changedEngine]
    return {status:'preview',active:[...state.active.keys()],pending:state.pending?.batch||null,
      remaining:await outstanding(ctx,raw.run.hashes),...(warnings.length?{warnings}:{})}
  }
  await ctx.access.check('restore')
  options.onWorkspace?.(work)
  await releaseAbandoned(ctx)
  try{
    return await exclusive(ctx,async()=>{
      if(await stat(join(ctx.qa,'mutation.lock')))await clearDeadLock(ctx.qa,true,serial(ctx))
      return rollback(ctx,options)
    })
  }finally{await dispose(ctx)}
}
