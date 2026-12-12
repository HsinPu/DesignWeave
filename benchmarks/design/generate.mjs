// Serial, loopback-only benchmark. Raw model outputs live in a private local evidence folder.
import {readFile,writeFile,mkdir,lstat,readdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {complete,model,temperature} from '../model.mjs'
import {order,timeout,limit,context,digest} from './prompt.mjs'
import assert from 'node:assert/strict'

const [project,name,resume]=process.argv.slice(2)
assert.ok(project&&model&&/^trial-[a-z0-9-]+$/.test(name)&&[undefined,'--resume'].includes(resume),
  'Set DW_ENDPOINT, DW_MODEL and provide a temporary project with installed pack, then trial-NAME [--resume]')
const dest=resolve('.artifacts',name)
await mkdir(resolve('.artifacts'),{recursive:true})
if(!resume)await mkdir(dest)
assert.ok((await lstat(dest)).isDirectory())
const trials=order()
const source={}
for(const key of ['briefs.json','prompt.mjs','criteria.mjs','generate.mjs','../model.mjs',
  '../../skills/designweave/SKILL.md','../../skills/designweave/references/create.md',
  '../../skills/designweave/references/change.md','../../skills/designweave/assets/cases-lock.json',
  '../../skills/designweave/assets/catalog.json','../../skills/designweave/scripts/cases.mjs',
  '../../skills/designweave/scripts/case-pack.mjs','../../skills/designweave/scripts/search.mjs']){
  source[key]=digest(await readFile(new URL(key,import.meta.url)))
}
const run={schemaVersion:1,model,temperature,limit,timeout,source,
  trials:trials.map(({task,mode,repeat,seed})=>({id:task.id,mode,repeat,seed}))}
const write=(path,record)=>writeFile(path,JSON.stringify(record,null,2)+'\n',{flag:'wx'})
const manifest=join(dest,'run.json')
if(resume)assert.deepEqual(JSON.parse(await readFile(manifest,'utf8')),run)
else await write(manifest,run)
const existing=await readdir(dest)
const contexts=new Map()
for(const {task,mode} of trials){
  if(mode==='C'){
    const b=await context(task,'B',project), c=await context(task,'C',project)
    assert.deepEqual(b.read.sources,c.read.sources.map(({excerpt,line,...rest})=>rest))
    contexts.set(task.id,c.read)
  }
}
assert.equal(contexts.size,12)
for(const [i,trial] of trials.entries()){
  const {task,mode,repeat,seed}=trial
  const id=task.id+'-'+repeat+'-'+mode
  const filename=id+'.json'
  const path=join(dest,filename)
  if(existing.includes(filename)){
    const receipt=JSON.parse(await readFile(path,'utf8'))
    assert.equal(receipt.id,id)
    continue
  }
  const started=performance.now()
  const {messages,read}=await context(task,mode,project)
  if(mode==='C')assert.deepEqual(read,contexts.get(task.id))
  let response
  try{
    response=await complete(messages,{seed,limit,timeout})
  }catch(error){
    if(!['AbortError','TimeoutError'].includes(error.name))throw error
    response={output:'',tokens:null,input:null,completion:null,failure:'timeout'}
  }
  const ms=Math.round(performance.now()-started)
  await write(path,{id,task:task.id,mode,repeat,seed,ms,read,...response})
  console.log(i+1+'/72',id,ms+'ms',response.tokens??'no usage',response.completion??'no completion')
}
