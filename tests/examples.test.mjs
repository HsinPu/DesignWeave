import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {run} from '../skills/designweave/scripts/check.mjs'

const catalog=JSON.parse(await readFile('skills/designweave/assets/cases.json','utf8'))
for(const {id:example} of catalog.entries){
  test('public skill plan operates the '+example+' example',async()=>{
    const plan=JSON.parse(await readFile('examples/'+example+'/check.json','utf8'))
    await mkdir('.artifacts',{recursive:true})
    const temp=await mkdtemp('.artifacts/'+example+'-')
    const report=await run(plan,{out:join(temp,'evidence')})
    assert.equal(report.status,'passed',JSON.stringify(report.cases.filter(c=>c.status!=='passed')))
    assert.equal(report.cases.length,plan.cases.length*plan.sizes.length)
  })
}
