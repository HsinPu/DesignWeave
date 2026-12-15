import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile,stat,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import {chosen,sample} from './redesign-helper.mjs'
import {openRun} from '../skills/designweave/scripts/redesign-inventory.mjs'
import {history,undoContext} from '../skills/designweave/scripts/redesign-edit.mjs'

test('only an approved preview can write, undo preserves the previous receipt and exact bytes, and concurrent edits survive',async t=>{
  const c=sample()
  c.plan.sizes=[[390,844]]
  const {picked,work,root,run,put}=await chosen(t,{mode:'preview'},c)
  const file=join(root,'site/ui.css')
  const old=await readFile(file)
  const cmd=(op,...args)=>run(op,work,'pilot',...args)
  assert.equal((await cmd('apply')).preview,true)
  await assert.rejects(cmd('apply','--write'),/Preview only/)
  await assert.rejects(cmd('apply','--force'),/usage|scope BRIEF/i)
  assert.deepEqual(await readFile(file),old)
  const grant={schemaVersion:1,selection:'different',reason:'Use the selected layout'}
  await put('approval.json',grant)
  await assert.rejects(run('authorize',work,'approval.json'),/does not match/)
  await put('approval.json',{...grant,selection:picked.hash})
  await run('authorize',work,'approval.json')
  await writeFile(join(work,'mutation.lock'),'other')
  await assert.rejects(cmd('apply','--write'),/EEXIST/)
  await unlink(join(work,'mutation.lock'))
  assert.equal((await cmd('apply','--write')).changed,true)
  assert.equal((await cmd('apply','--write')).already,true)
  const candidate=await readFile(file)
  assert.notDeepEqual(candidate,old)
  const first=await run('verify',work)
  assert.equal(first.status,'passed')
  const rows=async()=>JSON.parse(await readFile(join(work,'spec/data/acceptance.json'),'utf8'))
  assert.ok((await rows()).every(r=>r.status==='passed'))
  await put('site/ui.css','new work')
  await assert.rejects(cmd('undo','--write'),/Concurrent edit/)
  await assert.rejects(run('verify',work),/Source changed/)
  assert.equal(await readFile(file,'utf8'),'new work')
  await writeFile(file,candidate)
  await cmd('undo','--write')
  assert.deepEqual(await readFile(file),old)
  assert.ok((await rows()).every(r=>r.status==='pending'))
  assert.ok((await stat(first.report)).size>0)
  assert.equal((await run('verify',work)).status,'passed')
  await cmd('apply','--write')
  assert.deepEqual(await readFile(file),candidate)
  const ctx=await undoContext(await openRun(work,root))
  const state=await history(ctx)
  assert.equal(state.pending,null)
  assert.equal(state.validation,null)
  assert.equal(state.active.size,1)
  assert.deepEqual(state.events.map(e=>e.kind),['begin','done','verify','begin','done','verify','begin','done'])
  await writeFile(join(work,'spec/index.html'),'user markup')
  await assert.rejects(cmd('apply','--write'),/Edited generated file/)
  assert.ok((await cmd('undo','--write')).warning)
  assert.deepEqual(await readFile(file),old)
  assert.equal(await readFile(join(work,'spec/index.html'),'utf8'),'user markup')
})
