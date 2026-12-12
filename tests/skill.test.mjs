import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {object,complete} from '../benchmarks/model.mjs'
import {fixture,hash} from '../benchmarks/ledger.mjs'

test('the pinned calibration input was not replaced by a candidate',async()=>{
  const reference=JSON.parse(await readFile('benchmarks/results/m0.json','utf8'))
  assert.equal(hash(JSON.stringify(await fixture())),reference.reference)
})
test('experiment parser accepts a single JSON block, rejects ambiguity and arrays',()=>{
  const sample='說明\n```json\n{"css":"h1{}","check":true}\n```'
  assert.deepEqual(object(sample),{css:'h1{}',check:true})
  assert.throws(()=>object(sample+'\n'+sample))
  assert.throws(()=>object('[]'))
})
test('model evaluation cannot be redirected to an external provider',async()=>{
  process.env.DW_ENDPOINT='http://example.invalid'
  await assert.rejects(complete([]), /loopback|local service/)
})
test('Skill references resolve inside the installable directory',async()=>{
  const entry=new URL('../skills/designweave/SKILL.md',import.meta.url)
  const root=new URL('./',entry)
  const text=await readFile(entry,'utf8')
  for(const [,link] of text.matchAll(/\]\(([^)#]+)\)/g)){
    const url=new URL(link,root)
    assert.ok(url.href.startsWith(root.href))
    assert.ok((await readFile(url)).length)
  }
})
