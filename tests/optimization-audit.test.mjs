import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile,rm,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {request,fixture,source} from '../benchmarks/optimization/controls.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'
test('OP4 | read-only evidence links real measurements to a local suggestion without producing a repair',async t=>{
  const root=await fixture(),before=await source(root)
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization({root,request:request+'，只檢查',driverRoot:process.cwd(),synthetic:true})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.equal(result.reason,'audit',JSON.stringify(result))
  assert.equal(result.mode,'audit')
  assert.equal(result.qa.points,10)
  assert.equal(result.qa.coverage,1)
  const {items}=JSON.parse(await readFile(join(result.work,'findings.json')))
  const gap=items.find(i=>i.property==='gap')
  assert.deepEqual([gap.selector,gap.expected,gap.points.length],['.claims','8px',5])
  assert.ok(gap.points.every(o=>o.value===2))
  assert.deepEqual(await source(root),before)
  assert.deepEqual(await readdir(join(result.work,'qa')),['baseline'])
})
test('OP4 | keep missing inputs visible without claiming a clean site',async t=>{
  const root=await fixture()
  const result=await runOptimization({root,request,driverRoot:process.cwd()})
  t.after(()=>Promise.all([root,result.work].map(p=>rm(p,{recursive:true,force:true}))))
  assert.deepEqual(result.files,[])
  assert.equal(result.qa,undefined)
  assert.ok(result.missing.includes('confirm-synthetic-data'))
})
