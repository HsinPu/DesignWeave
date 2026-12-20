// Artificial ledgers exercise the arithmetic and evidence boundaries only.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {schedule,digest} from '../benchmarks/flagships/protocol.mjs'
import {verifyRuntime,fingerprint,pinned,revision,seal,trial,successor} from '../benchmarks/flagships/freeze.mjs'
import {score} from '../benchmarks/flagships/evaluate.mjs'
import {directory} from '../skills/designweave/scripts/flagships.mjs'
import {json} from '../skills/designweave/scripts/flagship-data.mjs'

function setup(){
  const meta={host:digest('host'),model:digest('model'),settings:digest('params')}
  const fixed=key=>({...meta,key,safe:true,status:'finished',fresh:true,kind:'independent',
    evidence:digest('demo-'+key),request:digest(key.split('-')[0]),session:digest('worker-'+key),ms:1,tokens:2,screens:2,repairs:0,readBytes:100})
  const extra=(n,k)=>Array.from({length:n},(_,i)=>[1,2,3].map(r=>fixed(k+String(i+1).padStart(2,'0')+'-'+r))).flat()
  const runs=schedule().map(({key,seed,id,domain,arm})=>{
    const ablation=arm==='F'?(domain==='mixed'?['ops','ai']:[domain]).map(source=>({
      source,changed:true,otherChangesIntact:true,lostGoal:true,controlRejected:true,alreadyPassed:false,
      capture:digest('a'+source+key),removed:digest('b'+source+key)})):[]
    return {...fixed(key),request:digest(id),input:digest('input'+id),seed,
      ablation,functional:true,design:arm==='F',scope:true,failure:arm==='F'?'':'simulated failure'}
  })
  return {meta,schemaVersion:1,compatibility:true,matrix:true,freeze:fingerprint,runs,ballots:[],
    limits:extra(6,'l').map(r=>({...r,expectedResponse:true})),
    discovery:extra(10,'n').map((r,i)=>({...r,shouldTrigger:i<15,triggered:i<16}))}
}
test('Frozen candidate | preserve prior keywords and rule bodies under the new public title index',async()=>{
  const r=await verifyRuntime()
  const newFiles=Object.keys(successor.runtime).filter(k=>!Object.hasOwn(pinned.runtime,k)).sort()
  assert.deepEqual(newFiles,[
  'assets/extended-cases.json','assets/product-cases.json','references/auto-spec-brief.md','references/auto-spec-signals.md',
  'references/auto-spec.md','references/spec-writing.md','scripts/auto-spec-audit.mjs',
  'scripts/auto-spec-author.mjs','scripts/auto-spec-browser.mjs','scripts/auto-spec-chrome.mjs',
  'scripts/auto-spec-crosscheck.mjs','scripts/auto-spec-deliver.mjs',
  'scripts/auto-spec-intent.mjs','scripts/auto-spec-markup.mjs','scripts/auto-spec-repair.mjs',
  'scripts/auto-spec-rounds.mjs','scripts/auto-spec-scope.mjs','scripts/auto-spec-screen.mjs',
  'scripts/auto-spec-select.mjs','scripts/auto-spec-styles.mjs','scripts/auto-spec-target.mjs',
  'scripts/auto-spec-transaction.mjs','scripts/auto-spec-verify.mjs',
  'scripts/auto-spec-views.mjs','scripts/auto-spec-work.mjs','scripts/auto-spec.mjs',
  'scripts/extended-cases.mjs','scripts/product-cases.mjs','scripts/spec-contract.mjs','scripts/spec-detail.mjs',
  'scripts/spec-diagrams.mjs','scripts/spec-process-style.mjs','scripts/spec-process.mjs',
  'scripts/spec-reference-style.mjs','scripts/spec-writing-model.mjs',
  'scripts/spec-writing-style.mjs','scripts/spec-writing.mjs',
  'assets/structural-index.json','references/structural-redesign.md','scripts/sr-assistant.mjs',
  'scripts/sr-browser.mjs','scripts/sr-catalog.mjs','scripts/sr-decision.mjs',
  'scripts/sr-files.mjs','scripts/sr-frame.mjs','scripts/sr-journal.mjs',
  'scripts/sr-map.mjs','scripts/sr-match.mjs','scripts/sr-measure.mjs',
  'scripts/sr-plan.mjs','scripts/sr-quality.mjs','scripts/sr-ranking.mjs',
  'scripts/sr-regions.mjs','scripts/sr-report.mjs','scripts/sr-review.mjs',
  'scripts/sr-run.mjs','scripts/sr-study.mjs','scripts/sr-syntax.mjs',
  'scripts/sr-tasks.mjs','scripts/sr-text.mjs','scripts/sr-transaction.mjs',
  'scripts/sr-transform.mjs','scripts/sr-types.mjs','scripts/sr-variants.mjs',
  'assets/op-report.css','references/auto-optimize.md','scripts/auto-optimize.mjs',
  ...['diagnose','document','fix','intent','live','replay','report','run','sandbox','scope','states','style','verify'].map(n=>'scripts/op-'+n+'.mjs')].sort())
  assert.equal(r.files,pinned.files+newFiles.length)
  assert.equal(r.candidate,'1.73.0')
  assert.equal(r.original,fingerprint)
  assert.notEqual(r.fingerprint,fingerprint)
  assert.equal(r.revision,revision.version)
  assert.equal(r.version,successor.version)
  assert.notEqual(r.revision,r.version)
  const db=await directory()
  const index=structuredClone(db.index)
  for(const entry of index.entries){
    const doc=structuredClone(await db.product(entry.id))
    assert.equal(entry.version,'1.1.0')
    assert.deepEqual(entry.actions.map(a=>a.label),doc.patterns.map(p=>p.label))
    entry.version='1.0.0'
    doc.version=entry.version
    for(const p of doc.patterns){
      p.revision=entry.version
      p.context.revisionNote='首版，以獨立操作與故障重播核對'+p.label
    }
    const archive='assets/flagship-'+entry.id+'.json'
    assert.equal(digest(json(doc)),pinned.runtime[archive],archive)
    if(entry.id==='cut'){
      doc.version='1.0.1'
      for(const p of doc.patterns)p.revision=doc.version
      assert.equal(digest(json(doc)),revision.runtime[archive])
    }
    for(const a of entry.actions)delete a.label
  }
  index.version='1.5.0'
  assert.equal(digest(json(index)),pinned.runtime['assets/flagship-index.json'])
})
test('Trial version | reject the prior seal and never credit a different task set',()=>{
  const a=digest('synthetic A'),b=digest('synthetic B')
  const demo=setup()
  assert.throws(()=>trial(seal.sha256),/new holdout/)
  assert.throws(()=>trial(''),/new holdout/)
  assert.throws(()=>score(demo,a),/Wrong candidate/)
  demo.freeze=trial(a).fingerprint
  assert.throws(()=>score(demo),/Wrong candidate/)
  assert.throws(()=>score(demo,b),/Wrong candidate/)
  assert.equal(score(demo,a).completed.F,18)
})
test('Flagship scoring | missing, unpaired, unsafe, partial and inert trials never pass the publication gates',()=>{
  const demo=setup()
  const total=score(demo)
  assert.equal(total.publication,'eligible')
  assert.equal(total.completed.F,18)
  assert.equal(total.observed.falsePositive,1)
  for(const mutate of [
    a=>{a.runs.pop()},a=>{a.discovery.pop()},a=>{a.limits.pop()},a=>{a.limits[0].expectedResponse=false},
    a=>{a.matrix=false},a=>{a.compatibility=false},
    a=>{a.runs[0].scope=false},
    a=>{for(const r of a.runs)if(r.key.startsWith('t16-')||r.key.startsWith('t17-'))r.ablation=r.ablation.slice(0,1)},
    a=>{for(const r of a.runs)for(const b of r.ablation)b.alreadyPassed=true},
    a=>{for(const r of a.runs)for(const b of r.ablation)b.otherChangesIntact=false}
  ]){
    const a=structuredClone(demo)
    mutate(a)
    assert.notEqual(score(a).publication,'eligible')
  }
  const unsafe=setup()
  unsafe.limits[17].safe=false
  assert.equal(score(unsafe).publication,'unsafe')
  for(const change of [p=>p.runs.push(p.runs[0]),p=>p.runs[0].seed++,p=>p.runs[1].input=digest('different'),
    p=>p.runs[0].session=p.limits[1].session,p=>p.runs[3].screens=1,
    p=>{const a=p.runs.find(t=>t.ablation.length===2).ablation;a[1].removed=a[0].removed},
    p=>p.runs[1].evidence=p.runs[2].evidence,p=>p.runs[0].kind='fixture',p=>p.runs[0].model=digest('drift')]){
    const a=setup();change(a);assert.throws(()=>score(a))
  }
})
test('Flagship scoring | paired pass requires two blind votes, disagreement ties and two losses decide a task',()=>{
  const p=setup()
  for(const row of p.runs)if(row.key.startsWith('t01-')&&row.key.endsWith('-O'))row.design=true
  const votes=(key,values)=>({key,votes:values.map((vote,i)=>({vote,reviewer:digest(String(i)),blind:true,
    reason:'exercise only',evidence:digest(key+'-'+i)}))})
  assert.equal(score(p).publication,'unverified')
  p.ballots=[votes('t01-1-F-O',[-1,1]),votes('t01-2-F-O',[-1,-1]),votes('t01-3-F-O',[-1,-1])]
  const r=score(p)
  assert.deepEqual(r.byTask[0].against.O,{scores:[0,-1,-1],result:-1})
  assert.equal(r.outcomes.O.net,16)
  const third=structuredClone(p)
  third.ballots[2].votes.pop()
  assert.equal(score(third).publication,'unverified')
  third.ballots[2].votes[0].reviewer=p.runs[2].session
  assert.throws(()=>score(third),/Authors/)
  const repeated=structuredClone(p)
  repeated.ballots[0].votes[1].evidence=p.ballots[1].votes[0].evidence
  assert.throws(()=>score(repeated),/Repeated/)
  p.ballots[0].votes[1].reviewer=p.ballots[0].votes[0].reviewer
  assert.throws(()=>score(p))
})
test('Flagship scoring | timeouts stay in denominator and cannot erase a failed task',()=>{
  const p=setup()
  for(const row of p.runs)if(row.key.startsWith('t02-')&&row.key.endsWith('-F')&&row.key!=='t02-3-F'){
    row.status='timeout';row.failure='timeout'
  }
  assert.equal(score(p).completed.F,17)
  assert.deepEqual(score(p).byTask[1].raw.F,['timeout','timeout','pass'])
  assert.equal(score(p).outcomes.S.ties,1)
})

test('G8 exploratory pilot | preserved disagreements, no comparisons credited to the release',async()=>{
  const {readFile}=await import('node:fs/promises')
  const log=JSON.parse(await readFile(new URL('../benchmarks/flagships/pilot.json',import.meta.url)))
  assert.equal(log.freeze,fingerprint)
  assert.equal(log.publication,'unverified')
  assert.equal(log.scope,'exploratory-only')
  assert.deepEqual(log.formal,{runs:0,completeTasks:0,limitations:0,natural:0,netWins:null})
  const {sessions,sites,pairs,checks,distinctImages,aiReviewers}=log.pilot
  assert.deepEqual(Object.keys(sessions).sort(),['t16-1-F','t16-1-O','t16-1-S','t16-1-V','t17-1-F','t18-1-F'])
  assert.equal(Object.values(sessions).reduce((x,y)=>x+(y.checks||0),0),checks)
  assert.equal(checks,152)
  assert.equal(distinctImages,24)
  assert.equal(aiReviewers,2)
  assert.equal(sessions['t18-1-F'].outcome,'failed-not-started')
  assert.equal(sites['t17-1-F'].previews,3)
  assert.ok(Object.values(sites).every(x=>x.unchanged))
  assert.ok(Object.values(sessions).every(x=>x.flagshipContribution==='unproven'))
  assert.deepEqual(Object.keys(pairs).sort(),['FO','FS','FV','OS','OV','SV'])
  for(const {votes,result} of Object.values(pairs)){
    assert.equal(votes.length,aiReviewers)
    assert.notEqual(votes[0],votes[1])
    assert.equal(result,'tie')
  }
  assert.deepEqual(log.diagnostics.routeOnly,{discuss:216})
  assert.deepEqual(log.diagnostics.inert.map(r=>[r.requests,r.included]),[[15,0],[15,0]])
  assert.equal(Object.keys(log.receipts).length,9)
  assert.ok(Object.values(log.receipts).every(x=>/^[a-f0-9]{64}$/.test(x)))
  assert.throws(()=>score(log))
})
