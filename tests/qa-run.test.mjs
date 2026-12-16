import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
import {measure,observedSummary} from '../skills/designweave/scripts/qa-run.mjs'
import {loadRun} from '../skills/designweave/scripts/qa-evidence.mjs'
import {planFor,site,labels} from '../benchmarks/qa/site.mjs'
import {alertPage} from '../benchmarks/qa/alerts.mjs'

test('Q4 | external evidence, exact selection and protection survive separate replays',async()=>{
  const plan=planFor()
  plan.check.sizes=[[390,844]]
  plan.tasks[0].target=labels()
  plan.check.cases[0].protect=true
  plan.tasks[0].stages=[{id:'acknowledged',after:1,ready:'#ack-db-02'}]
  const ctx=await site(alertPage('C'),plan)
  const base=await measure(plan,ctx)
  assert.equal(observedSummary(base).exit,0,JSON.stringify(observedSummary(base)))
  assert.equal(base.inputs.screens,5)
  assert.equal(base.records[2].paths.length,3)
  assert.equal(base.records[0].trace.AC,'AC-ack')
  const saved=await loadRun(ctx.out,{root:ctx.root})
  assert.deepEqual(saved.errors,[])
  await assert.rejects(measure(plan,ctx),/new folder/)
  await assert.rejects(measure(plan,{...ctx,out:join(ctx.root,'out')}),/separate/)
  await writeFile(join(ctx.root,'index.html'),alertPage('D'))
  const changes=await measure(plan,{...ctx,out:join(ctx.dir,'copy'),baseline:ctx.out})
  assert.equal(observedSummary(changes).exit,1)
  assert.ok(changes.records[2].rows.some(r=>r.rule==='REG-02'&&r.status==='failed'))
  assert.ok((await loadRun(ctx.out,{root:ctx.root})).errors.some(e=>e.file==='source'))
  const pic=saved.records[0].images[0]
  await writeFile(join(ctx.out,pic.file),'altered')
  assert.deepEqual((await loadRun(ctx.out)).errors,[{file:pic.file,status:'stale'}])
})
test('Q4 | unknown data, missing browser and limited budget never become success',async()=>{
  const plan=planFor()
  plan.data='confirm'
  const ctx=await site(alertPage('A'),plan)
  const unknown=await measure(plan,ctx)
  assert.equal(observedSummary(unknown).exit,2)
  assert.equal(unknown.inputs.screens,0)
  plan.data='synthetic'
  const missing=await measure(plan,{...ctx,driverRoot:ctx.root,out:join(ctx.dir,'no-browser')})
  assert.equal(observedSummary(missing).exit,2)
  const r=await measure(plan,{...ctx,limit:1,out:join(ctx.dir,'limited')})
  assert.equal(r.inputs.screens,1)
  assert.equal(observedSummary(r).exit,1)
  assert.ok(observedSummary(r).missing>0)
  assert.equal((await readFile(join(ctx.root,'index.html'),'utf8')),alertPage('A'))
})
