import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {observe,assess} from '../benchmarks/optimization/controls.mjs'
import {classify} from '../skills/designweave/scripts/auto-intent.mjs'

test('OP0 | independent jobs stay separate from commands and redesign authority',async()=>{
  const {protocol,packages}=JSON.parse(await readFile('benchmarks/optimization/frozen.json'))
  assert.equal(protocol.prompts.length*protocol.versions.length*Object.values(protocol.sites).reduce((a,b)=>a+b),64)
  for(const p of protocol.prompts)assert.equal(classify(p).write,false)
  for(const h of Object.values(packages))assert.match(h,/^[a-f0-9]{64}$/)
})
test('OP0 | replay ten cells twice, accept a local fix and reject four counterexamples',async()=>{
  const browser=await chromium.launch()
  try{
    const before=await observe(browser,'baseline')
    assert.deepEqual(before,await observe(browser,'baseline'))
    assert.equal(assess(before,await observe(browser,'fixed')),true)
    for(const scenario of ['wrong','brand','shrink','missing'])assert.equal(assess(before,await observe(browser,scenario)),false,scenario)
  }finally{await browser.close()}
})
