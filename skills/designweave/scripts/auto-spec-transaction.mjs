// Stage on the target volume. No rename ever replaces a user's file: every installation
// uses an exclusive hard link, then releases the staging name. Unknown entries survive.
import {join,dirname} from 'node:path'
import {mkdir,rmdir,writeFile,unlink,link,rename,chmod,lstat} from 'node:fs/promises'
import {directory,readJSON,stat,writeNew,readBytes} from './spec-io.mjs'
import {digest,ensure,json,sha} from './spec-model.mjs'
import {local,projectPath,within} from './auto-spec-scope.mjs'
import {prior,ownedFile,closedTree,inspectFile,identity,docPath,guardPath} from './auto-spec-target.mjs'

const same=(a,b)=>digest(a)===digest(b)
const newPath=(lock,i)=>join(lock,'ready-'+i)
const oldPath=(lock,i)=>join(lock,'previous-'+i)
const empty=async path=>{
  try{await rmdir(path)}catch(e){if(!['ENOENT','ENOTEMPTY','EEXIST'].includes(e.code))throw e}
}
async function matches(path,info){
  return same(await inspectFile(path),info)
}
async function moveNew(src,dest){
  await directory(dirname(dest))
  await link(src,dest)
  await unlink(src)
}
async function release(lock,plan){
  await directory(lock)
  for(const [i,row] of plan.rows.entries()){
    for(const [path,expected] of [[newPath(lock,i),row.next],[oldPath(lock,i),row.old]]){
      if(!await stat(path))continue
      ensure(expected&&await matches(path,expected),'Staging bytes changed. Preserve the lock for inspection.')
      await unlink(path)
    }
  }
  const claim=join(lock,'owner.json')
  if(await stat(claim)){
    ensure((await readJSON(claim)).run===plan.run,'Lock ownership changed')
    await unlink(claim)
  }
  await rmdir(lock)
}
async function directories(root,plan){
  const target=docPath(root)
  for(const [name,id] of Object.entries(plan.dirs)){
    ensure(['','assets','data','data/history'].includes(name),'Unexpected directory')
    const path=await directory(join(target,name))
    ensure(await identity(path)===id,'Document directory replaced during publication')
  }
}
function order(name){
  return name==='index.html'?3:name==='data/build.json'?2:name==='data/spec.json'?1:0
}
async function rollback(root,plan,work){
  const target=docPath(root),lock=await directory(guardPath(root)),conflicts=[]
  await directories(root,plan)
  for(const [i,row] of [...plan.rows.entries()].reverse()){
    if(!await stat(join(work,'started-'+i+'.json')))continue
    const file=join(target,row.name),old=oldPath(lock,i),next=newPath(lock,i)
    try{
      const backup=await stat(old)
      if(await stat(file)){
        // A crash can leave a pair of names for the same staging object.
        for(const [tmp,info] of [[next,row.next],[old,row.old]])if(info&&await stat(tmp)&&
          await identity(tmp)===info.id&&await identity(file)===info.id&&(await lstat(tmp)).nlink===2)await unlink(tmp)
        if(row.old&&await matches(file,row.old))continue
        ensure(await matches(file,row.next),'Concurrent edit')
        await unlink(file)
      }
      if(row.old){
        ensure(backup&&await matches(old,row.old),'Missing original')
        await moveNew(old,file)
        ensure(await matches(file,row.old),'Rollback mismatch')
      }
    }catch{conflicts.push(row.name)}
  }
  if(conflicts.length)return {status:'recovery-conflict',conflicts}
  for(const dir of [...plan.created].reverse())await empty(join(target,dir))
  if(plan.before!=='absent'){
    const state=await prior(root)
    if(state.fingerprint!==plan.before)return {status:'recovery-conflict',conflicts:['destination']}
  }
  await release(lock,plan)
  if(plan.createdDocs)await empty(dirname(target))
  return {status:'restored',conflicts:[]}
}
function validatePlan(plan,token,projectId){
  ensure(token.run===plan.run&&token.plan===digest(plan)&&plan.projectId===projectId,'Journal does not match this document lock')
  ensure(Array.isArray(plan.rows)&&new Set(plan.rows.map(r=>r.name)).size===plan.rows.length&&
    plan.rows.every(r=>ownedFile(r.name))&&plan.created.every(d=>['','assets','data','data/history'].includes(d)),'Unexpected journal entry')
}
export async function recover(project,path){
  const root=await projectPath(project)
  const work=await directory(local(path))
  ensure(!within(root,work)&&!within(work,root),'Use the original private work directory')
  const lock=await directory(guardPath(root))
  const token=await readJSON(join(lock,'owner.json'))
  const plan=await readJSON(join(work,'transaction.json'))
  validatePlan(plan,token,sha(process.platform==='win32'?root.toLowerCase():root))
  let running=true
  try{process.kill(token.pid,0)}catch(e){if(e.code==='ESRCH')running=false}
  ensure(!running,'The writing process may still be active')
  if(await stat(join(work,'committed.json'))){
    const receipt=await readJSON(join(work,'committed.json'))
    ensure(receipt.run===plan.run&&receipt.fingerprint===(await prior(root)).fingerprint,'Committed files have changed')
    await release(lock,plan)
    return {status:'already-committed'}
  }
  return rollback(root,plan,work)
}

export async function transact(job,folder,inspect,checkpoint=async()=>{}){
  const {root,work,scope,session,before}=job
  const target=docPath(root),lock=guardPath(root),docs=dirname(target)
  ensure(before.status==='absent'||before.status==='readable'&&scope.action.update,'Existing files require explicit update permission')
  const incoming=await closedTree(folder)
  ensure(before.status==='absent'||before.data.id===incoming.data.id,'Unrelated document')
  const names=Object.keys(incoming.files).sort((a,b)=>order(a)-order(b)||a.localeCompare(b))
  for(const file of Object.keys(before.files||{}))ensure(names.includes(file),'Removing files is forbidden')
  const createdDocs=!await stat(docs)
  const plan={run:session.run,projectId:scope.projectId,before:before.fingerprint,createdDocs,
    dirs:{...before.dirs},created:[],rows:[]}
  await directory(docs,true)
  await mkdir(lock)
  let journal=false,committed=false
  try{
    ensure((await prior(root)).fingerprint===plan.before,'Destination changed while awaiting the lock')
    for(const name of names){
      const old=before.files?.[name]||null
      const bytes=await readBytes(join(folder,name),24*1024*1024)
      ensure(sha(bytes)===incoming.files[name].hash,'Candidate changed')
      if(old?.hash===incoming.files[name].hash)continue
      const mode=old?.mode??0o644
      const at=newPath(lock,plan.rows.length)
      await writeFile(at,bytes,{flag:'wx',mode})
      if(old)await chmod(at,mode)
      const next=await inspectFile(at)
      ensure(next.hash===incoming.files[name].hash&&(!old||old.mode===next.mode),'Staging verification failed')
      plan.rows.push({name,old,next})
    }
    for(const dir of Object.keys(incoming.dirs).sort()){
      if(Object.hasOwn(plan.dirs,dir))continue
      const path=join(target,dir)
      await directory(dirname(path))
      await mkdir(path)
      plan.created.push(dir)
      plan.dirs[dir]=await identity(path)
    }
    await writeNew(work,{'transaction.json':json(plan)})
    await writeNew(lock,{'owner.json':json({run:plan.run,pid:process.pid,plan:digest(plan)})})
    journal=true
    for(const [i,row] of plan.rows.entries()){
      const file=join(target,row.name)
      await directories(root,plan)
      await checkpoint('before',i,row.name)
      ensure(await matches(file,row.old),'Concurrent destination change')
      await writeNew(work,{['started-'+i+'.json']:json({run:plan.run,file:row.name})})
      if(row.old){
        const backup=oldPath(lock,i)
        ensure(!await stat(backup),'Backup collision')
        await rename(file,backup)
        ensure(await matches(backup,row.old),'Original changed while staging')
      }
      await moveNew(newPath(lock,i),file)
      ensure(await matches(file,row.next),'Installed file mismatch')
      await writeNew(work,{['written-'+i+'.json']:json({run:plan.run,hash:row.next.hash})})
      await checkpoint('written',i,row.name)
    }
    const delivered=await closedTree(target)
    ensure(same(Object.keys(delivered.files).sort(),names.slice().sort())&&names.every(n=>delivered.files[n].hash===incoming.files[n].hash),'Delivered tree mismatch')
    const report=await inspect(target)
    ensure(report.status==='complete'&&report.source===digest(incoming.data),'Final document verification failed')
    ensure((await prior(root)).fingerprint===delivered.fingerprint,'Concurrent edit during final verification')
    await writeNew(work,{'committed.json':json({run:plan.run,fingerprint:delivered.fingerprint})})
    committed=true
    await release(lock,plan)
    return {status:before.status==='absent'?'created':'updated',applied:true,report,files:plan.rows.map(r=>r.name)}
  }catch(e){
    if(committed)throw Error('Committed document retained. Verify the journal and release the lock with recover.')
    if(journal){
      const restored=await rollback(root,plan,work)
      if(restored.status!=='restored')return {...restored,applied:false}
      return {...restored,reason:'Write or final verification failed. Original files restored.',applied:false}
    }
    for(const dir of [...plan.created].reverse())await empty(join(target,dir))
    await release(lock,plan)
    if(createdDocs)await empty(docs)
    throw e
  }
}
