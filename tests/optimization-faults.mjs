import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {stat} from 'node:fs/promises'
import {join} from 'node:path'
import {sandbox} from '../benchmarks/optimization/rehearsal.mjs'
import {restoreAuto} from '../skills/designweave/scripts/auto-recover.mjs'
import {lockName} from '../skills/designweave/scripts/auto-apply.mjs'

for(const phase of ['backup','first','last','build','final','undo']){
  test('OP8 | recover a terminated writer at '+phase,async t=>{
    const p=await sandbox(['first','last'].includes(phase))
    t.after(()=>p.cleanup())
    await assert.rejects(promisify(execFile)(process.execPath,
      ['benchmarks/optimization/crash.mjs',p.root,p.work,phase],{windowsHide:true}),e=>e.code===73)
    const before=await restoreAuto(p.work,p.options)
    if(phase==='backup')assert.equal(before.remaining.length,0)
    else assert.equal(before.remaining.length,phase==='last'?2:phase==='undo'?0:1)
    const result=await restoreAuto(p.work,{...p.options,write:true})
    assert.equal(result.status,phase==='backup'?'unchanged':'restored',JSON.stringify(result))
    assert.deepEqual(await p.snapshot(),p.baselineFiles)
    for(const f of [lockName(p.root),join(p.work,'qa','mutation.lock'),join(p.work,'redesign','mutation.lock')])
      await assert.rejects(stat(f),{code:'ENOENT'})
    assert.deepEqual(await restoreAuto(p.work,p.options),{status:'preview',active:[],pending:null,remaining:[]})
  })
}
