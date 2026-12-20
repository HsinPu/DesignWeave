// Test process for a single new disposable site. No installed helper is edited.
// Only fault the local process at an exact filesystem boundary or a public rehearsal hook.
import {join,resolve,basename,dirname,sep} from 'node:path'
import {syncBuiltinESMExports} from 'node:module'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'

const [input,base,phase='published-0']=process.argv.slice(2)
const root=resolve(input),work=resolve(base)
assert.equal(basename(root),'app')
assert.equal(basename(work),'private')
assert.equal(dirname(root),dirname(work))
assert.match(basename(dirname(work)),/^dw-run-/)
const trial=join(work,'trial')
const session=join(work,'session')
const stop=()=>process.exit(75)
let armed=false
const {open,rename,link}=fs
fs.link=async function(from,to){
  const result=await link(from,to)
  if(armed&&from===join(trial,'index.html')&&to.endsWith('.old')){
    if(phase==='probe'&&!to.endsWith('-undo.old'))stop()
    if(phase==='undo-probe'&&to.endsWith('-undo.old'))stop()
  }
  return result
}
fs.open=async function(file,...args){
  if(armed&&typeof file==='string'){
    if(phase==='backup'&&file.startsWith(join(session,'transaction','runs')+sep)&&file.endsWith('.bin')){
      const handle=await open(file,...args)
      await handle.close()
      stop()
    }
    if(file.startsWith(trial+sep)&&file.endsWith('.tmp')&&args[0]==='wx'){
      if(phase==='intent')stop()
      if(phase==='no-space')throw Object.assign(Error('Simulated ENOSPC'),{code:'ENOSPC'})
    }
  }
  return open(file,...args)
}
fs.rename=async function(from,to){
  const result=await rename(from,to)
  if(armed&&typeof from==='string'&&from.startsWith(trial+sep)&&to.endsWith('.old')){
    if(phase==='displace'&&from===join(trial,'index.html')&&!to.endsWith('-undo.old'))stop()
    if(phase==='undo-original'&&from===join(trial,'index.html')&&to.endsWith('-undo.old'))stop()
    if(phase==='undo-child'&&from.endsWith('.js')&&to.endsWith('-undo.old'))stop()
  }
  return result
}
syncBuiltinESMExports()

const {rehearseStructural}=await import('../skills/designweave/scripts/sr-run.mjs')
const {restoreStructural}=await import('../skills/designweave/scripts/sr-transaction.mjs')
const result=await rehearseStructural({root,work,driverRoot:process.cwd(),synthetic:true,
  request:'使用 DesignWeave 全自動重構網站',rehearsalStep:({stage,index})=>{
    if(stage==='selected')armed=true
    if((index===undefined?stage:stage+'-'+index)===phase)stop()
  }})
if(phase==='no-space'){
  assert.match(result.reason,/ENOSPC/)
  assert.ok(['unchanged','restored'].includes(result.status),JSON.stringify(result))
}else if(phase.startsWith('undo-')){
  assert.equal(result.status,'rehearsed',JSON.stringify(result))
  await restoreStructural({root:trial,work:session,driverRoot:process.cwd(),write:true})
  throw Error('Recovery did not reach '+phase)
}else throw Error('Missing interruption at '+phase+': '+JSON.stringify(result))
