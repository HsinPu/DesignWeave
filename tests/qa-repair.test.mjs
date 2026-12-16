import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {example,good,css} from '../benchmarks/qa/repair.mjs'
import {repair,selectRound} from '../skills/designweave/scripts/qa-repair.mjs'
import {apply,undo} from '../skills/designweave/scripts/qa-apply.mjs'
import {startSession,summary,session} from '../skills/designweave/scripts/qa-session.mjs'

test('Q7 | CSS correction on a copy, frozen approval, guarded write, verified rollback',async()=>{
  const c=await example()
  await startSession(c.plan,c.work,c)
  const result=await repair(c.work,{...c,file:'ui.css'})
  assert.equal(result.exit,0,JSON.stringify(result))
  assert.equal(result.used.rounds,2)
  assert.equal(await readFile(c.stylePath,'utf8'),css)
  const {approval}=await selectRound(c.work,c,'best')
  await assert.rejects(repair(c.work,{...c,file:'ui.css'}),/Frozen/)
  await assert.rejects(apply(c.work,{...c,approval:'forged',write:true}),/selection/)
  assert.ok((await apply(c.work,{...c,approval})).preview)
  assert.equal(await readFile(c.stylePath,'utf8'),css)
  const resultWrite=await apply(c.work,{...c,approval,write:true})
  assert.ok(resultWrite.applied,JSON.stringify(resultWrite))
  const after=await readFile(c.stylePath,'utf8')
  assert.match(after,/DesignWeave TAP-01/)
  assert.match(after,/DesignWeave COL-01/)
  assert.ok((await undo(c.work,c)).preview)
  const restored=await undo(c.work,{...c,write:true})
  assert.ok(restored.verified)
  assert.equal(await readFile(c.stylePath,'utf8'),css)
  const history=summary(await session(c.work,c))
  assert.equal(history.used.screens,24)
  assert.equal(history.history.filter(e=>e.kind==='rechecked').length,2)
})
test('Q7 | failed verification, competing edits and interrupted application',async()=>{
  const c=await example()
  await startSession(c.plan,c.work,c)
  await repair(c.work,{...c,candidate:await c.copy(good),reason:'approved style repair'})
  const {approval}=await selectRound(c.work,c,'round-1')
  const changed=await apply(c.work,{...c,approval,write:true,afterFile:()=>writeFile(c.stylePath,'other work')})
  assert.equal(changed.applied,false)
  assert.equal(changed.recovery.restored,false)
  assert.deepEqual(changed.recovery.conflicts,['ui.css'])
  assert.equal(await readFile(c.stylePath,'utf8'),'other work')
  await writeFile(c.stylePath,good)
  assert.ok((await undo(c.work,{...c,write:true})).verified)
  assert.equal(await readFile(c.stylePath,'utf8'),css)
})
test('Q7 | audit, preview, repeated contents and protected regression',async()=>{
  const audit=await example({mode:'audit'})
  await assert.rejects(startSession(audit.plan,audit.work,audit),/copy-capable/)
  const c=await example({mode:'preview'})
  await startSession(c.plan,c.work,c)
  await repair(c.work,{...c,candidate:await c.copy(good),reason:'copy only'})
  const {approval}=await selectRound(c.work,c,'round-1')
  await assert.rejects(apply(c.work,{...c,approval,write:true}),/not authorized/)
  assert.equal(await readFile(c.stylePath,'utf8'),css)
  const other=await example({protect:true})
  await startSession(other.plan,other.work,other)
  const r=await repair(other.work,{...other,candidate:await other.copy(good),reason:'shared rule change'})
  assert.equal(r.stop,'new-blocking-regression')
  await assert.rejects(selectRound(other.work,other,'best'),/Stopped/)
  assert.equal(await readFile(join(other.root,'ui.css'),'utf8'),css)
})
