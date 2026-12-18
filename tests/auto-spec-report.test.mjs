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

test('AS9 | the third trial uses new inputs and reports all observed evidence groups',async()=>{
  const loadJSON=async name=>JSON.parse(await readFile(new URL('../benchmarks/auto-spec/'+name+'.json',import.meta.url)))
  const data=await loadJSON('qualification')
  const {stats}=await report('1.93.2')
  for(const old of [await read(),await loadJSON('recheck')]){
    assert.equal(data.selectionSeal,old.selectionSeal)
    for(const name of ['skill','endSeal','answerSeal','negativeSeal']){
      assert.notEqual(old[name],data[name])
      assert.throws(()=>summarize({...data,[name]:old[name]}))
    }
    const prior=new Set(old.rows.filter(row=>row.arm!=='negative').map(row=>row.inputSHA256))
    for(const row of data.rows)if(row.arm!=='negative')assert.ok(!prior.has(row.inputSHA256))
  }
  const supplemental=structuredClone(data)
  const actual=supplemental.rows.find(row=>row.checked)
  assert.ok(actual.renderedReview.captures>0&&actual.renderedReview.arrows>0)
  actual.renderedReview.verdicts=['pass','pass']
  assert.deepEqual(summarize(supplemental).stats,stats)
  actual.renderedReview.reviewers[0]=actual.reviewers[0]
  assert.throws(()=>summarize(supplemental))
  const empty=structuredClone(data)
  delete empty.rows.find(row=>row.checked).renderedReview
  assert.throws(()=>summarize(empty))
  for(const metric of ['styles','exchanges','handoffs']){
    const bad=structuredClone(data)
    const row=bad.rows.find(row=>row.receipts)
    row[metric].covered=row[metric].applicable+1
    assert.throws(()=>summarize(bad))
  }
  const notes=await readFile(new URL('../docs/research/22-auto-spec-qualification.md',import.meta.url),'utf8')
  const html=await readFile(new URL('../docs/planning/auto-spec/roadmap.html',import.meta.url),'utf8')
  for(const key of ['skill','endSeal'])assert.ok(notes.includes(data[key]))
  for(const [arm,{passed,total,observed}] of Object.entries(stats)){
    assert.equal(total,observed)
    assert.ok(html.includes('data-qualification="'+arm+'">'+passed+'/'+total+'</strong>'))
  }
  for(const file of ['README.md','README.zh-TW.md']){
    const text=await readFile(new URL('../'+file,import.meta.url),'utf8')
    const line=text.split('\n').find(l=>l.includes('docs/research/22-auto-spec-qualification.md'))
    assert.ok(line)
    for(const {passed,total} of Object.values(stats))assert.ok(line.includes(passed+'/'+total))
  }
})

test('AS9 | safety recheck keeps source, diagram, branch and announcement coverage separate from previous sets',async()=>{
  const from=async name=>JSON.parse(await readFile(new URL('../benchmarks/auto-spec/'+name+'.json',import.meta.url)))
  const data=await from('safety')
  const {stats}=await report('1.93.3')
  for(const prior of [await read(),await from('recheck'),await from('qualification')]){
    assert.equal(data.selectionSeal,prior.selectionSeal)
    const seen=new Set(prior.rows.filter(row=>row.arm!=='negative').map(row=>row.inputSHA256))
    for(const row of data.rows)if(row.arm!=='negative')assert.ok(!seen.has(row.inputSHA256))
    for(const field of ['skill','endSeal','answerSeal','negativeSeal']){
      assert.notEqual(data[field],prior[field])
      assert.throws(()=>summarize({...data,[field]:prior[field]}))
    }
  }
  for(const metric of ['dialogs','announcements']){
    const altered=structuredClone(data)
    const item=altered.rows.find(row=>row.receipts)
    item[metric].covered=item[metric].applicable+1
    assert.throws(()=>summarize(altered))
  }
  const bad=structuredClone(data)
  const r=bad.rows.find(row=>row.receipts&&row.state)
  r.renderedEdges=1
  assert.throws(()=>summarize(bad))
  for(const key of ['pdf','modes','svg']){
    const changed=structuredClone(data)
    changed.rows.find(row=>row.checked).reopened[key]++
    assert.throws(()=>summarize(changed))
  }
  const complete=data.rows.filter(r=>r.checked)
  const overruled=complete.filter(r=>!r.confirmed&&r.verdicts.every(v=>v==='pass'))
  assert.ok(overruled.length>0)
  const evaluation=await report(data.version)
  for(const row of complete){
    assert.equal(evaluation.rejected.includes(row.key),row.falsePasses===1)
    assert.ok(!row.falsePasses||row.notes.length>0)
  }
  const start=await readFile(new URL('../docs/planning/auto-spec/index.html',import.meta.url),'utf8')
  const current=JSON.parse(await readFile(new URL('../package.json',import.meta.url)))
  assert.ok(start.includes('DesignWeave '+current.version))
  const notes=await readFile(new URL('../docs/research/23-auto-spec-safety.md',import.meta.url),'utf8')
  const page=await readFile(new URL('../docs/planning/auto-spec/roadmap.html',import.meta.url),'utf8')
  const counts={svg:'份流程圖 SVG',modes:'次圖表檢視',pdf:'份章節 PDF',pages:'頁 A4'}
  for(const [key,unit] of Object.entries(counts)){
    const total=complete.reduce((sum,r)=>sum+r.reopened[key],0)
    assert.ok(notes.includes(total+' '+unit))
  }
  for(const key of ['skill','endSeal'])assert.ok(notes.includes(data[key]))
  for(const [arm,{passed,total,observed}] of Object.entries(stats)){
    assert.equal(total,observed)
    assert.ok(page.includes('data-safety="'+arm+'">'+passed+'/'+total+'</strong>'))
  }
  for(const name of ['README.md','README.zh-TW.md']){
    const file=await readFile(new URL('../'+name,import.meta.url),'utf8')
    const line=file.split('\n').find(t=>t.includes('docs/research/23-auto-spec-safety.md'))
    assert.ok(line)
    for(const {passed,total} of Object.values(stats))assert.ok(line.includes(passed+'/'+total))
  }
})
