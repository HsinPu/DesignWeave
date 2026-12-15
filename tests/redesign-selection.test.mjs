import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import {join} from 'node:path'
import {proposals,decision,sample} from './redesign-helper.mjs'
import {openRun} from '../skills/designweave/scripts/redesign-inventory.mjs'
import {select,selected} from '../skills/designweave/scripts/redesign-selection.mjs'
import {checkProject} from '../skills/designweave/scripts/spec-project.mjs'

test('a preview choice binds the reviewed proposal, writes a real SP-07 project and leaves all product checks pending',async t=>{
  const contract=sample()
  contract.plan.sizes=[[390,844]]
  const {proof,test,...flow}=contract.flows[1]
  contract.flows.push({...flow,id:'manual',manual:'Check keyboard'}, {...flow,id:'excluded',exclude:'No PDF requested'})
  const {work,root,set,run,put}=await proposals(t,{mode:'preview'},contract)
  const ctx=await openRun(work,root)
  const d=decision(set)
  await assert.rejects(select(ctx,{...d,by:'assistant'}),/authority/)
  await assert.rejects(select(ctx,{...d,hash:'stale'}),/hash/)
  await assert.rejects(stat(join(work,'spec')),/ENOENT/)
  await put('choice.json',d)
  const selectedPlan=await run('select',work,'choice.json')
  assert.equal(selectedPlan.spec.layout,'SP-07')
  assert.equal(selectedPlan.spec.example,false)
  assert.deepEqual(selectedPlan.spec.uncovered,[])
  const result=await selected(ctx)
  assert.equal(result.policy.mode,'preview')
  assert.equal((await checkProject(result.specDir)).consistent,true)
  const get=async file=>JSON.parse(await readFile(join(result.specDir,'data',file),'utf8'))
  const doc=await get('spec.json'),rows=await get('acceptance.json')
  assert.deepEqual(rows.map(r=>r.status),['pending','pending','pending','excluded'])
  assert.equal(doc.requirements[0].screen,'UI-ack')
  assert.deepEqual(doc.acceptance[0].requirements,['FR-ack'])
  assert.equal(doc.acceptance[0].test,'ack')
  assert.match(doc.requirements[2].basis,/Check keyboard/)
  assert.equal(await readFile(join(root,'site/ui.css'),'utf8'),'button{padding:12px}')
  await assert.rejects(select(ctx,d),/frozen/)
  await assert.rejects(run('propose',work,'ideas/options.json'),/frozen/)
  doc.summary='different'
  await put('.artifacts/redesign/spec/data/spec.json',doc)
  await assert.rejects(selected(ctx),/no longer matches/)
})
