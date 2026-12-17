// Extended local release tests. Each trial starts a fresh site and terminates a real writer process.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {readdir,stat} from 'node:fs/promises'
import {join} from 'node:path'
import {project} from '../benchmarks/auto/sites.mjs'
import {restoreAuto} from '../skills/designweave/scripts/auto-recover.mjs'
import {lockName} from '../skills/designweave/scripts/auto-apply.mjs'
for(const [phase,active,pending] of [
  ['backup',[],null],['before-journal',[],'batch1'],
  ['final-qa',['batch1','batch2'],null],['undo',['batch1','batch2'],'batch2']
])test('A9 | hard stop at '+phase+' reconciles source, ownership and exact bytes',async()=>{
  const p=await project(),before=await p.hash()
  await assert.rejects(promisify(execFile)(process.execPath,
    ['benchmarks/auto/crash.mjs',p.root,p.work,phase],{windowsHide:true}),e=>e.code===73)
  const preview=await restoreAuto(p.work,p)
  assert.deepEqual(preview.active,active)
  assert.equal(preview.pending,pending)
  assert.equal(await p.hash()===before,phase==='backup')
  const result=await restoreAuto(p.work,{...p,write:true})
  assert.equal(result.status,phase==='backup'?'unchanged':'restored',JSON.stringify(result))
  assert.deepEqual(result.remaining,[])
  assert.equal(await p.hash(),before)
  assert.deepEqual((await readdir(p.root)).sort(),Object.keys(p.files).sort())
  for(const f of [lockName(p.root),join(p.work,'qa','mutation.lock'),join(p.work,'redesign','mutation.lock')])
    await assert.rejects(stat(f),{code:'ENOENT'})
  const current=await restoreAuto(p.work,p)
  assert.deepEqual(current,{status:'preview',active:[],pending:null,remaining:[]})
})
