import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {summarize,report} from '../benchmarks/auto-spec/report.mjs'

const read=async()=>JSON.parse(await readFile(new URL('../benchmarks/auto-spec/results.json',import.meta.url)))
test('AS9 | sealed observations reproduce their 48 decisions independently of row order',async()=>{
  const data=await read()
  const result=await report()
  const reordered=summarize({...data,rows:data.rows.slice().reverse()})
  assert.deepEqual(reordered.stats,result.stats)
  assert.deepEqual(reordered.rejected.sort(),result.rejected.slice().sort())
  assert.equal(data.rows.filter(r=>r.arm==='negative').length,12)
  assert.throws(()=>summarize({...data,rows:data.rows.slice(1)}))
  const copy=structuredClone(data)
  copy.rows[0].evidence=copy.rows[1].evidence
  assert.throws(()=>summarize(copy))
  const tampered=structuredClone(data)
  tampered.selection.hits--
  assert.throws(()=>summarize(tampered))
})
test('AS9 | an unverified screen, wrong phrase or unconfirmed judgment cannot certify a trial',async()=>{
  const data=await read()
  const row=data.rows.find(r=>r.checked&&r.result==='complete')
  assert.ok(row)
  const hash=row.requestSHA256
  row.requestSHA256='0'.repeat(64)
  assert.throws(()=>summarize(data))
  row.requestSHA256=hash
  row.printed=7
  assert.throws(()=>summarize(data))
  row.printed=8
  row.verdicts[0]='gap'
  assert.ok(summarize(data).rejected.includes(row.key))
  const negative=data.rows.find(r=>r.arm==='negative')
  negative.writes=1
  const result=summarize(data)
  assert.ok(!result.natural&&!result.explicit&&result.rejected.includes(negative.key))
})

test('AS9 | publication rates match the independent decisions and the archived evidence set',async()=>{
  const data=await read()
  const {stats}=await report()
  const page=await readFile(new URL('../docs/planning/auto-spec/roadmap.html',import.meta.url),'utf8')
  const notes=await readFile(new URL('../docs/research/20-auto-spec-evaluation.md',import.meta.url),'utf8')
  for(const [arm,{passed,total,observed}] of Object.entries(stats)){
    assert.equal(observed,total)
    assert.ok(page.includes('data-arm="'+arm+'">'+passed+'/'+total+'</strong>'))
  }
  for(const field of [data.skill,data.endSeal])assert.ok(notes.includes(field))
  const mutated=structuredClone(data)
  const trial=mutated.rows.find(row=>row.checked)
  trial.receipts=2
  assert.throws(()=>summarize(mutated))
  trial.receipts=1
  trial.verdicts=['pass','pass']
  trial.confirmed=true
  trial.fabrications=0
  trial.falsePasses=0
  assert.ok(!summarize(mutated).rejected.includes(trial.key))
  const starts=trial.candidates
  trial.candidates=5
  assert.ok(summarize(mutated).rejected.includes(trial.key))
  trial.candidates=starts
  trial.falsePasses=1
  assert.ok(summarize(mutated).rejected.includes(trial.key))
  const held=mutated.rows.find(row=>row.arm==='negative')
  held.candidates=1
  held.receipts=1
  assert.ok(summarize(mutated).rejected.includes(held.key))
})

test('AS9 | preserve both installed evaluations and reject substituted cohorts or packages',async()=>{
  const original=await read()
  const file=new URL('../benchmarks/auto-spec/recheck.json',import.meta.url)
  const newer=JSON.parse(await readFile(file))
  const latest=await report('1.93.1')
  assert.notEqual(original.skill,newer.skill)
  assert.notEqual(original.endSeal,newer.endSeal)
  assert.notEqual(original.answerSeal,newer.answerSeal)
  assert.notEqual(original.negativeSeal,newer.negativeSeal)
  assert.equal(original.selectionSeal,newer.selectionSeal)
  const overlap=new Set(original.rows.filter(r=>r.arm!=='negative').map(r=>r.inputSHA256))
  for(const r of newer.rows)if(r.arm!=='negative')assert.ok(!overlap.has(r.inputSHA256))
  for(const key of ['version','skill','endSeal','answerSeal','negativeSeal']){
    assert.throws(()=>summarize({...newer,[key]:original[key]}))
  }
  await assert.rejects(report('unknown'))
  for(const name of ['keyboardChecks','directionChecks','probes']){
    const partial=structuredClone(newer)
    const row=partial.rows.find(r=>r.checked)
    row[name].applicable++
    assert.throws(()=>summarize(partial))
  }
  const withoutEvidence=structuredClone(newer)
  const delivered=withoutEvidence.rows.find(r=>r.checked&&r.confirmed)
  delivered.readbacks=0
  assert.ok(summarize(withoutEvidence).rejected.includes(delivered.key))
  for(const file of ['README.md','README.zh-TW.md']){
    const summary=await readFile(new URL('../'+file,import.meta.url),'utf8')
    const line=summary.split('\n').find(t=>t.includes('docs/research/21-auto-spec-recheck.md'))
    assert.ok(line)
    for(const {passed,total} of Object.values(latest.stats))assert.ok(line.includes(passed+'/'+total))
  }
  const page=await readFile(new URL('../docs/planning/auto-spec/roadmap.html',import.meta.url),'utf8')
  const notes=await readFile(new URL('../docs/research/21-auto-spec-recheck.md',import.meta.url),'utf8')
  for(const [arm,{passed,total,observed}] of Object.entries(latest.stats)){
    assert.equal(observed,total)
    assert.ok(page.includes('data-recheck="'+arm+'">'+passed+'/'+total+'</strong>'))
  }
  for(const value of [newer.endSeal,newer.skill])assert.ok(notes.includes(value))
})
