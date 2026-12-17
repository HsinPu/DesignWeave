import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {project} from '../benchmarks/auto/sites.mjs'
import {prepare} from '../skills/designweave/scripts/auto-plan.mjs'
import {proposals} from '../skills/designweave/scripts/auto-design.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
import {compare,rankRepairs} from '../skills/designweave/scripts/auto-compare.mjs'
import {limits,available} from '../skills/designweave/scripts/auto-budget.mjs'
import {planFor} from '../benchmarks/qa/site.mjs'
const host={request:'使用 DesignWeave 全自動重構網站',synthetic:true,toolchain:resolve('benchmarks/react')}
test('A4 | account for each candidate, reserve undo, refuse a single missing image',()=>{
  const plan={...planFor(),mode:'implement',writable:['index.html']}
  const {costs}=limits(plan,[{counter:{}}])
  assert.equal(costs.compare,3*costs.qa)
  assert.equal(costs.maximum-costs.minimum,3*costs.qa)
  plan.budget={screens:costs.minimum}
  assert.equal(limits(plan,[{counter:{}}]).budget.screens,costs.minimum)
  const ctx={events:[],meta:{started:Date.now()},limits:{seconds:300,...plan.budget}}
  assert.ok(available(ctx,costs.minimum))
  plan.budget.screens--
  assert.throws(()=>limits(plan,[{counter:{}}]),/Insufficient budget/)
  const items=['B','A','C'].map(id=>({id,major:1,gaps:[],changes:{}}))
  items[0].major=2
  assert.equal(items.sort(rankRepairs).map(v=>v.id).join(''),'ACB')
})
test('A4 | repair a real contrast defect on one branch without charging the three comparisons as retries',async()=>{
  const p=await project(),before=await p.hash()
  const ctx=await prepare({...p,...host})
  try{
    const result=await compare(ctx,host,await proposals(ctx,['B','C','A']))
    assert.equal(result.reason,undefined,JSON.stringify(ctx.attempts.map(r=>[r.name,r.decision.status,r.gaps,r.decision.findings.map(f=>f.rule)])))
    assert.equal(result.used.rounds,1)
    assert.equal(ctx.attempts.length,4)
    const revised=ctx.attempts.at(-1)
    assert.equal(revised.reason,'COL-01')
    assert.equal(revised.parent,'option-A')
    assert.ok(revised.qualified)
    assert.equal(await p.hash(),before)
  }finally{await dispose(ctx)}
})
