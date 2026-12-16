import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {measure} from '../skills/designweave/scripts/qa-run.mjs'
import {packet,validateAnswers,visualRows} from '../skills/designweave/scripts/qa-review.mjs'
import {site,planFor} from '../benchmarks/qa/site.mjs'
import {alertPage} from '../benchmarks/qa/alerts.mjs'

test('Q5 | offline protocol fixtures validate real screenshot identity, regions, blind passes and dissent',async()=>{
  const p=planFor()
  p.check.sizes=[[390,844]]
  const t=p.tasks[0]
  t.goal='Choose the right database'
  t.review={question:'Is there an identifiable target?',selector:'section:nth-of-type(2)',expected:'row-two',guidance:'Use a visible identifier'}
  const ctx=await site(alertPage('C'),p)
  const run=await measure(p,ctx)
  const full=await packet(run,join(ctx.dir,'full'))
  const firstText=await readFile(join(ctx.dir,'full','brief.json'),'utf8')
  for(const forbidden of ['#ack','row-two','nth-of-type','Use a visible identifier','index.html','db-02'])assert.ok(!firstText.includes(forbidden))
  assert.equal(visualRows(run)[0].status,'unverified')
  const response=(brief,rect)=>({schemaVersion:1,promptVersion:'screen-2',reviewer:'alpha',kind:'model',model:'protocol-fixture',
    phase:brief.phase,answers:[{image:brief.items[0].image,verdict:'identified',choice:'row-two',rect,clue:'name visible',
      impact:'can choose',confidence:'high',retest:'swap items'}]})
  const crop=run.records[0].images.find(i=>i.kind==='detail')
  const [x,y]=crop.offset
  const first=response(full,[x+12,y+6,24,14])
  const detail=response(await packet(run,join(ctx.dir,'detail'),first),[13,6,24,14])
  assert.equal(visualRows(run,[{first,detail}])[0].status,'passed')
  for(const patch of [{image:'forged'},{rect:[0,0,1,1]},{rect:[x,y,800,1]},{rect:[-1,0,10,15]},{approval:true},{clue:''}]){
    const bad=structuredClone(first)
    Object.assign(bad.answers[0],patch)
    assert.throws(()=>validateAnswers(run,bad))
  }
  const detached=structuredClone(detail)
  detached.answers[0].rect=[100,6,24,14]
  assert.throws(()=>validateAnswers(run,detached,first),/unrelated/)
  const bad=structuredClone({first,detail})
  for(const k of ['first','detail']){
    bad[k].reviewer='beta'
    bad[k].answers[0].choice='row-one'
  }
  assert.equal(visualRows(run,[bad])[0].status,'unverified')
  assert.equal(visualRows(run,[{first,detail},bad])[0].why,'review-disagreement')
  const other=structuredClone(bad)
  other.first.reviewer=other.detail.reviewer='gamma'
  assert.equal(visualRows(run,[other,bad])[0].status,'failed')
  for(const k of ['first','detail'])other[k].answers[0].choice='row-three'
  assert.equal(visualRows(run,[other,bad])[0].why,'review-disagreement')
  const old=structuredClone(run)
  old.receipt.id='other'
  assert.throws(()=>validateAnswers(old,first),/stale/)
  run.errors.push({status:'stale'})
  await assert.rejects(packet(run,join(ctx.dir,'tampered')),/de-identified/)
})

test('Q5 | anonymized recorded trials are distinct from simulated responses',async()=>{
  const load=async name=>JSON.parse(await readFile('benchmarks/qa/'+name+'.json','utf8'))
  const pilot=await load('vision-pilot'),sample=await load('vision-results')
  assert.equal(pilot.passes.length,2)
  assert.ok(pilot.passes.every(p=>p.unknown===4&&p.prompt==='screen-1'))
  assert.equal(sample.images.length,16)
  assert.equal(sample.agreement,16)
  assert.equal(new Set(sample.images.map(v=>v.profile)).size,8)
  assert.equal(new Set([...sample.images,...pilot.images].map(v=>v.full)).size,32)
  assert.equal(sample.passes.length,5)
  assert.equal(new Set(sample.passes.map(p=>p.order[0])).size,5)
  assert.equal(new Set(sample.passes.map(p=>p.answers)).size,5)
  for(const pass of sample.passes){
    assert.equal(pass.model,sample.passes[0].model)
    assert.equal(pass.prompt,'screen-2')
    assert.equal(pass.outcomes.length,16)
    for(const [i,o] of pass.outcomes.entries()){
      assert.equal(o.correct,o.result===(sample.images[i].broken?'failed':'passed'))
      assert.ok(o.rect.length===4&&o.detail.length===4)
    }
    assert.equal(pass.correct,pass.outcomes.filter(v=>v.correct).length)
  }
})
