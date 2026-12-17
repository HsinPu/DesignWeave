import {test} from 'node:test'
import assert from 'node:assert/strict'
import {demo} from '../benchmarks/auto/demo.mjs'
test('A8 | installed command runs on a fresh site, prints an offline report and restores byte-for-byte',async()=>{
  const r=await demo('static',{restore:true})
  assert.equal(r.independent,'passed')
  assert.equal(r.rounds,1)
  assert.equal(r.restored,true)
  assert.equal(r.points,12)
  assert.equal(r.batches,2)
})
