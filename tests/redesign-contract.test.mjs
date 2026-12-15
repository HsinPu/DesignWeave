import {test} from 'node:test'
import assert from 'node:assert/strict'
import {brief,sample,site} from './redesign-helper.mjs'
import {openRun} from '../skills/designweave/scripts/redesign-inventory.mjs'
import {counterPlan,validateContract,protectedRun} from '../skills/designweave/scripts/redesign-contract.mjs'

test('stable flow keys trace to outcomes, counterexamples, manual checks and explicit exclusions',async t=>{
  const s=sample()
  const {test:_,proof:__,...base}=s.flows[1]
  s.flows.push({...base,id:'screen',manual:'Inspect the tablet'}, {...base,id:'print',exclude:'No printing'})
  const {run,root,work,put}=await site(t,brief,s)
  const result=await run('guard',work,'contract.json')
  assert.equal(result.checks,8)
  assert.equal(result.protected,2)
  assert.deepEqual(result.mapping[0],{FLOW:'FLOW-ack',UI:'UI-ack',FR:'FR-ack',AC:'AC-ack',test:'ack'})
  const ctx=await openRun(work,root)
  const {guard,plan,flows}=await protectedRun(ctx)
  assert.equal(guard.hash,result.hash)
  assert.deepEqual(counterPlan(plan,flows[0]).cases[0].steps[0],['click','#two'])
  assert.equal(plan.cases[0].steps[0][1],'#one')
  await assert.rejects(run('guard',work,'contract.json'),/EEXIST/)
  guard.contract.flows[0].then='New outcome'
  await put('.artifacts/redesign/protection.json',guard)
  await assert.rejects(protectedRun(ctx),/Changed/)
})
test('reject unprotected plans, dangling references, count-only checks and ineffective counterexamples',()=>{
  for(const change of [
    s=>s.flows.pop(),s=>s.flows[0].test='other',s=>s.flows[0].id='Other',s=>s.flows[0].role='nobody',
    s=>s.plan.cases[1].protect=false,s=>s.plan.cases[0].protect=true,s=>s.flows[0].proof=[2],
    s=>s.flows[0].proof=[1,3],s=>s.flows[0].manual='skip',s=>s.flows[0].counter.instead=['click','#one'],
    s=>s.flows[0].counter.failsAt=2,s=>s.flows[0].counter.instead=['click'],
    s=>s.plan.files.push('private/.env'),s=>s.plan.cases[0].steps.push(['click','#two'])
  ]){
    const s=sample()
    change(s)
    assert.throws(()=>validateContract(brief,s),String(change))
  }
})
test('changing an allowed file after inventory prevents freezing a misleading snapshot',async t=>{
  const {put,run,work}=await site(t)
  await put('site/ui.css','button{padding:42px}')
  await assert.rejects(run('guard',work,'contract.json'),/changed after inventory/)
})
