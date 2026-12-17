import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {baseline,conditions,schedule,verifyPublication} from '../benchmarks/flagships/protocol.mjs'
import {lookup} from '../skills/designweave/scripts/cases.mjs'

test('G0 | keep original site lookup, evidence, palettes and fixture identities',async()=>{
  await verifyPublication()
  const {entries}=JSON.parse(await readFile('skills/designweave/assets/cases.json'))
  assert.equal(entries.length,baseline.features.sites)
  assert.equal(entries.reduce((sum,x)=>sum+x.states.length,0),baseline.features.states)
  const before=[]
  for(const text of baseline.queries){
    const r=await lookup({text,mode:'redesign',limit:3})
    before.push([r.items.map(i=>[i.id,i.matched]),r.reason??null,r.uncovered])
  }
  assert.deepEqual(before,[
    [[['beacon',['fleet-health']]],null,[]],
    [[['filters',['filter-list']]],null,[]],
    [[['relay',['task-board']]],null,[]],
    [[['cutline',['blade-clip','export-edit']]],null,[]],
    [[], 'no-task',[]]
  ])
})

test('G0 | pre-register paired trials and distinguish all 25 failing controls',async()=>{
  const seal=JSON.parse(await readFile('benchmarks/flagships/seal.json'))
  assert.match(seal.sha256,/^[a-f0-9]{64}$/)
  const rows=schedule()
  assert.equal(rows.length,216)
  assert.equal(new Set(rows.map(r=>r.key)).size,216)
  assert.equal(new Set(rows.map(r=>r.seed)).size,54)
  for(let i=0;i<rows.length;i+=4){
    const paired=rows.slice(i,i+4)
    assert.deepEqual(paired.map(x=>x.arm).sort(),[...conditions].sort())
    assert.equal(new Set(paired.map(x=>x.seed)).size,1)
  }
  const guide=await readFile('docs/planning/flagships/products.html','utf8')
  assert.deepEqual([...guide.matchAll(/data-flow="([^"]+)"/g)].map(m=>m[1]),Object.keys(baseline.flows))
  assert.equal(new Set(Object.values(baseline.flows)).size,25)
})
