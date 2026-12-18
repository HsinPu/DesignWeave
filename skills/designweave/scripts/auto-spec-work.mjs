import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {ensure,digest,json,sha} from './spec-model.mjs'
import {readJSON,stat,fresh,writeNew,directory} from './spec-io.mjs'
import {createProject,checkProject,compare} from './spec-project.mjs'
import {inventory,projectPath,local,within,policy} from './auto-spec-scope.mjs'
import {prior} from './auto-spec-target.mjs'
import {compose} from './auto-spec-author.mjs'
import {outline,probes} from './auto-spec-crosscheck.mjs'
import {audit} from './auto-spec-audit.mjs'

const installed=fileURLToPath(new URL('../',import.meta.url))
export async function privatePath(root,input){
  const path=local(input)
  ensure(!within(root,path)&&!within(path,root)&&!within(installed,path)&&!within(path,installed),
    'Use an independent private workspace outside the project and Skill')
  return path
}
export function envelope(session,payload){
  const {run,input,hash,briefHash,requestId}=session
  return {policy,run,input,hash,briefHash,requestId,...payload}
}
async function collect(project,request,file,entry){
  const scope=await inventory(project,request,entry)
  if(!['ready','need-requirements'].includes(scope.status))return {status:scope.status,entries:scope.entries,mode:scope.mode}
  const root=await projectPath(project)
  const inputFile=local(file)
  ensure(!within(root,inputFile)&&!within(installed,inputFile),'Keep the private brief outside the project and Skill')
  const brief=await readJSON(inputFile,2*1024*1024)
  const before=await prior(root)
  const same=before.data&&brief.id===before.data.id
  const result=compose(scope,brief,same?before.data:undefined)
  return {root,scope,before,brief,same,...result}
}
// Authoring feedback only. No acceptance, candidate, repair budget or writes.
export async function preflight(project,request,file,entry){
  const job=await collect(project,request,file,entry)
  if(!job.doc)return job
  const {issues,counts,notApplicable}=audit(job,job.doc)
  return {status:'preflight',layout:job.doc.layout,counts,notApplicable,issues,
    styles:job.trace.styles,markup:job.trace.markup,probes:probes(job),transitions:outline(job),checked:false,applied:false}
}
export async function prepare(project,request,file,out,entry,share){
  const result=await collect(project,request,file,entry)
  if(!result.doc)return result
  const {root,scope,before,brief,same,doc,bound,selection,trace}=result
  const path=await privatePath(root,out)
  const owner=share?await directory(await privatePath(root,share)):undefined
  const ledger=owner?await readJSON(join(owner,'request.json')):{requestId:randomUUID(),request:sha(request)}
  ensure(ledger.request===sha(request),'Only share a budget across the same request')
  const session={run:randomUUID(),input:scope.input,hash:scope.hash,briefHash:digest(brief),requestId:ledger.requestId,owner}
  const records={scope:{...scope,prior:before.status,owner,priorHash:before.fingerprint},facts:bound,selection,trace}
  if(same)records.difference=compare(before.data,doc)
  const files=Object.fromEntries(Object.entries(records).map(([k,value])=>[k+'.json',json(envelope(session,value))]))
  if(!owner)files['request.json']=json(ledger)
  const work=await fresh(path)
  await writeNew(work,files)
  const candidate=join(work,'candidate')
  await createProject(candidate,doc)
  await checkProject(candidate)
  return {status:'candidate',root,scope,before,brief,work,candidate,session,...result}
}
export function draftSummary(job){
  if(!job.candidate)return job
  const {candidate,doc,selection,before,work}=job
  return {status:'candidate',index:join(candidate,'index.html'),work,prior:before.status,layout:doc.layout,
    source:job.trace.source,input:job.scope.input,selection:selection.mode,secondary:selection.secondary,requirements:doc.requirements.length,
    checks:doc.acceptance.length,probes:probes(job),questions:doc.questions,product:'not-run',applied:false}
}

export async function reopen(project,request,file,dir,entry){
  const scope=await inventory(project,request,entry)
  ensure(['ready','need-requirements'].includes(scope.status),'Scope no longer authorized')
  const root=await projectPath(project)
  const work=await directory(await privatePath(root,dir))
  const read=name=>readJSON(join(work,name+'.json'),8*1024*1024)
  const stored=await read('scope')
  ensure(stored.policy===policy&&stored.input===scope.input,'Scope changed. Reinspect the project and request.')
  const source=local(file)
  ensure(!within(root,source)&&!within(installed,source),'Keep the private brief outside the project and Skill')
  const brief=await readJSON(source,2*1024*1024)
  ensure(digest(brief)===stored.briefHash,'The frozen brief changed. Reinspect its evidence.')
  const before=await prior(root)
  ensure(before.status===stored.prior&&before.fingerprint===stored.priorHash,'Destination changed. Preserve the candidate.')
  const result=compose(scope,brief,brief.id&&brief.id===before.data?.id?before.data:undefined)
  const {run,input,hash,briefHash,owner,requestId}=stored
  const session={run,input,hash,briefHash,owner,requestId}
  for(const [name,obj] of Object.entries({facts:result.bound,selection:result.selection,trace:result.trace})){
    ensure(digest(await read(name))===digest(envelope(session,obj)),'Frozen '+name+' changed')
  }
  const candidate=await directory(join(work,'candidate'))
  const checkFile=join(work,'readback.json')
  const review=await stat(checkFile)?await readJSON(checkFile):undefined
  return {status:'candidate',root,scope,before,brief,work,candidate,session,review,...result}
}
