import {randomUUID} from 'node:crypto'
import {dirname,join} from 'node:path'
import {unlink} from 'node:fs/promises'
import {digest,ensure,json,sha} from './spec-model.mjs'
import {fresh,stat,readBytes,readJSON,directory} from './spec-io.mjs'
import {source,fold} from './redesign-core.mjs'
import {save,record} from './redesign-contract.mjs'
import {append,history} from './redesign-edit.mjs'
import {address,checkFile,durable,fileState,tidyMoves,restoreEntry} from './sr-files.mjs'

const uuid=s=>typeof s==='string'&&/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/.test(s)
const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const batch='frontend'
const backup=(ctx,i)=>join(ctx.dir,'runs',ctx.run.op,'before',i+'.bin')
function context(work,run){
  ensure(run?.structural===1&&uuid(run.op)&&uuid(run.id)&&hash(run.decision)&&hash(run.source)&&hash(run.checks)&&
    Array.isArray(run.changes)&&run.changes.length>0&&run.changes.length<=450,'Invalid structural session')
  const files=[]
  for(const c of run.changes){
    source(c.path)
    ensure(hash(c.after)&&c.before===run.hashes[c.path]&&(c.before===null?
      c.prior===null&&/(?:^|\/)(?:dw-sr-[a-f0-9]{12}\.(?:js|css)|DwSrWorkspace[a-f0-9]{12}\.[jt]sx)$/.test(c.path):
      hash(c.before)&&c.prior.hash===c.before&&hash(c.prior.token)&&Number.isInteger(c.prior.mode)&&/\.(?:html?|[jt]sx)$/.test(c.path)),
      'Invalid structural file record')
    files.push(c.path)
  }
  ensure(new Set(files.map(fold)).size===files.length,'Ambiguous structural changes')
  return {dir:join(work,'transaction'),root:run.root,work,run,
    brief:{id:'sr-'+run.source.slice(0,12),files},batches:[{id:batch,files}]}
}
export async function initializeJournal(ctx){
  const {root,work,tree,plan,decision,access,pick}=ctx
  const changes=[]
  for(const item of plan.changes){
    const {file,before}=item
    const prior=await fileState(await address(root,file))
    ensure((prior?.hash??null)===before,'Changed edit base at '+file)
    const after=pick.candidate.hashes[file]
    ensure(hash(after)&&after!==before,'Absent planned change')
    changes.push({path:file,prior,before,after})
  }
  const run={structural:1,id:access.id,op:randomUUID(),mode:'rehearsal',root,source:tree.id,runtime:ctx.runtime,
    site:ctx.site||'',claim:access.claim,checks:ctx.seal,plan:plan.id,decision:decision.id,original:ctx.before.id,
    hashes:Object.fromEntries(changes.map(c=>[c.path,c.before])),changes}
  const journal=context(work,run)
  await fresh(journal.dir)
  for(const [i,c] of changes.entries()){
    const path=await checkFile(root,c.path,c.prior)
    if(c.prior){
      const data=await readBytes(path,2097152)
      ensure(sha(data)===c.before,'Changed original while backing up')
      await durable(backup(journal,i),data)
    }
  }
  journal.selection=await save(journal,'selection.json',{decision:decision.id,claim:access.claim,approval:pick.candidate.identity})
  await durable(join(work,'journal.json'),Buffer.from(json({run,selection:journal.selection.hash})))
  return journal
}
const entries=async(j,state)=>{
  const applied=state.events.filter(e=>e.kind==='begin'&&e.op==='apply')
  ensure(applied.length<=1&&(!applied.length||applied[0].id===j.run.op&&
    digest(applied[0].changes)===digest(j.run.changes)),'Reused or modified structural job')
  const installs=new Map(),seen=new Map()
  for(const item of state.events){
    if(item.kind==='begin'&&item.op==='undo')ensure(uuid(item.id),'Invalid undo token')
    if(item.kind!=='source')continue
    const {path,step}=item
    const c=j.run.changes.find(c=>c.path===path)
    ensure(c,'Unexpected structural source event')
    const status=seen.get(path)
    if(step==='intent')ensure(!status&&item.id===j.run.op,'Unexpected source intent')
    if(step==='staged'){
      ensure(status==='intent'&&item.id===j.run.op&&item.identity?.hash===c.after&&hash(item.identity.token),'Unbound staged file')
      installs.set(path,item.identity)
    }
    if(step==='completed')ensure(status==='staged'&&item.id===j.run.op&&digest(item.identity)===digest(installs.get(path)),
      'Unbound completion')
    if(step==='restored')ensure(status==='restoring','Unmatched restoration')
    seen.set(path,step)
  }
  return installs
}
export async function openJournal(root,work){
  const {run,selection}=await readJSON(join(work,'journal.json'),8*1024*1024)
  ensure(typeof run.site==='string'&&/^(?:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)?$/.test(run.site)&&
    root===run.root&&root===join(dirname(work),'trial',run.site)&&work===join(dirname(work),'session')&&
    run.mode==='rehearsal','Select this disposable site and its matching private session')
  const j=context(work,run)
  j.selection=await record(j,'selection.json')
  ensure(j.selection.hash===selection&&j.selection.decision===run.decision&&j.selection.claim===run.claim,'Unbound recovery selection')
  return j
}
export async function remaining(j){
  const files=[]
  for(const c of j.run.changes){
    try{
      const path=await address(j.root,c.path)
      const info=await fileState(path)
      if((info?.hash??null)!==c.before||info&&info.mode!==c.prior.mode)files.push(c.path)
    }catch{files.push(c.path)}
  }
  return files
}
export async function journalState(j){
  const state=await history(j)
  const installs=await entries(j,state)
  return {state,installs}
}
export async function startBatch(j,state){
  ensure(!state.pending&&!state.events.length,'A prior operation may not be resumed')
  return append(j,state,{kind:'begin',id:j.run.op,op:'apply',batch,changes:j.run.changes})
}
export async function logFile(j,state,id,path,step,identity){
  return append(j,state,{kind:'source',id,path,step,...identity?{identity}:{}})
}
export async function finishBatch(j,state){
  return append(j,state,{kind:'done',id:j.run.op})
}
export async function certify(j,run){
  const {state}=await journalState(j)
  ensure(!state.pending&&state.active.size===1,'No complete batch')
  await append(j,state,{kind:'verify',id:randomUUID(),active:[batch],status:'passed',selection:j.selection.hash,ref:run.id})
}
export async function unlockAfterExit(j){
  const lock=join(j.dir,'mutation.lock')
  if(!await stat(lock))return
  const owner=await readJSON(lock)
  ensure(uuid(owner.token)&&Number.isSafeInteger(owner.pid)&&owner.pid>0,'Unrecognized mutation lock')
  try{process.kill(owner.pid,0);throw Error('An editor is still active')}
  catch(e){if(e.code!=='ESRCH')throw e}
  ensure(digest(await readJSON(lock))===digest(owner),'Lock owner changed')
  await unlink(lock)
}
export async function rollbackFiles(j,permit){
  await permit()
  const {state,installs}=await journalState(j)
  if(!state.pending&&!state.active.size)return {changed:false,remaining:await remaining(j)}
  const task=state.pending||await append(j,state,{kind:'begin',id:randomUUID(),batch,op:'undo',
    changes:j.run.changes.map(c=>({path:c.path,before:c.after,after:c.before}))})
  const errors=[]
  for(const [i,c] of [...j.run.changes.entries()].reverse()){
    try{
      await permit()
      const installed=installs.get(c.path)
      const bytes=c.prior?await readBytes(backup(j,i),2097152):null
      if(bytes)ensure(sha(bytes)===c.before,'Changed backup')
      await logFile(j,state,task.id,c.path,'restoring')
      await permit()
      await tidyMoves(j.root,c,j.run.op,installed,true)
      await restoreEntry(j.root,c,installed,bytes,task.id+'-undo',permit)
      await logFile(j,state,task.id,c.path,'restored')
    }catch(e){errors.push({file:c.path,reason:e.message})}
  }
  const left=await remaining(j)
  if(!errors.length&&!left.length)await append(j,state,{kind:task.op==='apply'?'reverted':'done',id:task.id})
  return {changed:true,remaining:[...new Set([...left,...errors.map(x=>x.file)])],errors}
}
