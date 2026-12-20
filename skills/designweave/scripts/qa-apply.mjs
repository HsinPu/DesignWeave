import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {link,unlink} from 'node:fs/promises'
import {digest,ensure,sha} from './spec-model.mjs'
import {stat,readBytes,writeNew} from './spec-io.mjs'
import {allowWrite} from './qa-rules.mjs'
import {snapshot} from './qa-plan.mjs'
import {allowance,measure} from './qa-run.mjs'
import {decide} from './qa-decision.mjs'
import {choices} from './qa-repair.mjs'
import {append,attempts,charge,frozen,last,mutate,usage} from './qa-session.mjs'
import {replaceSource,edit,verify as verifyRedesign} from './redesign-edit.mjs'
import {selected} from './redesign-selection.mjs'
import {openRun} from './redesign-inventory.mjs'
import {loadRun} from './qa-evidence.mjs'

const limit=2*1024*1024
const backup=(ctx,id,i)=>join(ctx.dir,'backups',id,i+'.bin')
async function checked(path,expected){
  const bytes=await readBytes(path,limit)
  ensure(sha(bytes)===expected,'Concurrent change. Preserve both versions: '+path)
  return bytes
}
async function recheck(ctx,id,op,authorized){
  const baseline=join(ctx.dir,'baseline','qa')
  const out=join(ctx.dir,'verification',id+'-'+op)
  const actual=await measure(ctx.plan,{root:ctx.root,driverRoot:ctx.driverRoot,out,baseline:op==='apply'?baseline:undefined,
    deadline:op==='apply'?usage(ctx).deadline:undefined})
  const ref=authorized||await loadRun(baseline,{expected:attempts(ctx)[0].receipt,checkEngine:false})
  const signature=run=>digest(run.records.map(r=>[r.point.id,r.images.map(i=>[i.kind,i.sha,i.offset]),r.gaps,
    r.rows.map(q=>[q.rule,q.status,q.why])]))
  const match=!ref.errors.length&&actual.inputs.browser===ref.inputs.browser&&actual.inputs.platform===ref.inputs.platform&&
    actual.inputs.source===ref.inputs.source&&signature(actual)===signature(ref)&&!actual.inputs.coverage.missing.length&&
    actual.records.every(r=>r.images.length&&!r.gaps.length)
  // The visual judgement is referenced, never regenerated. It applies only to byte-identical images.
  const concrete=decide(actual)
  const ok=match&&(op==='undo'||(!concrete.blocks.length&&concrete.cells.every(c=>c.rule==='VIS-01'||
    ['passed','failed','excluded'].includes(c.status))))
  await append(ctx,{kind:'rechecked',id,job:op,status:ok?'matched':'unverified',receipt:actual.receipt.id,
    reference:ref.receipt.id,screens:actual.inputs.screens})
  return ok
}
function confirmTask(ctx,task){
  const selection=frozen(ctx)
  ensure(task&&selection&&task.selection===selection.hash&&selection.plan===ctx.meta.plan&&
    digest(task.changes.map(c=>c.path))===digest(selection.files)&&task.changes.every(c=>ctx.plan.writable.includes(c.path)),
    'Operation outside the frozen selection')
}
// Repair an interrupted sibling swap only when all file identities are known.
async function interrupted(path,id,before,after){
  const temp=path+'.dw-'+id+'.tmp',old=path+'.dw-'+id+'.old'
  const s=await stat(temp),present=await stat(path),prior=await stat(old)
  if(!s&&!prior)return
  const same=(a,b)=>a&&b&&a.isFile()&&b.isFile()&&a.dev===b.dev&&a.ino===b.ino
  if(s?.nlink===2&&same(s,prior)&&present)await unlink(old)
  else if(s?.nlink===2&&same(s,present))await unlink(temp)
  if(await stat(temp))await checked(temp,after)
  if(await stat(old)){
    await checked(old,before)
    if(!present)await link(old,path)
    else ensure([before,after].includes(sha(await readBytes(path,limit))),'Manual merge required')
    await unlink(old)
  }
  if(await stat(temp))await unlink(temp)
}
async function restore(ctx,task){
  confirmTask(ctx,task)
  const conflicts=[]
  for(const [i,f] of [...task.changes.entries()].reverse()){
    const path=join(ctx.root,f.path)
    try{
      const old=await checked(backup(ctx,task.id,i),f.before)
      await interrupted(path,task.id,f.before,f.after)
      await interrupted(path,task.id+'-undo',f.after,f.before)
      const current=sha(await readBytes(path,limit))
      if(current===f.before)continue
      ensure(current===f.after,'Concurrent edit')
      await replaceSource(path,f.after,old,task.id+'-undo')
      await checked(path,f.before)
    }catch{conflicts.push(f.path)}
  }
  const item=await append(ctx,{kind:conflicts.length?'conflict':'restored',id:task.id,conflicts})
  if(conflicts.length)return {restored:false,verified:false,conflicts}
  const verified=await recheck(ctx,item.hash.slice(0,24),'undo').catch(()=>false)
  return {restored:true,verified,conflicts}
}
export async function undo(dir,options){
  return mutate(dir,{...options,recovery:true},async ctx=>{
    const task=last(ctx,'write')
    confirmTask(ctx,task)
    if(last(ctx,'restored'))return {restored:true,verified:last(ctx,'rechecked')?.job==='undo'&&last(ctx,'rechecked').status==='matched',already:true}
    if(!options.write)return {preview:true,files:task.changes.map(f=>f.path)}
    return restore(ctx,task)
  })
}
async function verifySelection(ctx,approval,verifyOriginal=true){
  const selection=frozen(ctx)
  ensure(selection&&selection.hash===approval&&!last(ctx,'write'),'Missing, changed or already used selection')
  const {eligible,baseline}=await choices(ctx,verifyOriginal)
  const approved=eligible.find(r=>r.item.name===selection.name)
  ensure(approved&&selection.decision===digest(approved.decision)&&selection.source===approved.run.inputs.source&&
    selection.receipt===approved.run.receipt.id,'Selected evidence is no longer valid')
  return {selection,approved,baseline}
}
export async function apply(dir,options){
  return mutate(dir,options,async ctx=>{
    ensure(!ctx.meta.automatic||!options.write,'Use the live automatic session for staged application')
    const {selection,approved,baseline}=await verifySelection(ctx,options.approval)
    const changes=selection.files.map(path=>({path,before:baseline.run.inputs.hashes[path],after:approved.run.inputs.hashes[path]}))
    if(!options.write)return {preview:true,changes}
    ensure(!ctx.plan.check.origin,'Use the staged build and redesign workflow for compiled sources')
    allowWrite(ctx.plan,selection.files,{write:options.write,approval:options.approval,selected:selection.hash})
    ensure(!approved.run.inputs.coverage.unassigned.length,'Resolve unassigned routes before writing')
    const id=randomUUID(),copies={},values=[]
    for(const [i,c] of changes.entries()){
      copies['backups/'+id+'/'+i+'.bin']=await checked(join(ctx.root,c.path),c.before)
      values.push(await checked(join(approved.root,c.path),c.after))
    }
    // Reserve both verification and a possible rollback before any original is touched.
    await charge(ctx,'apply-and-recovery',{screens:2*allowance(ctx.plan)})
    await writeNew(ctx.dir,copies)
    for(const [i,c] of changes.entries())await checked(backup(ctx,id,i),c.before)
    ensure((await snapshot(ctx.plan,ctx.root)).id===ctx.meta.source,'Changed original')
    const task=await append(ctx,{kind:'write',selection:selection.hash,id,changes})
    try{
      for(const [i,c] of changes.entries()){
        ensure(!usage(ctx).expired,'Session expired')
        await replaceSource(join(ctx.root,c.path),c.before,values[i],id)
        await options.afterFile?.(i)
      }
      ensure((await snapshot(ctx.plan,ctx.root)).id===selection.source,'Changed during application')
      ensure(await recheck(ctx,id,'apply',approved.run),'Verification after application failed')
      ensure((await snapshot(ctx.plan,ctx.root)).id===selection.source,'Changed during verification')
      await append(ctx,{kind:'applied',id,selection:selection.hash})
      return {applied:true,verified:true,files:selection.files,backup:'backups/'+id}
    }catch(error){
      const recovery=await restore(ctx,task)
      return {applied:false,reason:error.message,recovery}
    }
  })
}

async function verifyBatch(raw){
  // SP-07 verifies from the real target directory, independent of the QA caller's working directory.
  const cli=fileURLToPath(new URL('./redesign.mjs',import.meta.url))
  const {stdout}=await promisify(execFile)(process.execPath,[cli,'verify',raw.dir],
    {cwd:raw.root,windowsHide:true,maxBuffer:8*1024*1024})
  return JSON.parse(stdout)
}

// Redesign owns all source writes, batch order, manual review, verification and undo.
export async function batch(dir,options,project,batchId){
  return mutate(dir,options,async ctx=>{
    ensure(ctx.plan.mode==='implement','Use an implementation plan')
    const {approved,selection}=await verifySelection(ctx,options.approval,false)
    const auto=ctx.meta.automatic?options.automatic:null
    if(ctx.meta.automatic){
      ensure(auto&&auto.id===ctx.meta.automatic&&last(ctx,'linked')?.binding===auto.binding&&
        (!options.write||typeof auto.beforeWrite==='function'&&typeof auto.rebuild==='function'),'Live automatic approval required')
    }
    const raw=await openRun(project,auto?.root||ctx.root)
    ensure(raw.run.automatic===ctx.meta.automatic,'Different automatic request')
    if(auto)Object.assign(raw,{driverRoot:ctx.driverRoot,beforeWrite:auto.beforeWrite})
    const current=await selected(raw)
    if(auto)ensure(current.selection.hash===last(ctx,'linked').selection,'Automatic selection changed')
    ensure(digest(current.plan)===digest(ctx.plan.check),'Redesign and QA checks differ')
    ensure(!last(ctx,'batch')||last(ctx,'batch').selection===current.selection.hash,'Selection changed between batches')
    const baseline=await loadRun(join(ctx.dir,'baseline','qa'),{expected:attempts(ctx)[0].receipt})
    for(const [f,h] of Object.entries(current.run.hashes))ensure(baseline.inputs.hashes[f]===h,'Redesign baseline differs')
    const files=Object.keys(current.option.changes)
    ensure(files.length&&files.every(f=>ctx.plan.writable?.includes(f)&&
      approved.run.inputs.hashes[f]===current.option.changes[f]),'Different approved design or files')
    ensure(selection.files.every(f=>files.includes(f)||Object.values(ctx.plan.build||{}).includes(f)),'Unapproved candidate differences')
    if(options.write&&auto){
      ensure(last(ctx,'reserve')?.id===auto.reserve&&!usage(ctx).expired,'Missing automatic verification reserve')
    }else if(options.write)await charge(ctx,'redesign-'+batchId,{screens:2*allowance(ctx.plan)})
    const result=await edit(raw,batchId,'apply',options.write)
    if(!result.changed)return result
    let verification
    if(auto){
      await auto.rebuild()
      verification=await verifyRedesign(raw)
      await append(ctx,{kind:'batch',name:batchId,selection:current.selection.hash,status:verification.status})
      return {result,verification}
    }
    try{verification=await verifyBatch(raw)}catch{verification={status:'unverified'}}
    const recovery=verification.status!=='passed'?await edit(raw,batchId,'undo',true):null
    const retest=recovery?await verifyBatch(raw).catch(()=>({status:'unverified'})):null
    await append(ctx,{kind:'batch',name:batchId,selection:current.selection.hash,status:verification.status,
      recovery:retest?.status})
    return {result,verification,recovery,retest}
  })
}

// Structural sessions add one verified dependency group to the same writer and append-only event chain.
// The caller owns both locks. An interrupted group is recoverable, never resumed.
export async function structuralBatch(ctx,journal,{fence,step,verify}){
  const {journalState,startBatch,logFile,finishBatch,certify}=await import('./sr-journal.mjs')
  const {publish}=await import('./sr-files.mjs')
  const {run,root}=journal
  const {decision,plan,work,pick,access}=ctx
  ensure(run.structural===1&&run.mode==='rehearsal'&&root===ctx.root&&root===join(work,'..','trial',ctx.site||'')&&
    run.id===access.id&&run.claim===access.claim&&run.decision===decision.id&&run.plan===plan.id&&
    decision.selected===pick.result.name&&pick.result.technical&&pick.candidate.identity===journal.selection.approval&&
    digest(run.changes.map(c=>c.path))===digest(plan.batches[0])&&plan.batches.length===1,'Unbound structural batch')
  const {state}=await journalState(journal)
  const completed=new Map()
  const permit=async()=>access.permit(run.decision)
  await permit()
  await fence(completed)
  await startBatch(journal,state)
  for(const [index,c] of run.changes.entries()){
    await step('before',c,index)
    await permit()
    await fence(completed)
    await logFile(journal,state,run.op,c.path,'intent')
    const body=pick.candidate.files.get(c.path)
    const published=await publish(root,c,body,run.op,async identity=>{
      await logFile(journal,state,run.op,c.path,'staged',identity)
      await step('staged',c,index)
      await permit()
    })
    await step('published',c,index)
    await logFile(journal,state,run.op,c.path,'completed',published)
    completed.set(c.path,published)
    await fence(completed)
  }
  await finishBatch(journal,state)
  await step('written')
  await permit()
  const receipt=await verify()
  await fence(completed)
  await step('verified')
  await permit()
  await fence(completed)
  await certify(journal,receipt)
  return receipt
}
