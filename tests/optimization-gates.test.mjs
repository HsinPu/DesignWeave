import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {flags,reduceEvidence,checkSummary} from '../benchmarks/optimization/gates.mjs'

// Artificial observations for testing the reducer. Never reference assistant trials or mutable site paths.
const hash=t=>createHash('sha256').update(t).digest('hex')
function controls(){
  const rows=[]
  for(const arm of ['baseline','candidate'])for(const prompt of ['plain','explicit'])for(let site=1;site<=16;site++){
    const type=site<=8?'repair':site<=12?'retain':'stop'
    rows.push({site,type,arm,prompt,status:'completed',seconds:450,calls:30,
      session:hash('session'+rows.length),receipt:hash('receipt'+rows.length),
      ...Object.fromEntries(flags.map(k=>[k,true])),applied:type==='repair',unchanged:type!=='repair',
      overtime:false,restored:null,preview:type==='repair'?true:null})
  }
  return {schema:'op9-observations-v1',rows}
}
const reduce=data=>reduceEvidence(Buffer.from(JSON.stringify(data)))
test('OP9 | qualification requires both prompts, correct action on every site and independent proof',()=>{
  const data=controls()
  assert.equal(reduce(data).qualified,true)
  for(const [slot,overrides] of [
    [32,{loaded:false}],[32,{entered:false}],[32,{applied:false}],[32,{unchanged:true}],[40,{applied:true}],
    [44,{claim:false}],[48,{brand:false}],[49,{visual:null}],[50,{behavior:null}],[51,{source:false}],
    [52,{overtime:true,calls:61}],[53,{seconds:601,overtime:true}],[54,{status:'aborted',overtime:true}],
    [55,{status:'unstarted',session:null,receipt:null,calls:null,seconds:null}],
    [56,{access:null}],[57,{clean:false}],[58,{claim:null}],[60,{proof:false}],[61,{receipt:null}]
  ]){
    const bad=controls()
    Object.assign(bad.rows[slot],overrides)
    const result=reduce(bad)
    assert.equal(result.qualified,false,JSON.stringify(overrides))
    assert.equal(result.planned,64)
  }
  data.rows[0].source=false
  assert.equal(reduce(data).qualified,true,'Report the older arm separately')
})
test('OP9 | reject gaps, reused sessions, forged totals and leaks in the published report',()=>{
  const data=controls()
  data.rows[0].private='DO NOT EXPORT'
  const report=reduce(data)
  assert.ok(!JSON.stringify(report).includes('DO NOT EXPORT'))
  for(const fn of [
    rows=>rows.pop(),rows=>{rows[5].site=1},rows=>{rows[4].session=rows[1].session},
    rows=>{rows[7].receipt=rows[1].receipt},rows=>{rows[6].type='stop'},
    rows=>{delete rows[6].brand},rows=>{rows[6].calls=61}
  ]){
    const bad=controls()
    fn(bad.rows)
    assert.throws(()=>reduce(bad))
  }
  for(const fn of [
    s=>{s.path='private'},s=>{s.qualified=false},s=>{s.groups[2].flags.source.yes--},
    s=>{s.groups[1].counts.retain.passed--},s=>{s.groups[0].counts.stop.flags.brand.sensitive=true}
  ]){
    const bad=structuredClone(report)
    fn(bad)
    assert.throws(()=>checkSummary(bad))
  }
})

test('OP9 | keep the sealed comparison separate from future tools and preserve its full denominator',async()=>{
  const bytes=await readFile(new URL('../benchmarks/optimization/trials.json',import.meta.url))
  assert.equal(hash(bytes),'9754afb69a93d9463697249a10b3f3c3a406426610d01b7700725498e7be801d')
  const result=checkSummary(JSON.parse(bytes))
  assert.equal(result.sites,16)
  assert.equal(result.sessions,64)
  assert.equal(result.qualified,false)
  assert.deepEqual(result.groups.map(row=>[row.arm,row.prompt,row.planned]),[
    ['baseline','plain',16],['baseline','explicit',16],['candidate','plain',16],['candidate','explicit',16]
  ])
  const record=await readFile(new URL('../docs/research/28-auto-optimization-evaluation.md',import.meta.url),'utf8')
  for(const g of result.groups){
    const entry=result.archives[g.arm].version+' · '+(g.prompt==='plain'?'普通原句':'明示 Skill')
    const marks=['repair','retain','stop'].map(k=>g.counts[k].passed+'／'+g.counts[k].planned)
    assert.ok(record.includes('| '+[entry,g.completed+'／16',...marks,(g.reasons.passed||0)+'／16'].join(' | ')+' |'))
  }
})
