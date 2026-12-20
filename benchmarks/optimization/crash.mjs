// Only the process under test is stopped. No production switches or edits to approval records.
import assert from 'node:assert/strict'
import {join,dirname} from 'node:path'
import fs from 'node:fs/promises'
import {syncBuiltinESMExports} from 'node:module'
import {request,sha,css} from './controls.mjs'
import {rehearseOptimization} from '../../skills/designweave/scripts/op-run.mjs'

const [root,work,phase]=process.argv.slice(2)
assert.ok(['backup','first','last','build','final','undo'].includes(phase))
assert.equal(await fs.readFile(join(root,'desk.css'),'utf8'),css)
const disposable=sha(await fs.readFile(join(dirname(root),'disposable-authorization.json')))
let undo=false,replaced=0
const {writeFile,unlink}=fs
fs.writeFile=async(f,...args)=>{
  await writeFile(f,...args)
  if(typeof f!=='string'||!f.startsWith(work))return
  const p=f.replaceAll('\\','/')
  if(phase==='backup'&&p.endsWith('/before/0.bin'))process.exit(73)
  if(phase==='final'&&p.includes('/verified/')&&p.endsWith('.png'))process.exit(73)
}
fs.unlink=async f=>{
  await unlink(f)
  if(typeof f==='string'&&f.startsWith(root)&&/\.css\.dw-[0-9a-f-]+\.tmp$/.test(f)){
    replaced++
    if(phase==='first'&&replaced===1||phase==='last'&&replaced===2||phase==='undo'&&undo)process.exit(73)
  }
}
syncBuiltinESMExports()
const outcome=await rehearseOptimization({root,work,request,disposable,driverRoot:process.cwd(),synthetic:true,
  checks:async({phase:at})=>{
    if(phase==='build'&&at==='batch1')process.exit(73)
    if(phase==='undo'&&at==='final'){undo=true;return false}
    return true
  }})
throw Error('Did not reach '+phase+' '+JSON.stringify(outcome))
