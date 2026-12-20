// Private temporary sites, fixed task responses, installed CLI. No model or holdout data.
import assert from 'node:assert/strict'
import {execFile,spawn,spawnSync} from 'node:child_process'
import {readFile,readdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createInterface} from 'node:readline'
import {promisify} from 'node:util'
import {host,warehouseAgent,direct} from './sites.mjs'
import {intervalAgent,intervalFiles} from './interval.mjs'

const [installed,kind='static',...extra]=process.argv.slice(2)
assert.ok(installed&&['static','react','typed','interval'].includes(kind)&&!extra.length,'Pass the installed skill folder and an optional fixture kind')
const script=resolve(installed,'scripts/auto-redesign.mjs')
const answer=resolve(installed,'scripts/sr-assistant.mjs')
const noCases=kind==='react'
const compact=kind==='interval'
const request=noCases?'$designweave 全自動重構網站':direct.request
async function tree(root){
  const files=await readdir(root,{recursive:true,withFileTypes:true})
  const values=await Promise.all(files.filter(f=>f.isFile()).map(async f=>{
    const file=join(f.parentPath,f.name)
    return [file.slice(root.length+1),await readFile(file)]
  }))
  return Object.fromEntries(values)
}
const {rehearseStructural}=await import(pathToFileURL(resolve(installed,'scripts/sr-run.mjs')))
// Each fixture is a separate authorization. The host can reserve 360 screens beforehand.
// Warehouse rehearsal exceeds the default. The interval site must complete without extra allowance.
for(const mode of compact?['cli']:['limit','preview','host'])await check(mode)

async function check(mode){
  const site=compact?await host('static',await intervalFiles()):await host(kind)
  const respond=compact?intervalAgent:warehouseAgent
  const tools=['--driver',site.driverRoot,...(kind==='static'||compact?[]:['--toolchain',site.toolchain])]
  const before=await tree(site.root)
  const stages=[]
  function submit(line){
    if(!line.startsWith('assistant '))return
    const file=line.slice('assistant '.length)
    const question=JSON.parse(readFileSync(file))
    const {schema,stage,graph,source,...payload}=respond(question.request)
    stages.push(stage)
    const res=spawnSync(process.execPath,[answer,file],{input:JSON.stringify(payload),cwd:site.root,windowsHide:true,encoding:'utf8'})
    assert.equal(res.status,0,res.stderr)
  }
  async function cli(){
    const child=spawn(process.execPath,[script,mode==='preview'?'run':'rehearse','--assistant','--structural',...(noCases?['--no-cases']:[]),
      '--request',request,'--synthetic','--root',site.root,'--work',site.work,...tools],
      {cwd:site.root,windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:1800000})
    const done=new Promise((accept,reject)=>{child.once('error',reject);child.once('close',accept)})
    let stdout=''
    child.stdout.setEncoding('utf8')
    child.stdout.on('data',data=>stdout+=data)
    try{
      for await(const line of createInterface({input:child.stderr})){
        if(line.startsWith('DesignWeave · '))submit(line.slice('DesignWeave · '.length))
      }
      assert.equal(await done,mode==='limit'?2:0,stdout)
      return JSON.parse(stdout)
    }finally{if(child.exitCode===null)child.kill()}
  }
  const result=mode==='host'?await rehearseStructural({...site,request,skip:noCases,
    assistant:true,budget:{screens:360},progress:submit}):await cli()
  assert.equal(result.assistant,'local')
  assert.equal(result.reportError,undefined)
  assert.equal(result.writesToInput,false)
  assert.deepEqual(result.files,[])
  assert.deepEqual(result.tasks,compact?['history']:['line01','line02'])
  assert.equal(stages[0],'tasks')
  assert.ok(stages.includes('plan'))
  assert.equal(stages.includes('review'),!noCases)
  assert.deepEqual(await tree(site.root),before)
  if(noCases){
    assert.deepEqual(result.references,[])
    assert.equal(result.compared,0)
  }else if(compact){
    assert.deepEqual(result.references,[{id:'ops',flow:'ops-02',axes:['design','operation']}])
    assert.equal(result.compared,172)
    assert.equal(result.eligible,false)
    assert.deepEqual(result.outstanding,['independent-visual-review'])
  }else{
    assert.ok(result.references.some(r=>r.id==='filters'&&r.axes.includes('operation')))
    assert.ok(result.compared>=86&&result.compared%86===0)
  }
  const contract=JSON.parse(await readFile(join(result.work,'acceptance.json')))
  const required=contract.totals.screens
  const summary={kind,mode,provider:'fixed',noCases,stages,compared:result.compared,
    required,limit:contract.limits.screens,choice:result.choice,status:result.status,report:result.report}
  if(mode==='preview'){
    assert.equal(result.status,'preview',result.reason)
    assert.equal(required,210)
    assert.equal(result.trial,undefined)
    return console.log(JSON.stringify(summary))
  }
  assert.equal(required,compact?168:294)
  assert.equal(result.disposable,true)
  assert.equal(result.trial,join(site.work,'trial'))
  assert.equal(result.work,join(site.work,'session'))
  if(mode==='limit'){
    assert.equal(result.status,'unchanged')
    assert.match(result.reason,/Insufficient screens/)
    assert.equal(contract.limits.screens,240)
    assert.equal(result.usage.screens,0)
    assert.deepEqual(await tree(result.trial),before)
    return console.log(JSON.stringify(summary))
  }
  assert.equal(result.status,'rehearsed',result.reason)
  assert.equal(contract.limits.screens,compact?240:360)
  assert.ok(result.usage.screens>0&&result.usage.screens<=contract.limits.screens)
  assert.notDeepEqual(await tree(result.trial),before)
  const applied=await tree(result.trial)
  async function restore(...flags){
    const {stdout}=await promisify(execFile)(process.execPath,[script,'restore-structural',
      '--root',result.trial,'--work',result.work,...tools,...flags],{cwd:site.root,windowsHide:true})
    return JSON.parse(stdout)
  }
  const preview=await restore()
  assert.equal(preview.status,'preview')
  assert.ok(preview.active.length)
  assert.deepEqual(await tree(result.trial),applied)
  const restored=await restore('--write')
  assert.equal(restored.status,'restored',restored.reason)
  assert.deepEqual(restored.remaining,[])
  assert.deepEqual(await tree(result.trial),before)
  assert.deepEqual(await tree(site.root),before)
  console.log(JSON.stringify({...summary,files:result.trialFiles.length,restored:restored.status,unchanged:true}))
}
