import {test} from 'node:test'
import assert from 'node:assert/strict'
import {appendFile,cp,readFile,writeFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {project} from '../benchmarks/auto/sites.mjs'
import {prepare} from '../skills/designweave/scripts/auto-plan.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
import {proposals} from '../skills/designweave/scripts/auto-design.mjs'
import {compare} from '../skills/designweave/scripts/auto-compare.mjs'
import {choose} from '../skills/designweave/scripts/auto-select.mjs'
import {applyVerified,restoreAuto} from '../skills/designweave/scripts/auto-recover.mjs'
const host={request:'使用 DesignWeave 全自動重構網站',synthetic:true,toolchain:resolve('benchmarks/react')}
test('A7 | a late check fails after both batches, then all sources and the original defect match',async()=>{
  const p=await project(),before=await p.hash()
  const ctx=await prepare({...p,...host})
  try{
    const pick=await choose(ctx,await compare(ctx,host,await proposals(ctx)))
    const result=await applyVerified(ctx,pick,{checks:async({phase})=>phase!=='final'})
    assert.equal(result.status,'restored',JSON.stringify(result))
    assert.deepEqual(result.restored,['batch2','batch1'])
    assert.ok(result.verified.score<100)
    assert.equal(await p.hash(),before)
  }finally{await dispose(ctx)}
})
test('A7 | a compiled site with a concurrent edit is left for its owner, never silently replaced',async()=>{
  const p=await project('react')
  const ctx=await prepare({...p,...host})
  try{
    const pick=await choose(ctx,await compare(ctx,host,await proposals(ctx)))
    const path=join(p.root,'panel.css')
    const result=await applyVerified(ctx,pick,{checks:async({phase})=>{
      if(phase==='batch1')await appendFile(path,'/* other owner */')
      return true
    }})
    assert.equal(result.status,'partial')
    assert.deepEqual(result.remaining,['panel.css'])
    assert.ok((await readFile(path,'utf8')).endsWith('/* other owner */'))
    await writeFile(path,pick.item.sources.get('panel.css'))
  }finally{await dispose(ctx)}
  assert.equal((await restoreAuto(p.work,{...host,...p,write:true})).status,'restored')
})
test('A7 | process death in second batch retains the journal and supports idempotent recovery',async()=>{
  const p=await project(),before=await p.hash()
  const exec=promisify(execFile)
  await assert.rejects(exec(process.execPath,['benchmarks/auto/crash.mjs',p.root,p.work],{windowsHide:true}),e=>e.code===73)
  const preview=await restoreAuto(p.work,p)
  assert.deepEqual(preview.active,['batch1','batch2'])
  assert.equal(preview.warnings,undefined)
  const tools=join(p.dir,'different-engine')
  await cp(resolve('skills/designweave/scripts'),tools,{recursive:true})
  await appendFile(join(tools,'qa-apply.mjs'),'\n// synthetic version change\n')
  const other=await import(pathToFileURL(join(tools,'auto-recover.mjs')))
  const changed=await other.restoreAuto(p.work,p)
  assert.deepEqual(changed.active,preview.active)
  assert.match(changed.warnings[0],/QA engine changed/)
  assert.notEqual(await p.hash(),before)
  await assert.rejects(restoreAuto(p.work,{...p,write:true,allowed:()=>false}),/authorization/)
  const result=await restoreAuto(p.work,{...p,write:true})
  assert.equal(result.status,'restored',JSON.stringify(result))
  assert.deepEqual(result.restored,['batch2','batch1'])
  assert.equal(await p.hash(),before)
  const repeated=await restoreAuto(p.work,{...p,write:true})
  assert.deepEqual(repeated.restored,[])
  assert.equal(repeated.previous,true)
  assert.equal(repeated.verified.receipt,result.verified.receipt)
})
