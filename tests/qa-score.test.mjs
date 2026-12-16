import {test} from 'node:test'
import assert from 'node:assert/strict'
import {score,decide,compare} from '../skills/designweave/scripts/qa-decision.mjs'
import {rules,weights} from '../skills/designweave/scripts/qa-rules.mjs'
import {matrix} from '../skills/designweave/scripts/qa-plan.mjs'
import {planFor} from '../benchmarks/qa/site.mjs'
const cell=(rule,point,status='passed')=>({rule,point,status})
test('Q6 | full weighting and independent safety gates',()=>{
  const base=Object.keys(weights).filter(k=>k!=='REG').map(k=>cell(k+'-01','one'))
  const cells=base.concat([1,2,3,4,5].map(n=>cell('REG-01','r'+n,n===5?'failed':'passed')))
  assert.equal(score(cells).score,98)
  assert.equal(score(cells).exit,1)
  assert.equal(score(cells).blocks[0].level,'P0')
  for(const status of ['unverified','stale','pending']){
    const incomplete=score([...cells,cell('TAP-01','other',status)])
    assert.equal(incomplete.score,null)
    assert.equal(incomplete.exit,1)
    assert.equal(incomplete.counts[status],1)
    assert.equal(score([cell('TAP-01','only',status)]).exit,2)
  }
  assert.equal(score([]).exit,2)
  assert.equal(score([{...cell('LAY-01','all','excluded'),reason:'n/a',reference:'spec'}]).score,null)
  assert.throws(()=>score([cell('TAP-01','none','excluded')]))
  assert.throws(()=>score(cells.concat(cells)))
  assert.equal(score([cell('TAP-01','single')],{missing:['subject']}).score,null)
})
test('Q6 | ratios normalized over applicable groups, never rounded into a pass',()=>{
  const cells=[cell('COL-01','a'),cell('GAP-01','a'),cell('GAP-01','b','failed')]
  const expected=100*(15+7/2)/(15+7)
  assert.equal(score(cells).score,expected)
  assert.equal(score(cells).exit,0)
  assert.equal(score(cells,{minimum:expected+.0000001}).exit,1)
  assert.equal(score(cells,{minimum:expected}).exit,0)
  assert.equal(rules['GAP-01'].level,'P2')
})
test('Q6 | original scope, worst of many, deduplication, freshness, missing points and no scope drift',()=>{
  const plan=planFor(),m=matrix(plan)
  const run={plan,inputs:{plan:m.id,cells:m.cells,coverage:{missing:[]}},receipt:{id:'qa'},errors:[],
    records:m.points.map(point=>({point,images:[{id:'img',file:'images/'+point.id+'.png',sha:'hash'}],advice:[],trace:{},gaps:[],
      rows:point.checks.map(rule=>({rule,status:'passed',why:'within'}))}))}
  const clean=decide(run)
  assert.equal(clean.score,100)
  const problem={rule:'TAP-01',target:'button',status:'failed',why:'spacing'}
  run.records[0].rows.push(problem,problem,...Array(29).fill({...problem,status:'passed'}))
  const bad=decide(run)
  assert.equal(bad.counts.failed,1)
  assert.equal(bad.findings.length,1)
  assert.equal(compare(clean,bad).filter(c=>c.change==='new').length,1)
  assert.equal(compare(bad,clean).filter(c=>c.change==='fixed').length,1)
  assert.throws(()=>compare(clean,{...bad,plan:'different'}))
  run.errors.push({file:run.records[0].images[0].file,status:'stale'})
  assert.equal(decide(run).exit,2)
  run.errors.length=0
  run.records.shift()
  assert.ok(decide(run).counts.pending>0)
  run.records.push(run.records[0])
  assert.throws(()=>decide(run))
})

test('Q6 | independently reconstruct sealed precision, recall and stability',async()=>{
  const {readFile}=await import('node:fs/promises')
  const {digest}=await import('../skills/designweave/scripts/spec-model.mjs')
  const {pair}=await import('../benchmarks/qa/reserve.mjs')
  const read=async f=>JSON.parse(await readFile('benchmarks/qa/'+f+'.json','utf8'))
  const result=await read('results'),reserve=await read('reserve'),vision=await read('vision-results')
  assert.equal(result.lock.pairs,digest(reserve))
  assert.equal(result.lock.visual,vision.receipt)
  const hashes=[]
  for(const task of reserve.pairs)if(task[2]!=='VIS-01')for(const bad of [true,false])hashes.push(digest(pair(task,bad).files))
  assert.equal(result.lock.fixtures,digest(hashes))
  const rows=result.rows,truth=rows.filter(r=>r.bad)
  assert.deepEqual(result.rounds,Array(3).fill(digest(rows)))
  assert.equal(rows.length,48)
  assert.equal(truth.length,24)
  assert.equal(new Set(rows.map(r=>r.key)).size,48)
  assert.ok(rows.filter(r=>!r.bad).every(r=>r.exit===0))
  const positive=rows.filter(r=>r.result==='failed')
  const hit=positive.filter(r=>r.bad).length
  assert.equal(result.precision,hit/positive.length)
  assert.equal(result.recall,hit/truth.length)
  assert.ok(result.precision>=.90&&result.recall>=.90)
  assert.ok(truth.filter(r=>rules[r.rule].level==='P0').every(r=>r.exit===1&&r.result==='failed'))
  for(const k of Object.keys(weights)){
    const expected=truth.filter(r=>rules[r.rule].category===k)
    assert.equal(expected.length,2)
    assert.equal(result.categories[k].hits,expected.filter(r=>r.result==='failed').length)
  }
})
