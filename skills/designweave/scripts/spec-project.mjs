// Own only known generated files. data/spec.json is the sole author-editable source.
import {writeFile,rename,unlink} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {randomUUID} from 'node:crypto'
import {directory,fresh,readBytes,readJSON,writeNew} from './spec-io.mjs'
import {ensure,digest,sha,parse,json,validateSpec,gaps} from './spec-model.mjs'
import {renderSpec} from './spec-render.mjs'
import {resolveContext} from './spec-context.mjs'
import {runEvidence,reviewEvidence} from './spec-evidence.mjs'
import {compare,renderHistory,snapshot,storeSnapshot} from './spec-history.mjs'
export {compare} from './spec-history.mjs'
import {pages} from './spec-view.mjs'

const source='data/spec.json'
const receipt='data/build.json'
const outputs=[...Object.keys(pages).map(k=>k+'.html'),'assets/spec.css','assets/spec.js','data/requirements.json','data/acceptance.json']
const readOutput=path=>readBytes(path,24*1024*1024)
const hashes=files=>Object.fromEntries(outputs.map(k=>[k,sha(files[k])]))
const revision=s=>s.version.split('.').reduce((n,v)=>n*100000000n+BigInt(v),0n)

async function produce(s,root,proof,plan,revisions=[],pending){
  validateSpec(s)
  const review=await reviewEvidence(root,s,proof,plan)
  const history=await renderHistory(root,s,revisions,pending)
  const files=renderSpec(s,{...await resolveContext(s),...review,history})
  for(const name of outputs)ensure(Buffer.byteLength(files[name])<=24*1024*1024,'Output too large: '+name)
  const build={schemaVersion:1,source:s,hash:digest(s),files:hashes(files)}
  if(proof!==undefined)build.proof=proof
  if(revisions.length)build.revisions=revisions
  files[receipt]=json(build)
  ensure(Buffer.byteLength(files[receipt])<=2*1024*1024,'Build record exceeds 2 MiB. Archive the project and start a new folder.')
  return {files,record:review.record}
}
export async function openProject(folder){
  const root=await directory(folder)
  const previous={}
  previous[receipt]=await readBytes(join(root,receipt),2*1024*1024)
  const meta=parse(previous[receipt])
  ensure(meta?.schemaVersion===1&&meta.hash===digest(validateSpec(meta.source)),'Invalid stored source')
  ensure(meta.revisions===undefined||Array.isArray(meta.revisions),'Invalid revision index')
  previous[source]=await readBytes(join(root,source))
  const data=validateSpec(parse(previous[source]))
  ensure(data.id===meta.source.id,'Project ID changed. Create a new project for a different ID.')
  for(const path of outputs){
    const bytes=await readOutput(join(root,path))
    ensure(sha(bytes)===meta.files?.[path],'Edited generated file: '+path+' (preserve it before rebuilding)')
    previous[path]=bytes
  }
  return {root,previous,data,meta}
}
function summary(root,s){
  return {index:join(root,'index.html'),id:s.id,version:s.version,layout:s.layout,example:!!s.example,
    requirements:s.requirements.length,acceptance:s.acceptance.length,uncovered:gaps(s)}
}
export async function createProject(folder,doc){
  const {files}=await produce(doc)
  const root=await fresh(folder)
  await writeNew(root,files)
  return summary(root,doc)
}
export async function checkProject(folder,plan){
  const {data,root,meta}=await openProject(folder)
  ensure(digest(data)===meta.hash,'Source changed. Run build before checking.')
  const {files,record}=await produce(data,root,meta.proof,plan,meta.revisions)
  ensure(digest(hashes(files))===digest(meta.files),'Output is stale. Run build to refresh.')
  return {...summary(root,data),consistent:true,record}
}
export async function fromFile(path){return validateSpec(await readJSON(path))}
async function unchanged(root,name,expected){
  ensure((await readOutput(join(root,name))).equals(expected),'Concurrent edit: '+name)
}
// Validate the whole set before a write. Use exclusive siblings and swap the receipt last.
// On an ordinary write/rename failure only roll back bytes we still own.
async function commit({root,previous},files,archive){
  const changes=Object.keys(files).filter(name=>!previous[name].equals(Buffer.from(files[name])))
  const pending=new Map(),done=[]
  try{
    for(const name of changes){
      const path=join(root,name+'.'+randomUUID()+'.tmp')
      await directory(dirname(path))
      await writeFile(path,files[name],{flag:'wx'})
      pending.set(name,path)
    }
    for(const [name,before] of Object.entries(previous))await unchanged(root,name,before)
    if(archive)await storeSnapshot(root,archive)
    for(const [name,path] of pending){
      await unchanged(root,name,previous[name])
      await rename(path,join(root,name))
      pending.delete(name)
      done.push(name)
    }
  }catch(error){
    for(const name of done.reverse()){
      await unchanged(root,name,Buffer.from(files[name]))
      const path=join(root,name+'.'+randomUUID()+'.tmp')
      await writeFile(path,previous[name],{flag:'wx'})
      await rename(path,join(root,name))
    }
    throw error
  }finally{for(const path of pending.values())await unlink(path)}
}
export async function saveProject(open,doc,{replaceSource=false,proof=open.meta.proof}={}){
  const {root,meta}=open
  const delta=compare(meta.source,doc)
  ensure(revision(doc)>=revision(meta.source),'Version cannot go backwards')
  if(meta.source.phase==='approved'&&delta.changed.length)
    ensure(revision(doc)>revision(meta.source),'Change the version of an approved spec')
  const revisions=[...(meta.revisions||[])]
  const pending=delta.changed.length?snapshot(meta.source):undefined
  if(pending)revisions.push(pending.id)
  const {files,record}=await produce(doc,root,proof===null?undefined:proof,undefined,revisions,pending)
  if(!replaceSource)delete files[source] // retain the author's formatting
  await commit(open,files,pending)
  return {...summary(root,doc),delta,record}
}
export async function build(folder,detach=false){
  const open=await openProject(folder)
  return saveProject(open,open.data,detach?{proof:null}:{})
}
export async function verify(folder,plan,baseline,target){
  const open=await openProject(folder)
  ensure(digest(open.data)===open.meta.hash,'Build the changed source before verification')
  await resolveContext(open.data)
  const {proof,status,report}=await runEvidence(open.root,open.data,plan,baseline,target)
  return {...await saveProject(open,open.data,{proof}),status,report}
}
export async function update(folder,path,apply){
  const open=await openProject(folder)
  const doc=await fromFile(path)
  ensure(digest(open.data)===open.meta.hash,'Unbuilt author edits. Build or reconcile before importing.')
  const delta=compare(open.data,doc)
  if(!apply)return {applied:false,delta}
  return {...await saveProject(open,doc,{replaceSource:true}),applied:true}
}
