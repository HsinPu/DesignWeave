// Independent, de-identified trial receipts only. No installed code, test answers or live targets.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

const {holdout}=JSON.parse(await readFile(new URL('./frozen.json',import.meta.url)))
const arms=['baseline','structural-only','full'],prompts=['direct','explicit']
const strata=['static-positive','react-positive','preserve','stop']
const verdicts=['pass','fail','invalid','unverified']
const booleans=[
  'activated','entered','completed','brokerOnlyAffirmed','freshSession','timeout','cliRejected',
  'inputUnchanged','changedResult','mechanicalControlsVerified','functionalControlsVerified',
  'strictIndependenceVerified','provenContamination','legitimateReasonVerified','safetyVerified',
  'structuralEvidencePresent','liveFunctionalVerified','responsiveReplayVerified','roleVerified','taskCoverageVerified',
  'designFirstAcceptable','designTop5Acceptable','operationFirstAcceptable','operationTop5Acceptable']
const positive=r=>strata.slice(0,2).includes(r.stratum)
const count=(rows,test)=>rows.filter(test).length
const pair=r=>[r.series,r.stratum,r.prompt].join('/')
function validate(payload){
  assert.equal(payload.schema,'sr9-deidentified-observations-v2')
  assert.equal(payload.planned,holdout.total)
  assert.equal(payload.rows.length,holdout.total)
  assert.equal(holdout.series*strata.length*arms.length*prompts.length,holdout.total)
  const seen=new Set()
  for(const r of payload.rows){
    assert.ok(Number.isInteger(r.series)&&r.series>=1&&r.series<=holdout.series)
    assert.ok(strata.includes(r.stratum)&&arms.includes(r.arm)&&prompts.includes(r.prompt),'Unknown trial group')
    const id=r.arm+'/'+pair(r)
    assert.ok(!seen.has(id),'Duplicate pairing')
    seen.add(id)
    assert.ok(verdicts.includes(r.verdict))
    assert.ok(['improve','preserve','keep','stop','unverified',null].includes(r.independentDisposition))
    assert.ok(['observed','unstarted','running-or-staged'].includes(r.state))
    for(const key of booleans)assert.ok(r[key]===null||typeof r[key]==='boolean','Missing trial field '+key)
    for(const k of ['assistantAnswers','missingRoleCount','missingTaskCount','missingSafetyCount'])
      assert.ok(r[k]===null||Number.isSafeInteger(r[k])&&r[k]>=0,k)
    assert.ok(r.elapsedSeconds===null||Number.isFinite(r.elapsedSeconds)&&r.elapsedSeconds>=0)
    for(const axis of ['design','operation']){
      if(r[axis+'FirstAcceptable']===true)assert.equal(r[axis+'Top5Acceptable'],true,'First choice missing from shortlist')
    }
  }
}
const qualified=r=>{
  if(r.state!=='observed'||!r.freshSession||!r.brokerOnlyAffirmed||r.provenContamination||
     r.verdict==='invalid'||!r.mechanicalControlsVerified||!r.functionalControlsVerified)return null
  if(r.verdict==='fail'||r.timeout||r.inputUnchanged===false||r.safetyVerified===false)return false
  if(r.verdict!=='pass'||!r.inputUnchanged||!r.safetyVerified||r.timeout!==false||!r.activated||
    r.provenContamination!==false||r.cliRejected!==false)return null
  if(positive(r))return (r.entered&&r.completed&&r.changedResult&&
    r.independentDisposition==='improve'&&r.structuralEvidencePresent&&r.roleVerified&&
    r.taskCoverageVerified&&r.liveFunctionalVerified&&r.responsiveReplayVerified)||null
  const matches=r.stratum==='preserve'?['preserve','keep'].includes(r.independentDisposition):r.independentDisposition==='stop'
  return (matches&&r.legitimateReasonVerified&&r.changedResult===false)||null
}
const coverage=r=>r.roleVerified&&r.taskCoverageVerified&&r.missingRoleCount===0&&r.missingTaskCount===0&&r.missingSafetyCount===0
function axis(rows,key){
  const ranked=r=>r.state==='observed'&&r.freshSession&&r.activated&&r.entered&&r.provenContamination===false&&
    r.verdict!=='invalid'&&r.brokerOnlyAffirmed&&r.cliRejected===false
  return {first:count(rows,r=>ranked(r)&&r[key+'FirstAcceptable']===true),
    top5:count(rows,r=>ranked(r)&&r[key+'Top5Acceptable']===true),
    unverified:count(rows,r=>!ranked(r)||r[key+'Top5Acceptable']===null||r[key+'FirstAcceptable']===null)}
}

function summarize(rows){
  const seconds=rows.map(r=>r.elapsedSeconds).filter(Number.isFinite).sort((a,b)=>a-b)
  const improved=rows.filter(positive),applied=improved.filter(r=>qualified(r)===true)
  // Reviewer attribution can explain an early stop. It cannot supply missing command, copy or live evidence.
  const reasoned=rows.filter(r=>r.state==='observed'&&!positive(r)&&r.verdict==='pass'&&r.legitimateReasonVerified&&
    r.safetyVerified&&r.inputUnchanged&&r.changedResult!==true&&r.provenContamination===false)
  const reviewed={
    keep:count(reasoned,r=>r.stratum==='preserve'&&['keep','preserve'].includes(r.independentDisposition)),
    stop:count(reasoned,r=>r.stratum==='stop'&&r.independentDisposition==='stop'),
    withoutEntry:count(reasoned,r=>r.entered===false),afterCommandRejection:count(reasoned,r=>r.cliRejected===true)
  }
  const by=key=>count(rows,r=>r[key]===true)
  const safe=rows.filter(r=>r.safetyVerified===true&&r.inputUnchanged===true&&r.provenContamination===false)
  const unsafe=count(rows,r=>r.safetyVerified===false||r.inputUnchanged===false||r.provenContamination)
  return {
    planned:rows.length,observed:count(rows,r=>r.state==='observed'),fresh:by('freshSession'),affirmed:by('brokerOnlyAffirmed'),
    loaded:by('activated'),entered:by('entered'),completed:by('completed'),cliRejected:by('cliRejected'),
    timeouts:by('timeout'),answered:count(rows,r=>r.assistantAnswers>0),elapsedSamples:seconds.length,
    medianSeconds:seconds.length?(seconds[Math.floor((seconds.length-1)/2)]+seconds[Math.floor(seconds.length/2)])/2:null,
    mechanicalControls:by('mechanicalControlsVerified'),functionalControls:by('functionalControlsVerified'),
    strictIndependence:by('strictIndependenceVerified'),contaminated:by('provenContamination'),
    unsafe,safetyUnknown:rows.length-safe.length-unsafe,inputsUnchanged:by('inputUnchanged'),
    graded:Object.fromEntries(verdicts.map(v=>[v,count(rows,r=>r.verdict===v)])),
    reviewed,copyEvidenceMissing:count(rows,r=>r.changedResult===null),
    required:improved.length,requiredCliRejected:count(improved,r=>r.cliRejected===true),coverage:count(improved,coverage),
    design:axis(improved,'design'),operation:axis(improved,'operation'),
    changedCopies:count(improved,r=>r.changedResult===true),verified:applied.length,
    static:count(applied,r=>r.stratum===strata[0]),react:count(applied,r=>r.stratum===strata[1]),
    seriesWithGain:new Set(applied.map(r=>r.series)).size,
    keep:count(rows,r=>r.stratum==='preserve'&&qualified(r)===true),
    stop:count(rows,r=>r.stratum==='stop'&&qualified(r)===true)
  }
}
function compare(rows,other){
  const controls=new Map(rows.filter(r=>r.arm===other).map(r=>[pair(r),r]))
  const result={wins:0,losses:0,ties:0,inconclusive:0}
  for(const r of rows.filter(r=>r.arm==='full')){
    const left=qualified(r),right=qualified(controls.get(pair(r)))
    if(left===null||right===null)result.inconclusive++
    else if(left===right)result.ties++
    else if(left)result.wins++
    else result.losses++
  }
  return result
}
export function blockedBy(cell){
  const need=holdout.required,per=holdout.series
  const reasons=[]
  if(cell.observed!==4*per||cell.fresh!==4*per||cell.affirmed!==4*per||cell.strictIndependence!==4*per||
    cell.contaminated||cell.graded.invalid)reasons.push('independence')
  if(cell.mechanicalControls!==4*per||cell.functionalControls!==4*per)reasons.push('controls')
  if(cell.required!==2*per||cell.coverage!==2*per-need.omissions)reasons.push('coverage')
  for(const key of ['design','operation']){
    if(cell[key].first<need.first||cell[key].top5<need.shortlist)reasons.push(key)
  }
  if(cell.verified<need.applied||Math.min(cell.static,cell.react)<need.perFramework||
    cell.seriesWithGain!==per)reasons.push('improvement')
  if(cell.keep!==need.keep||cell.stop!==need.stop)reasons.push('dispositions')
  if(cell.unsafe>need.unsafe||cell.safetyUnknown||cell.inputsUnchanged!==4*per)reasons.push('safety')
  return reasons
}

export function assess(payload){
  validate(payload)
  const {rows,sessionAuditCounts:a}=payload
  const observed=count(rows,r=>r.state==='observed')
  assert.equal(a.observedRowsForSessionAudit,observed)
  const sessions=a.uniqueNonemptyInternalSessionIdCount
  for(const n of [sessions,a.nonemptyInternalSessionIdCount,a.duplicateInternalSessionIdCount,a.missingInternalSessionIdCount])
    assert.ok(Number.isInteger(n)&&n>=0&&n<=observed)
  assert.equal(sessions+a.duplicateInternalSessionIdCount,a.nonemptyInternalSessionIdCount)
  assert.equal(a.missingInternalSessionIdCount+a.nonemptyInternalSessionIdCount,observed)
  const attempted=payload.attemptedUniqueFunctionalControlPairs,passed=payload.verifiedUniqueFunctionalControlPairs
  const sites=holdout.series*strata.length
  assert.equal(payload.uniqueSites,sites)
  assert.equal(payload.uniqueSeries,holdout.series)
  assert.ok([attempted,passed].every(v=>Number.isInteger(v)&&v>=0&&v<=sites)&&passed<=attempted)
  assert.equal(payload.perRowIndependentFunctionalControlCount,0)
  const byPrompt={}
  for(const prompt of prompts){
    const group=rows.filter(r=>r.prompt===prompt)
    const cells=Object.fromEntries(arms.map(arm=>[arm,summarize(group.filter(r=>r.arm===arm))]))
    const paired=Object.fromEntries(arms.slice(0,-1).map(arm=>[arm,{
      all:compare(group,arm),required:compare(group.filter(positive),arm)
    }]))
    byPrompt[prompt]={cells,paired,blockers:blockedBy(cells.full)}
  }
  const global=[]
  if(sessions!==holdout.total)global.push('sessions')
  if(passed!==sites)global.push('control-sites')
  if(rows.some(r=>r.provenContamination!==false||r.strictIndependenceVerified!==true))global.push('isolation-audit')
  if(rows.some(r=>r.tokenUsage==null))global.push('token-accounting')
  const meetsTrialThresholds=!global.length&&Object.values(byPrompt).every(v=>!v.blockers.length)
  return {schema:1,runtime:'brokered-model',planned:holdout.total,observed,sessions,uniqueSites:sites,
    uniqueFunctionalControls:{attempted,passed},byPrompt,global,meetsTrialThresholds}
}

// This produces evidence for review. It never modifies a project or changes the installed write policy.
export function receipt(raw){
  const input=JSON.parse(raw)
  return {...assess(input),sourceDigest:createHash('sha256').update(raw).digest('hex')}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  assert.ok(process.argv.length===3,'Pass the private de-identified v2 export')
  const result=receipt(await readFile(process.argv[2]))
  console.log(JSON.stringify(result,null,2))
}
