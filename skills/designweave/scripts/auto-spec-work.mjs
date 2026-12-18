import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {ensure,digest,json} from './spec-model.mjs'
import {readJSON,stat,fresh,writeNew,directory} from './spec-io.mjs'
import {createProject,checkProject,openProject,compare} from './spec-project.mjs'
import {inventory,projectPath,local,within,policy,publicData} from './auto-spec-scope.mjs'
import {compose} from './auto-spec-author.mjs'

const installed=fileURLToPath(new URL('../',import.meta.url))
export async function privatePath(root,input){
  const path=local(input)
  ensure(!within(root,path)&&!within(path,root)&&!within(installed,path)&&!within(path,installed),
    'Use an independent private workspace outside the project and Skill')
  return path
}
export function envelope(session,payload){
  const {run,input,hash,briefHash}=session
  return {policy,run,input,hash,briefHash,...payload}
}
export async function prior(root){
  const dir=join(root,'docs')
  if(!await stat(dir))return {status:'absent'}
  try{
    await directory(dir)
    const path=join(dir,'spec')
    if(!await stat(path))return {status:'absent'}
    const {data,meta}=await openProject(path)
    publicData(data)
    return {status:digest(data)===meta.hash?'readable':'unbuilt',data,meta}
  }catch{return {status:'protected'}}
}
export async function prepare(project,request,file,out,entry){
  const scope=await inventory(project,request,entry)
  if(!['ready','need-requirements'].includes(scope.status))return {status:scope.status,entries:scope.entries,mode:scope.mode}
  const root=await projectPath(project)
  const path=await privatePath(root,out)
  const inputFile=local(file)
  ensure(!within(root,inputFile)&&!within(installed,inputFile),'Keep the private brief outside the project and Skill')
  const brief=await readJSON(inputFile,2*1024*1024)
  const before=await prior(root)
  const same=before.data&&brief.id===before.data.id
  const result=compose(scope,brief,same?before.data:undefined)
  const {doc,bound,selection,trace}=result
  const session={run:randomUUID(),input:scope.input,hash:scope.hash,briefHash:digest(brief)}
  const records={scope:{...scope,prior:before.status},facts:bound,selection,trace}
  if(same)records.difference=compare(before.data,doc)
  const files=Object.fromEntries(Object.entries(records).map(([k,value])=>[k+'.json',json(envelope(session,value))]))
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
    selection:selection.mode,secondary:selection.secondary,requirements:doc.requirements.length,
    checks:doc.acceptance.length,questions:doc.questions,product:'not-run',applied:false}
}
