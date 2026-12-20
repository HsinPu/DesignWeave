import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {host,warehouse,warehouseAgent} from '../benchmarks/structural/sites.mjs'
import {planSite,validateBlueprint} from '../skills/designweave/scripts/sr-plan.mjs'
import {digest} from '../skills/designweave/scripts/spec-model.mjs'
const read=async p=>JSON.parse(await readFile(join(p.work,'blueprint.json')))
for(const framework of ['static','react'])test('SR5 | '+framework+' three bounded choices, field evidence and protected reading page',async()=>{
  const p=await host(framework)
  const old=await p.hash()
  const result=await planSite({...p,assist:warehouseAgent})
  assert.equal(result.status,'planned',JSON.stringify(result))
  const plan=await read(p)
  validateBlueprint(plan)
  assert.equal(plan.targets.length,1)
  const [t]=plan.targets
  assert.deepEqual(t.groups.map(g=>g.label),['待配貨品項','配貨明細','相關頁面'])
  assert.equal(t.links.filter(l=>l.id==='filters'&&l.role==='clerk'&&l.fields.lineId==='data-line-id').length,2)
  assert.equal(t.focus,t.groups[0].id)
  assert.equal(t.follow,t.groups[0].related[0])
  assert.ok(t.links.some(l=>l.id==='filters'&&l.axis==='design'&&l.layout.basis==='workbench'))
  const matches=JSON.parse(await readFile(join(p.work,'matches.json')))
  assert.ok(matches.groups.filter(g=>g.path==='help.html').every(g=>g.choice.reason==='protected'&&g.cells.length===86))
  assert.equal(plan.obligations.paths.find(r=>r.path==='help.html').protect,'whole page')
  assert.equal(plan.obligations.tasks.length,2)
  assert.equal(plan.changes.length,framework==='static'?3:2)
  assert.deepEqual(plan.proposals.map(p=>p.targets[0].returnTo),['index','last control','previous step'])
  assert.equal(await p.hash(),old)
  const tampered=structuredClone(plan)
  tampered.proposals[1].targets=tampered.proposals[0].targets
  const {id,...rest}=tampered
  tampered.id=digest(rest)
  assert.throws(()=>validateBlueprint(tampered),/Unapproved/)
})
test('SR5 | unsupported model edits and a forged evidence request cannot enter the plan',async()=>{
  for(const extra of [{code:'fetch("/api/add")'},{priorities:[{target:'r-forged'}]}]){
    const p=await host('static',{'index.html':'<main><h1>Guide</h1><section><h2>Step 1</h2>Start</section><section><h2>Step 2</h2>Finish</section></main>'})
    await assert.rejects(planSite({...p,assist:packet=>{
      const {schema,stage,source,graph}=packet
      if(stage==='tasks')return {schema,stage,source,graph,tasks:[]}
      const out=warehouseAgent(packet)
      return stage==='plan'?{...out,...extra}:out
    }}),/plan response|target priority/)
  }
})
test('SR5 | stable reading sites, shared use, explicit preservation and repeated React lists',async()=>{
  const home={'index.html':'<main><h1>Overview</h1><p>One subject only.</p></main>'}
  const p=await host('static',home)
  assert.equal((await planSite(p)).status,'retained')
  const q=await host('static',{...home,'DESIGN.md':'Do not modify any page.'})
  assert.equal((await planSite(q)).status,'blocked')
  const shared=warehouse('react')
  shared['protected.html']=shared['index.html']
  const r=await host('react',shared)
  const result=await planSite({...r,protectedPaths:['protected.html']})
  assert.ok(result.retained.some(t=>t.reason==='Protected consumer'))
  assert.equal(result.status,'retained',JSON.stringify(result))
  const repeated=await host('react','react')
  const repeatedPlan=await planSite(repeated)
  assert.equal(repeatedPlan.status,'planned',JSON.stringify(repeatedPlan))
  assert.ok((await read(repeated)).targets[0].groups.some(g=>g.parts.some(p=>p.variable)))
})
