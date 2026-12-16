import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {run} from '../skills/designweave/scripts/check.mjs'
import {allowWrite,policy,profiles,weights,rules,rulesVersion} from '../skills/designweave/scripts/qa-rules.mjs'
import {alerts,alertPage,alertPlan} from '../benchmarks/qa/alerts.mjs'

test('Q0 | fixed severity, weights, product priorities and independent scope',()=>{
  assert.equal(rulesVersion,'1.0.0')
  assert.deepEqual(Object.values(weights),[15,8,7,10,8,10,7,10,7,5,3,10])
  assert.equal(Object.keys(profiles).length,8)
  assert.deepEqual(new Set(Object.values(rules).map(r=>r.category)),new Set(Object.keys(weights)))
  assert.equal(rules['REG-01'].level,'P0')
  const files=['index.html'],selected='a'.repeat(64),approval=selected,grant={approval,selected,write:true}
  for(const mode of ['audit','preview','spec','lookup','implement']){
    assert.throws(()=>allowWrite({mode,writable:files},files,grant))
  }
  for(const mode of ['create','fix','recolor']){
    const plan={mode,writable:files}
    assert.throws(()=>allowWrite(plan,files))
    assert.throws(()=>allowWrite(plan,files,{...grant,write:false}))
    assert.throws(()=>allowWrite(plan,files,{...grant,approval:'b'.repeat(64)}))
    assert.throws(()=>allowWrite(plan,['other.html'],grant))
    allowWrite(plan,files,grant)
  }
  assert.equal(policy('spec').inspect,false)
  assert.equal(policy('audit').copy,false)
  assert.equal(policy('preview').copy,true)
  assert.throws(()=>policy('publish'))
})
test('Q0 | original check on A–E at two sizes, all sources preserved',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dw-qa-controls-'))
  let passed=0
  for(const id of Object.keys(alerts)){
    const file=id+'.html',bytes=alertPage(id)
    await writeFile(join(root,file),bytes)
    const report=await run(alertPlan(file),{root,driverRoot:process.cwd(),out:join(root,id),mode:'capture'})
    assert.equal(report.cases.length,2)
    for(const c of report.cases){
      assert.equal(c.status,id==='E'?'failed':'passed',JSON.stringify(c))
      if(id==='E')assert.deepEqual(c.issues.map(i=>i.reason),['step-2-text'])
      else passed++
    }
    assert.equal(await readFile(join(root,file),'utf8'),bytes)
  }
  assert.equal(passed,8)
  t.diagnostic('8 passed, 2 expected step-2-text failures')
})
