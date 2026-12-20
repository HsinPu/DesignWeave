// A run owns an append-only journal, never a Git checkout. Backups are private.
import {randomUUID} from 'node:crypto'
import {readdir,rename,unlink,open,link,readFile} from 'node:fs/promises'
import {dirname,join,relative,sep} from 'node:path'
import {digest,sha,ensure,fields,json,text} from './spec-model.mjs'
import {directory,readBytes,stat,writeNew} from './spec-io.mjs'
import {permit,identity,local} from './redesign-core.mjs'
import {record,save,seal,recordLimit} from './redesign-contract.mjs'
import {unchanged,original,review} from './redesign-evidence.mjs'
import {selected} from './redesign-selection.mjs'
import {manualKeys,nextBlock,reviewRows,sameSet} from './redesign-batches.mjs'
import {verify as verifySpec,openProject,saveProject} from './spec-project.mjs'

const sourceLimit=2*1024*1024
const now=()=>new Date().toISOString()
const serial=index=>'events/'+String(index).padStart(8,'0')+'.json'
export async function locked(ctx,task){
  const lock=join(ctx.dir,'mutation.lock')
  const owner=json({pid:process.pid,token:randomUUID(),at:now()})
  const handle=await open(lock,'wx')
  try{
    await handle.writeFile(owner)
    await handle.sync()
    return await task()
  }finally{
    await handle.close()
    if((await readBytes(lock)).toString()===owner)await unlink(lock)
  }
}
export async function undoContext(ctx){
  const selection=await record(ctx,'selection.json')
  const schedule=await record(ctx,'batches.json')
  ensure(schedule.hash===selection.schedule,'Changed batch plan')
  return {...ctx,selection,batches:schedule.batches}
}
export async function history(ctx){
  const folder=join(ctx.dir,'events'),events=[]
  if(await stat(folder)){
    const names=(await readdir(await directory(folder))).filter(n=>n.endsWith('.json')).sort()
    for(const [i,name] of names.entries()){
      ensure('events/'+name===serial(i+1),'Missing or unexpected journal entry')
      const item=await record(ctx,serial(i+1))
      ensure(item.parent===(events.at(-1)?.hash??ctx.selection.hash),'Journal sequence changed')
      events.push(item)
    }
  }
  const active=new Map(),reviews=new Map()
  let pending=null,validation=null
  for(const e of events){
    if(e.kind==='begin'){
      ensure(!pending&&['apply','undo'].includes(e.op)&&ctx.batches.some(b=>b.id===e.batch),'Invalid operation sequence')
      validateIntent(ctx,e)
      ensure((e.op==='apply')!==active.has(e.batch),'Repeated change in journal')
      pending=e
    }else if(e.kind==='source'&&ctx.run.structural===1){
      ensure(pending&&pending.id===e.id&&pending.changes.some(f=>f.path===e.path)&&
        ['intent','staged','completed','restoring','restored'].includes(e.step),'Unexpected structural file event')
    }else if(e.kind==='done'||e.kind==='reverted'){
      ensure(pending&&pending.id===e.id,'Unmatched operation')
      if(e.kind==='done'){
        if(pending.op==='apply')active.set(pending.batch,pending)
        else active.delete(pending.batch)
      }
      pending=null
      validation=null
      reviews.clear()
    }else if(e.kind==='verify'){
      ensure(!pending&&sameSet(e.active,active.keys())&&e.selection===ctx.selection.hash,'Invalid verification scope')
      validation=e
      reviews.clear()
    }else if(e.kind==='review'){
      ensure(!pending&&validation&&e.verification===validation.id,'Stale review')
      for(const row of e.rows)reviews.set(row.key,row)
    }else throw Error('Unknown journal entry')
  }
  return {events,active,pending,validation,reviews}
}
export async function append(ctx,state,event){
  const index=state.events.length+1
  const data=seal(ctx,{...event,at:now(),parent:state.events.at(-1)?.hash??ctx.selection.hash})
  const target=join(ctx.dir,serial(index))
  const folder=await directory(dirname(target),true)
  const temp=join(folder,randomUUID()+'.tmp')
  const handle=await open(temp,'wx')
  try{
    await handle.writeFile(json(data))
    await handle.sync()
  }finally{await handle.close()}
  ensure(!await stat(target),'Concurrent journal update')
  await rename(temp,target)
  state.events.push(data)
  return data
}
export function expected(ctx,state){
  const hashes={...ctx.guard.inputs,...ctx.run.hashes}
  for(const task of state.active.values())for(const file of task.changes)hashes[file.path]=file.after
  return hashes
}
function validateGrant(ctx,d){
  fields(d,'schemaVersion selection reason','implementation approval')
  ensure(d.schemaVersion===1&&ctx.selection.hash===d.selection,'Approval does not match selection')
  text(d.reason,'reason',500)
}
export async function authorize(ctx,d){
  return locked(ctx,async()=>{
    ctx=await selected(ctx)
    ensure(ctx.policy.mode==='preview','Run already scoped for implementation')
    await original(ctx)
    validateGrant(ctx,d)
    await save(ctx,'authorization.json',{approval:d,at:now()})
    return {authorized:ctx.option.design.files,selection:d.selection}
  })
}
async function authorized(ctx,paths){
  if(ctx.policy.mode==='preview'){
    ensure(await stat(join(ctx.dir,'authorization.json')),'Preview only. Implementation requires authorization.')
    validateGrant(ctx,(await record(ctx,'authorization.json')).approval)
  }
  permit({...ctx.brief,mode:'implement'},paths,true)
}
const backup=(ctx,id,i)=>join(ctx.dir,'runs',local(id),'before',i+'.bin')
async function checked(path,hash){
  const data=await readBytes(path,sourceLimit)
  ensure(sha(data)===hash,'Concurrent edit or changed bytes: '+path)
  return data
}
// Stage a sibling, then check the exact displaced file. Link without clobbering a
// concurrent creator. In a conflict preserve both versions for manual recovery.
async function replace(path,before,bytes,id,ready){
  const info=await stat(path)
  ensure(info?.isFile()&&!info.isSymbolicLink()&&info.nlink===1,'Invalid source path')
  const temp=path+'.dw-'+id+'.tmp',old=path+'.dw-'+id+'.old'
  ensure(!await stat(old),'Unfinished file move: '+old)
  const handle=await open(temp,'wx',info.mode&0o777)
  try{
    await handle.writeFile(bytes)
    await handle.chmod(info.mode&0o777)
    await handle.sync()
  }finally{await handle.close()}
  try{
    if(ready)await ready(temp)
    // Probe before displacing the source. On Windows the next rename to this name
    // can inherit the probe's creation time. A structural journal tracks that time,
    // so the probe must refer to the file that will be moved here.
    await link(ready?path:temp,old)
    await unlink(old)
    await checked(path,before)
    await rename(path,old)
    try{
      await checked(old,before)
      await link(temp,path)
    }catch(error){
      if(!await stat(path)){
        await link(old,path)
        await unlink(old)
      }
      throw error
    }
    await unlink(old)
  }finally{
    if(sha(await readFile(temp))===sha(bytes))await unlink(temp)
  }
}
export {replace as replaceSource,reconcile as reconcileSource}
function validateIntent(ctx,task){
  const batch=ctx.batches.find(b=>b.id===task.batch)
  ensure(batch&&digest(batch.files)===digest(task.changes.map(c=>c.path)),'Unexpected operation files')
  for(const f of task.changes){
    ensure(ctx.brief.files.includes(f.path)&&ctx.run.hashes[f.path]===(task.op==='apply'?f.before:f.after),
      'Unexpected baseline: '+f.path)
  }
}
async function revert(ctx,state,task){
  validateIntent(ctx,task)
  for(const [i,file] of [...task.changes.entries()].reverse()){
    const path=join(ctx.root,file.path)
    const bytes=await checked(backup(ctx,task.id,i),file.before)
    const current=sha(await readBytes(path,sourceLimit))
    if(current===file.before)continue
    ensure(current===file.after,'Refusing to overwrite another edit. Review '+backup(ctx,task.id,i))
    await replace(path,file.after,bytes,task.id+'-undo')
  }
  await append(ctx,state,{kind:'reverted',id:task.id})
}
export async function edit(raw,batchId,op,write=false){
  ensure(op==='apply'||op==='undo','Invalid operation')
  identity(batchId,'batch')
  const execute=async()=>{
    const ctx=op==='apply'?await selected(raw):await undoContext(raw)
    const batch=ctx.batches.find(b=>b.id===batchId)
    ensure(batch,'Unknown batch: '+batchId)
    const state=await history(ctx)
    ensure(!state.pending,'Unfinished change. Recover before continuing.')
    const prior=state.active.get(batchId)
    if(op==='apply')await unchanged(ctx,expected(ctx,state))
    if((op==='apply')===!!prior)return {batch:batchId,op,changed:false,already:true}
    const blocked=nextBlock(ctx,state,batch,op)
    if(write){
      ensure(!blocked,blocked)
      if(ctx.run.automatic&&op==='apply'){
        ensure(typeof ctx.beforeWrite==='function','Use the live automatic redesign session')
        await ctx.beforeWrite()
      }
      await authorized(ctx,batch.files)
      if(op==='apply'&&state.active.size)await verifyReceipt(ctx,state)
    }
    const id=randomUUID()
    const changes=[],values=[]
    for(const [i,name] of batch.files.entries()){
      const path=join(ctx.root,local(name))
      const before=prior?prior.changes[i].after:ctx.run.hashes[name]
      const after=prior?prior.changes[i].before:ctx.option.changes[name]
      const copy=prior?backup(ctx,prior.id,i):join(ctx.site,name)
      const old=await checked(path,before),next=await checked(copy,after)
      changes.push({path:name,before,after})
      values.push({path,old,next})
    }
    if(!write)return {op,batch:batchId,changed:false,preview:true,changes,blocked}
    const task={kind:'begin',id,op,batch:batchId,changes}
    validateIntent(ctx,task)
    // Detach the current receipt without deleting its files. A damaged spec
    // must not prevent an owner from undoing an otherwise intact batch.
    let warning
    try{
      const spec=await openProject(join(ctx.dir,'spec'))
      ensure(digest(spec.data)===ctx.selection.spec,'Changed specification')
      if(spec.meta.proof)await saveProject(spec,spec.data,{proof:null})
    }catch(error){
      if(op!=='undo')throw error
      warning='Recheck the changed spec before relying on past evidence.'
    }
    await writeNew(ctx.dir,Object.fromEntries(values.map(({old},i)=>['runs/'+id+'/before/'+i+'.bin',old])))
    for(const [i,file] of changes.entries())await checked(backup(ctx,id,i),file.before)
    await append(ctx,state,task)
    try{
      for(const [i,v] of values.entries()){
        if(op==='apply'&&ctx.run.automatic)await ctx.beforeWrite(changes.slice(0,i))
        await replace(v.path,changes[i].before,v.next,id)
      }
      for(const [i,v] of values.entries())await checked(v.path,changes[i].after)
    }catch(error){
      await revert(ctx,state,task)
      throw error
    }
    await append(ctx,state,{kind:'done',id})
    return {op,batch:batchId,changed:true,files:batch.files,recovery:'runs/'+id+'/before',verify:true,warning}
  }
  return write?locked(raw,execute):execute()
}

export async function verify(raw){
  return locked(raw,async()=>{
    const ctx=await selected(raw),state=await history(ctx)
    ensure(!state.pending,'Unfinished change. Recover before verification.')
    const hashes=expected(ctx,state)
    await unchanged(ctx,hashes)
    if(!ctx.driverRoot)ensure(ctx.root===await directory(process.cwd()),'Verify from the target project')
    const result=await verifySpec(ctx.specDir,ctx.checks,ctx.baselineDir,{root:ctx.root,driverRoot:ctx.driverRoot})
    const path=relative(ctx.dir,result.report).split(sep).join('/')
    const ref={path:path.slice(0,-'/report.json'.length),hash:sha(await readBytes(result.report,recordLimit))}
    const reviewResult=await review(ctx,ref)
    await unchanged(ctx,hashes)
    if(reviewResult.status!=='unverified')for(const file of ctx.plan.files||[])
      ensure(hashes[file]===reviewResult.files['/'+file],'Input changed during verification: '+file)
    const entry=await append(ctx,state,{kind:'verify',id:randomUUID(),active:[...state.active.keys()],
      sourceFiles:digest(hashes),ref,status:reviewResult.status,selection:ctx.selection.hash})
    return {id:entry.id,status:entry.status,active:entry.active,checks:reviewResult.rows.length,reviewKeys:manualKeys(ctx,state),
      report:result.report,spec:join(ctx.specDir,'index.html')}
  })
}

export async function verifyReceipt(ctx,state){
  const v=state.validation
  ensure(v&&v.sourceFiles===digest(expected(ctx,state)),'Stale verification input')
  const result=await review(ctx,v.ref)
  ensure(result.status===v.status,'Inconsistent verification')
  return result
}
export async function annotate(raw,input){
  return locked(raw,async()=>{
    const ctx=await selected(raw),state=await history(ctx)
    ensure(!state.pending,'Recover before review')
    const rows=reviewRows(ctx,state,input)
    await unchanged(ctx,expected(ctx,state))
    await verifyReceipt(ctx,state)
    const saved=await append(ctx,state,{kind:'review',id:randomUUID(),verification:input.verification,rows})
    return {id:saved.id,checked:rows.length,verification:input.verification}
  })
}
export async function status(raw){
  const basics=await undoContext(raw)
  const state=await history(basics)
  if(state.pending)return {status:'unverified',recover:state.pending.id,batch:state.pending.batch}
  const ctx=await selected(raw)
  await unchanged(ctx,expected(ctx,state))
  if(state.validation)await verifyReceipt(ctx,state)
  return {selection:ctx.selection.hash,scope:ctx.coverage.scope,active:[...state.active.keys()],
    verification:state.validation?.id||null,verified:state.validation?.status||'pending',
    review:manualKeys(ctx,state).map(key=>({key,status:state.reviews.get(key)?.status||'pending'})),
    unassigned:ctx.coverage.routes.filter(r=>!r.batches.length),unknown:ctx.coverage.unknown,
    batches:ctx.batches.map(b=>{
      const op=state.active.has(b.id)?'undo':'apply'
      return {id:b.id,op,blocked:nextBlock(ctx,state,b,op)}
    })}
}

// Recover only the exact temporary siblings of a recorded in-flight operation.
// A missing source is restored only if its displaced copy is still intact.
async function reconcile(path,id,before,after,apply){
  const temp=path+'.dw-'+id+'.tmp',old=path+'.dw-'+id+'.old'
  await directory(dirname(path))
  const inspect=async name=>{
    const info=await stat(name)
    if(!info)return null
    ensure(info.isFile()&&!info.isSymbolicLink()&&info.nlink<=2&&info.size<=sourceLimit,'Unrecognized recovery file')
    return {hash:sha(await readFile(name)),links:info.nlink,inode:info.ino}
  }
  const [staged,moved,current]=await Promise.all([temp,old,path].map(inspect))
  if(!moved&&!staged)return false
  if(staged)ensure(staged.hash===after,'Changed temporary file. Preserve for manual review.')
  if(moved&&staged&&moved.inode===staged.inode&&moved.links===2&&staged.links===2){
    ensure(current?.hash===before,'Concurrent change during link check')
    if(!apply)return true
    await unlink(old)
    await unlink(temp)
    return true
  }
  if(moved)ensure(moved.hash===before,'Changed displaced source')
  if(!current){
    ensure(moved&&moved.links===1,'Missing displaced source')
    if(apply)await link(old,path)
  }else{
    ensure(current.hash===before||current.hash===after,'Preserve concurrent edits during recovery')
    if(current.links>1)ensure(current.inode===staged?.inode||current.inode===moved?.inode,'Unrelated hard link')
  }
  if(apply&&staged)await unlink(temp)
  if(apply&&moved)await unlink(old)
  return true
}
export async function recover(raw,write=false){
  const ctx=await undoContext(raw)
  const lock=join(ctx.dir,'mutation.lock')
  if(await stat(lock)){
    const bytes=await readBytes(lock)
    const owner=JSON.parse(bytes)
    ensure(Number.isSafeInteger(owner.pid)&&owner.pid>0&&typeof owner.token==='string','Invalid writer lock')
    try{
      process.kill(owner.pid,0)
      throw Error('The writer is still active')
    }catch(e){if(e.code!=='ESRCH')throw e}
    if(!write)return {abandonedLock:true,preview:true,pid:owner.pid}
    ensure((await readBytes(lock)).equals(bytes),'Writer changed during recovery')
    await rename(lock,join(ctx.dir,'abandoned-'+randomUUID()+'.json'))
  }
  const execute=async()=>{
    const state=await history(ctx)
    const task=state.pending
    if(!task)return {pending:false}
    if(!write)return {preview:true,batch:task.batch,op:task.op,files:task.changes.map(c=>c.path)}
    await authorized(ctx,task.changes.map(c=>c.path))
    for(const apply of [false,true])for(const [i,f] of task.changes.entries()){
      await checked(backup(ctx,task.id,i),f.before)
      const path=join(ctx.root,local(f.path))
      if(await reconcile(path,task.id,f.before,f.after,apply))continue
      if(await reconcile(path,task.id+'-undo',f.after,f.before,apply))continue
      const hash=sha(await readBytes(path,sourceLimit))
      ensure(hash===f.before||hash===f.after,'Refusing to overwrite another edit. Review '+backup(ctx,task.id,i))
    }
    await revert(ctx,state,task)
    return {recovered:true,batch:task.batch,op:task.op,verify:true}
  }
  return write?locked(ctx,execute):execute()
}
