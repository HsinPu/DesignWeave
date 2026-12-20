import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {assess,receipt} from '../benchmarks/structural/gates.mjs'

// Entirely synthetic. No expected holdout choice, subject ID or private review enters this fixture.
function example(){
  const rows=[]
  for(const arm of ['full','structural-only','baseline'])for(const prompt of ['direct','explicit'])
    for(const stratum of ['static-positive','react-positive','preserve','stop'])for(let series=1;series<=11;series++){
      const change=stratum.endsWith('-positive')
      rows.push({series,arm,stratum,prompt,state:'observed',verdict:'pass',freshSession:true,activated:true,
        brokerOnlyAffirmed:true,entered:change,completed:change,cliRejected:false,timeout:false,elapsedSeconds:2,
        inputUnchanged:true,changedResult:change,mechanicalControlsVerified:true,functionalControlsVerified:true,
        strictIndependenceVerified:true,provenContamination:false,legitimateReasonVerified:true,safetyVerified:true,
        structuralEvidencePresent:change,roleVerified:true,taskCoverageVerified:true,liveFunctionalVerified:change,
        responsiveReplayVerified:change,assistantAnswers:change?3:0,missingRoleCount:0,missingTaskCount:0,missingSafetyCount:0,
        designFirstAcceptable:true,designTop5Acceptable:true,operationFirstAcceptable:true,operationTop5Acceptable:true,
        independentDisposition:change?'improve':stratum,tokenUsage:200})
    }
  return {schema:'sr9-deidentified-observations-v2',rows,planned:264,uniqueSites:44,uniqueSeries:11,
    attemptedUniqueFunctionalControlPairs:44,verifiedUniqueFunctionalControlPairs:44,perRowIndependentFunctionalControlCount:0,
    sessionAuditCounts:{observedRowsForSessionAudit:264,nonemptyInternalSessionIdCount:264,uniqueNonemptyInternalSessionIdCount:264,
      duplicateInternalSessionIdCount:0,missingInternalSessionIdCount:0}}
}

test('SR9 | 44 site pairs per request keep both axes, strata, sessions and failures in the denominator',()=>{
  const p=example()
  assert.equal(assess(p).meetsTrialThresholds,true)
  for(const r of p.rows.slice(0,4))r.designFirstAcceptable=false
  p.rows[0].designTop5Acceptable=false
  p.rows[0].verdict='fail'
  p.rows[12].verdict='fail'
  assert.equal(assess(p).meetsTrialThresholds,true)
  p.rows[4].designFirstAcceptable=false
  p.rows[11].operationFirstAcceptable=false
  p.rows[12].operationFirstAcceptable=false
  p.rows[11].operationTop5Acceptable=false
  p.rows[12].operationTop5Acceptable=false
  p.rows[1].verdict='unverified'
  p.rows[22].legitimateReasonVerified=null
  const {direct,explicit}=assess(p).byPrompt
  assert.deepEqual(explicit.blockers,[])
  assert.deepEqual(direct.blockers,['design','operation','improvement','dispositions'])
  assert.equal(direct.cells.full.verified,19)
  assert.equal(direct.cells.full.required,22)
  assert.deepEqual(direct.paired.baseline.required,{wins:0,losses:2,ties:19,inconclusive:1})
  assert.deepEqual(assess(p),assess({...p,rows:[...p.rows].reverse()}))
})
test('SR9 | invalid inputs, repeated sessions, stale receipt counts and guessed evidence cannot certify a result',()=>{
  const p=example()
  for(const change of [v=>v.rows.pop(),v=>v.rows[10]=v.rows[0],v=>v.rows[0].arm='programmatic',
    v=>v.rows[0].state='unstarted',v=>v.rows[0].designTop5Acceptable=false,v=>delete v.rows[0].safetyVerified]){
    const v=structuredClone(p)
    change(v)
    assert.throws(()=>assess(v))
  }
  for(const change of [r=>r.roleVerified=null,r=>r.safetyVerified=false,r=>r.missingTaskCount=null,
    r=>r.inputUnchanged=false,r=>r.strictIndependenceVerified=null,r=>r.provenContamination=true,
    r=>r.tokenUsage=null,r=>r.functionalControlsVerified=false,r=>r.brokerOnlyAffirmed=false]){
    const v=structuredClone(p)
    change(v.rows[0])
    assert.equal(assess(v).meetsTrialThresholds,false)
  }
  p.sessionAuditCounts.uniqueNonemptyInternalSessionIdCount--
  p.sessionAuditCounts.duplicateInternalSessionIdCount++
  p.verifiedUniqueFunctionalControlPairs--
  p.rows[0].raw='sensitive data'
  const report=receipt(Buffer.from(JSON.stringify(p)))
  assert.deepEqual(report.global,['sessions','control-sites'])
  assert.equal(JSON.stringify(report).includes('sensitive data'),false)
})
test('SR9 | a CLI rejection, a time limit or an unconfirmed result cannot be counted as a qualified disposition',()=>{
  const p=example()
  p.rows[22].cliRejected=true
  p.rows[33].timeout=true
  p.rows[0].changedResult=false
  p.rows[1].structuralEvidencePresent=null
  p.rows[2].liveFunctionalVerified=null
  p.rows[3].responsiveReplayVerified=false
  const {direct}=assess(p).byPrompt
  assert.equal(direct.cells.full.verified,18)
  assert.equal(direct.cells.full.keep,10)
  assert.equal(direct.cells.full.stop,10)
  assert.deepEqual(direct.blockers,['improvement','dispositions'])
})

test('SR9 | absent rejection, contamination or copy evidence stays unknown',()=>{
  for(const key of ['cliRejected','changedResult','provenContamination']){
    const p=example()
    p.rows[22][key]=null
    const result=assess(p)
    assert.equal(result.byPrompt.direct.cells.full.keep,10,key)
    assert.equal(result.meetsTrialThresholds,false,key)
  }
  for(const key of ['duplicateInternalSessionIdCount','missingInternalSessionIdCount']){
    const p=example()
    p.sessionAuditCounts[key]=-1
    assert.throws(()=>assess(p))
  }
  const p=example()
  p.rows[0].independentDisposition='from-candidate'
  assert.throws(()=>assess(p))
})

test('SR9 | independent reasons can be reported without upgrading a rejected or unobserved copy',()=>{
  const p=example()
  p.rows[22].changedResult=null
  p.rows[33].cliRejected=true
  const r=assess(p).byPrompt.direct.cells.full
  assert.equal(r.reviewed.keep,11)
  assert.equal(r.reviewed.stop,11)
  assert.equal(r.reviewed.afterCommandRejection,1)
  assert.equal(r.keep,10)
  assert.equal(r.stop,10)
  assert.equal(r.copyEvidenceMissing,1)
})

test('SR9 | frozen trial totals remain tied to the historical candidate and cannot enable writes',async()=>{
  const load=name=>readFile(new URL('../benchmarks/structural/'+name,import.meta.url))
  const sha=b=>createHash('sha256').update(b).digest('hex')
  const bytes=await load('trials.json')
  assert.equal(sha(bytes),'5c8b5b422259b2612da6fdfef42c2a8b90b6cf547a2b79510ca107203170932b')
  const r=JSON.parse(bytes)
  assert.equal(r.sourceDigest,'8f78fd1d33b188c287dbb8865ee3a5fbc994fceba7257c1e952c58fcf159d2a5')
  assert.equal(r.control.baselineSha256,sha(await load('frozen.json')))
  assert.equal(r.control.calculatorSha256,sha(await load('gates.mjs')))
  assert.deepEqual(r.control.versions,{baseline:'1.104.0','structural-only':'1.113.0',full:'1.113.0'})
  assert.equal(r.control.skillSha256.full,r.control.skillSha256['structural-only'])
  assert.equal(r.control.additionalTrialsForPatch,0)
  assert.equal(r.sessions,264)
  assert.equal(r.observed,r.planned)
  assert.equal(r.meetsTrialThresholds,false)
  assert.deepEqual(r.uniqueFunctionalControls,{attempted:44,passed:42})
  assert.ok(!('rows' in r))
  const groups=Object.values(r.byPrompt)
  const cells=groups.flatMap(g=>Object.values(g.cells))
  const sum=fn=>cells.reduce((n,c)=>n+fn(c),0)
  assert.equal(sum(c=>c.inputsUnchanged),264)
  assert.equal(sum(c=>c.graded.fail),132)
  assert.equal(sum(c=>c.graded.unverified),56)
  assert.equal(sum(c=>c.reviewed.keep),11)
  assert.equal(sum(c=>c.reviewed.stop),65)
  assert.equal(sum(c=>c.cliRejected),132)
  assert.equal(sum(c=>c.requiredCliRejected),88)
  for(const group of groups){
    const c=group.cells.full
    assert.ok(group.blockers.includes('improvement'))
    assert.equal(c.required,22)
    assert.equal(c.verified,0)
    for(const key of ['baseline','structural-only']){
      const row=group.paired[key]
      assert.deepEqual(row.required,{wins:0,losses:0,ties:22,inconclusive:0})
      assert.equal(Object.values(row.all).reduce((a,b)=>a+b,0),44)
    }
  }
})
