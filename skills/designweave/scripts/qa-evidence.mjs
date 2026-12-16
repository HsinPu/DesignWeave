import {join} from 'node:path'
import {readdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {digest,sha,json,ensure} from './spec-model.mjs'
import {readJSON,writeNew,readBytes,directory} from './spec-io.mjs'
import {local} from './redesign-core.mjs'
import {matrix,snapshot} from './qa-plan.mjs'

const limit=80*1024*1024
export async function engine(){
  const dir=fileURLToPath(new URL('.',import.meta.url))
  const hashes={}
  for(const f of (await readdir(dir)).sort())if(/^(?:qa(?:-[\w-]+)?|check|color-core|spec-io|spec-model|redesign-(?:core|contract|inventory|edit))\.mjs$/.test(f))
    hashes[f]=sha(await readBytes(join(dir,f)))
  return digest(hashes)
}
export async function sealRun(out,plan,inputs,records,extra={}){
  const data={'plan.json':json(plan),'inputs.json':json(inputs),'observations.json':json(records)}
  await writeNew(out,data)
  const files=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,sha(v)]))
  for(const record of records)for(const image of record.images)files[image.file]=image.sha
  for(const [file,hash] of Object.entries(extra))files[file]=hash
  const receipt={schemaVersion:1,files,id:digest(files)}
  await writeNew(out,{'receipt.json':json(receipt)})
  return receipt
}
export async function loadRun(out,{root,currentPlan,expected,checkEngine=true}={}){
  out=await directory(out)
  const receipt=await readJSON(join(out,'receipt.json'))
  ensure(receipt.schemaVersion===1&&receipt.id===digest(receipt.files)&&(!expected||expected===receipt.id),'Invalid evidence receipt')
  const errors=[]
  for(const [file,hash] of Object.entries(receipt.files)){
    const path=join(out,local(file))
    try{
      if(sha(await readBytes(path,limit))!==hash)errors.push({file,status:'stale'})
    }catch{errors.push({file,status:'unverified'})}
  }
  for(const file of ['plan.json','inputs.json','observations.json'])ensure(receipt.files[file]&&
    !errors.some(e=>e.file===file),'Missing or changed '+file+' — rerun required')
  const plan=await readJSON(join(out,'plan.json')),m=matrix(plan)
  const inputs=await readJSON(join(out,'inputs.json'),limit),records=await readJSON(join(out,'observations.json'),limit)
  ensure(inputs.plan===m.id&&inputs.schemaVersion===1,'Plan identity mismatch')
  if(currentPlan&&digest(currentPlan)!==inputs.plan)errors.push({file:'plan',status:'stale'})
  if(checkEngine&&inputs.engine!==await engine())errors.push({file:'engine',status:'stale'})
  if(root){
    try{if((await snapshot(plan,root)).id!==inputs.source)errors.push({file:'source',status:'stale'})}
    catch{errors.push({file:'source',status:'unverified'})}
  }
  for(const record of records)for(const image of record.images)
    if(!receipt.files[image.file]||receipt.files[image.file]!==image.sha)errors.push({file:image.file,status:'stale'})
  return {out,receipt,plan,inputs,records,errors}
}
