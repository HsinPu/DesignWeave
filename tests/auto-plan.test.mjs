import {test} from 'node:test'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {originals,project} from '../benchmarks/auto/sites.mjs'
import {prepare} from '../skills/designweave/scripts/auto-plan.mjs'
import {begin,fence} from '../skills/designweave/scripts/auto-source.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
const host={request:'使用 DesignWeave 全自動重構網站',synthetic:true,toolchain:resolve('benchmarks/react')}
test('A2 | ambiguous scope, conditional routes, wrong row, absent consent and changing rules block',async()=>{
  const original=originals.static
  const multi=await project({...original,'other/index.html':original['index.html']})
  await assert.rejects(begin({...multi,...host}),/single website/)
  const dynamic=await project({...original,'auth.js':"const path = '/person/:id'"})
  await assert.rejects(begin({...dynamic,...host}),/routes/)
  const wrong=await project({...original,'index.html':original['index.html'].replace('b.textContent=','document.querySelector("#unit0").textContent=')})
  await assert.rejects(prepare({...wrong,...host}),/intended item/)
  const p=await project()
  await assert.rejects(begin({...p,...host,synthetic:false}),/synthetic/)
  await assert.rejects(begin({...p,...host,work:join(p.root,'work')}),/outside/)
  const ctx=await begin({...p,...host})
  await writeFile(join(p.root,'DESIGN.md'),'preserve the header')
  await assert.rejects(fence(ctx),/changed/)
})
for(const kind of ['static','react'])test('A2 | '+kind+' creates real guard, replay, counterexample and shared QA plan',async()=>{
  const fixture=await project(kind),hash=await fixture.hash()
  const ctx=await prepare({...fixture,...host})
  try{
    assert.equal(ctx.base.status,'passed')
    assert.deepEqual(ctx.base.counterexamples.map(c=>c.status),['passed'])
    assert.equal(ctx.plan.check,ctx.contract.plan)
    assert.ok(ctx.plan.check.cases.some(c=>c.protect))
    assert.equal(ctx.plan.tasks.find(t=>t.target).target.label,kind==='static'?'db-02':'R51')
    assert.equal(ctx.plan.routes.length,kind==='static'?3:2)
    assert.equal(!!ctx.service,kind==='react')
    assert.equal(await fixture.hash(),hash)
  }finally{await dispose(ctx)}
})
