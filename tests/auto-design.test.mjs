import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {project} from '../benchmarks/auto/sites.mjs'
import {prepare,serial} from '../skills/designweave/scripts/auto-plan.mjs'
import {proposals} from '../skills/designweave/scripts/auto-design.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
import {session,usage} from '../skills/designweave/scripts/qa-session.mjs'
const host={request:'使用 DesignWeave 全自動重構網站',synthetic:true,toolchain:resolve('benchmarks/react')}
for(const kind of ['static','react'])test('A3 | '+kind+' has three distinct layouts with the same data and separate sources',async()=>{
  const p=await project(kind),before=await p.hash()
  const ctx=await prepare({...p,...host})
  try{
    const result=await proposals(ctx,['C','A','B'])
    assert.equal(new Set(result.map(r=>r.layout)).size,3)
    assert.equal(ctx.style.references.length,1)
    assert.ok(ctx.style.palette.id)
    assert.ok(result.every(r=>r.intact))
    if(kind==='react')assert.equal(new Set([ctx.service,...result.map(r=>r.server)].map(s=>s.origin)).size,4)
    assert.equal(usage(await session(ctx.qa,serial(ctx))).rounds,0)
    assert.equal(await p.hash(),before)
  }finally{await dispose(ctx)}
})
