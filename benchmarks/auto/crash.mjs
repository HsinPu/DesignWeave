import {prepare} from '../../skills/designweave/scripts/auto-plan.mjs'
import {proposals} from '../../skills/designweave/scripts/auto-design.mjs'
import {compare} from '../../skills/designweave/scripts/auto-compare.mjs'
import {choose} from '../../skills/designweave/scripts/auto-select.mjs'
import {applyVerified} from '../../skills/designweave/scripts/auto-recover.mjs'
import {sourceId,originals} from './sites.mjs'
import fs,{readFile} from 'node:fs/promises'
import {syncBuiltinESMExports} from 'node:module'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const [root,work,at='batch2']=process.argv.slice(2)
assert.ok(['batch2','backup','before-journal','final-qa','undo'].includes(at))
const inputs=await Promise.all(Object.keys(originals.static).map(async f=>[f,await readFile(join(root,f))]))
assert.equal(sourceId(Object.fromEntries(inputs)),sourceId(originals.static))
const ctx=await prepare({request:'使用 DesignWeave 全自動重構網站',synthetic:true,root,work,driverRoot:process.cwd()})
const pick=await choose(ctx,await compare(ctx,{},await proposals(ctx)))
// Instrument this disposable child only. Do not add fault switches to the skill or change a stored approval.
let undo=false
const {writeFile,unlink}=fs
fs.writeFile=async(f,...args)=>{
  await writeFile(f,...args)
  if(typeof f!=='string'||!f.startsWith(work))return
  const name=f.replaceAll('\\','/')
  if(at==='backup'&&name.endsWith('/before/0.bin'))process.exit(73)
  if(at==='final-qa'&&name.includes('/verified/')&&name.endsWith('.png'))process.exit(73)
}
fs.unlink=async f=>{
  await unlink(f)
  if(typeof f==='string'&&f.startsWith(root)&&/\.css\.dw-[0-9a-f-]+\.tmp$/.test(f)&&
    (at==='before-journal'||at==='undo'&&undo))process.exit(73)
}
syncBuiltinESMExports()
await applyVerified(ctx,pick,{checks:async({phase})=>{
  if(at==='batch2'&&phase==='batch2')process.exit(73)
  if(at==='undo'&&phase==='final'){undo=true;return false}
  return true
}})
throw Error('Did not reach the crash point')
