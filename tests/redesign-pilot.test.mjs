import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fixture} from './redesign-helper.mjs'
import {monitor} from '../benchmarks/redesign/monitor.mjs'
import {run as browser} from '../skills/designweave/scripts/check.mjs'
import {scope} from '../skills/designweave/scripts/redesign-core.mjs'
import {validateContract} from '../skills/designweave/scripts/redesign-contract.mjs'
import {validateDesigns} from '../skills/designweave/scripts/redesign-proposals.mjs'

test('the published brief, protection example and design inputs work together',async()=>{
  const md=await readFile('skills/designweave/references/redesign.md','utf8')
  const [brief,contract,ideas,choice]=Array.from(md.matchAll(/```json\n([\s\S]*?)\n```/g),m=>JSON.parse(m[1]))
  const policy=scope(brief)
  assert.equal(policy.mode,'preview')
  assert.deepEqual(policy.sourceWrites,[])
  const {plan}=validateContract(brief,contract)
  const {options}=await validateDesigns({policy,brief,plan},ideas)
  assert.ok(options.some(o=>o.id===choice.choice))
  assert.equal(choice.by,policy.chooser)
})

test('Beacon detects a false healthy label despite the right count and a regression on its sibling page',async t=>{
  const env=await fixture(t)
  const root=join(env.root,'copy')
  const {contract,css}=await monitor(root)
  const plan={...contract.plan,cases:contract.plan.cases.filter(c=>['ack-db','trends'].includes(c.id))}
  const baseline=join(env.root,'before')
  assert.equal((await browser(plan,{mode:'capture',root,out:baseline})).status,'passed')
  const app=join(root,'examples/beacon/app.js'),source=await readFile(app,'utf8')
  const broken=source.replace('${states[a.state]}','${ack.has(key(a))?"正常":states[a.state]}')
  assert.notEqual(broken,source)
  await writeFile(app,broken)
  const style=join(root,css)
  await writeFile(style,(await readFile(style,'utf8'))+'\n#host{transform:translateX(3px)}')
  const out=join(env.root,'faults')
  assert.equal((await browser(plan,{mode:'verify',root,out,baseline})).status,'failed')
  const {cases}=JSON.parse(await readFile(join(out,'report.json'),'utf8'))
  assert.equal(cases.length,4)
  for(const row of cases){
    assert.equal(row.status,'failed')
    const expected=row.key.startsWith('ack-db-')?'step-7-text':'protected-layout'
    assert.ok(row.issues.some(v=>v.reason===expected),JSON.stringify(row))
  }
})
