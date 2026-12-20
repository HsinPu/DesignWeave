import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {request,fixture,html,css} from '../benchmarks/optimization/controls.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'
import {inspectSite} from '../skills/designweave/scripts/op-scope.mjs'

const arrival=html.replace('<div class="claims">','<a href="#counter">Pickup</a><section id="counter"><h2>Choose a parcel</h2><div class="claims">')
  .replace('</main>','</section></main>')
const sheet=css+'\na{display:block;width:120px;height:44px;color:#115e57}section{margin-top:1100px;min-height:520px}'
test('Optimization | deep links verify their destination and compare full-page change coordinates',async t=>{
  const root=await fixture({'index.html':arrival,'desk.css':sheet})
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization({root,driverRoot:process.cwd(),synthetic:true,request})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.ok(result.acceptance?.passed,JSON.stringify(result))
  assert.deepEqual([...result.routes].sort(),['index.html','index.html#counter'])
  const data=async file=>JSON.parse(await readFile(join(result.work,file)))
  const plan=await data('qa/plan.json'),rule=plan.check.cases.find(c=>c.fragment==='counter')
  assert.equal(rule.steps[0][2],'Choose a parcel')
  const {pixels}=await data('verification.json')
  assert.equal(pixels.results.filter(v=>v.case===rule.id&&v.inside>0&&!v.outside).length,10)
})
test('Optimization | do not credit a missing fragment target when the page heading is intact',async t=>{
  const root=await fixture({'index.html':arrival.replace('id="counter"','id="other"'),'desk.css':sheet})
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await inspectSite({root,driverRoot:process.cwd(),synthetic:true,request})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.ok(result.missing.some(v=>v.includes('fragment')),JSON.stringify(result.missing))
})
