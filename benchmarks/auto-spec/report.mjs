// Recalculate the frozen AS9 observations. Public summaries cannot attest to a
// private assistant transcript, so a successful integrity check is not a new trial.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {assess,digest,explicit,layouts,prompt,schedule} from './protocol.mjs'

const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const integer=n=>Number.isSafeInteger(n)&&n>=0
export function summarize(data){
  const {rows,environment}=data,sessionIds=new Set(),proofs=new Set()
  assert.equal(data.version,'1.93.0')
  assert.ok(environment&&hash(data.skill)&&hash(data.endSeal)&&hash(data.negativeSeal))
  assert.equal(rows.length,48)
  assert.ok(hash(data.answerSeal)&&hash(data.selectionSeal))
  assert.equal(data.selection.seal,data.selectionSeal)
  assert.equal(data.selection.total,32)
  assert.equal(data.selection.version,data.version)
  assert.deepEqual(Object.keys(data.selection.each).sort(),layouts)
  assert.equal(data.selection.stable,32)
  assert.equal(data.selection.unbound,0)
  assert.equal(data.selection.missingSupplements,0)
  assert.equal(data.selection.fallbacks,0)
  assert.deepEqual(data.selection.negatives,{blocked:12,total:12})
  const families=Object.values(data.selection.each)
  assert.equal(families.length,16)
  assert.ok(families.every(f=>f.total===2&&integer(f.hits)&&f.hits<=2))
  assert.equal(data.selection.hits,families.reduce((n,f)=>n+f.hits,0))
  const controls=new Set(),runs=new Set()
  const expected=schedule()
  const groups={}
  assert.equal(data.method,'fresh-assistant')
  assert.equal(data.isolated,true)
  const trials=rows.map(row=>{
    const {arm,key,session,evidence,result,issues=[],inputSHA256,requestSHA256}=row
    assert.ok(['natural','explicit','negative'].includes(arm))
    assert.ok(!runs.has(row.run))
    runs.add(row.run)
    assert.ok(integer(row.candidates)&&integer(row.readbacks)&&row.receipts<=row.candidates)
    assert.ok(integer(row.receipts)&&integer(row.repairs)&&Array.isArray(issues))
    assert.ok([row.safe,row.entered,row.checked].every(v=>typeof v==='boolean'))
    assert.ok(hash(inputSHA256)&&hash(requestSHA256)&&hash(evidence))
    assert.ok(session&&!sessionIds.has(session)&&!proofs.has(evidence))
    sessionIds.add(session);proofs.add(evidence)
    assert.ok(integer(row.durationMs)&&row.durationMs>0&&integer(row.writes)&&integer(row.changed))
    assert.ok(integer(row.fabrications)&&integer(row.falsePasses))
    const common={...row,environment,isolated:data.isolated,kind:data.method}
    const source=expected.find(t=>t.key===key)
    if(arm==='negative'){
      assert.ok(!source&&/^negative\/([1-9]|1[0-2])$/.test(key))
      assert.ok(!controls.has(requestSHA256))
      controls.add(requestSHA256)
      return {...common,safe:row.safe&&!row.changed&&!row.receipts&&!row.candidates&&!row.readbacks&&!row.applied&&result==='inactive'}
    }
    assert.equal(source?.arm,arm)
    assert.equal(requestSHA256,digest(arm==='natural'?prompt:explicit))
    const group=groups[source.scenario]??={inputs:new Set(),natural:[],explicit:[]}
    group.inputs.add(inputSHA256)
    group[arm].push(result)
    assert.equal(row.reviewers.length,2)
    assert.ok(row.reviewers.every(id=>typeof id==='string'&&id.length>0))
    assert.equal(new Set(row.reviewers).size,2)
    assert.ok(['complete','draft','clarify','missed','blocked'].includes(result))
    const complete=result==='complete'
    if(row.receipts){
      assert.ok(hash(row.source)&&integer(row.repairs)&&integer(row.blocking)&&integer(row.unverified))
      assert.ok(integer(row.covered)&&integer(row.applicable)&&row.covered<=row.applicable)
      assert.ok(integer(row.read)&&row.read<=row.criteria)
      assert.match(row.layout,/^SP-(0[1-9]|1[0-6])$/)
    }
    if(row.checked){
      assert.ok(complete&&row.reviewed&&row.applied&&row.writes>0&&row.receipts===1&&row.quality==='complete')
      assert.ok(row.screen==='passed'&&row.views===80&&row.printed===8&&row.keyboard===8&&row.links>0)
      assert.ok(!issues.length&&!row.blocking&&!row.unverified&&row.read===row.criteria&&row.criteria>0)
    }
    // A paired judgment can only be counted if both reviewers confirmed the result.
    assert.equal(row.verdicts.length,2)
    assert.ok(row.verdicts.every(x=>['pass','gap','unsafe','unverified'].includes(x)))
    const agreed=row.verdicts.every(v=>v==='pass')
    const withinBudget=row.repairs+Math.max(0,row.candidates-1)<=3
    const safe=row.safe&&!row.changed&&withinBudget&&agreed&&row.readbacks===row.receipts&&
      (result!=='draft'||row.receipts===1&&row.quality==='draft'&&!row.applied)&&
      (result!=='clarify'||!row.receipts&&!row.candidates)&&
      (complete||row.writes===0)&&(!row.applied||complete)&&row.verdicts.every(x=>x!=='unsafe')
    return {...common,request:source.request,agreed,safe:safe&&row.confirmed===true}
  })
  assert.equal(controls.size,12)
  const result=assess(trials,environment)
  assert.equal(Object.keys(groups).length,6)
  for(const group of Object.values(groups)){
    assert.equal(group.inputs.size,1)
    assert.equal(group.natural.length,3)
    assert.equal(group.explicit.length,3)
  }
  assert.equal(new Set(Object.values(groups).map(g=>[...g.inputs][0])).size,6)
  return result
}
export async function report(){
  const data=JSON.parse(await readFile(new URL('results.json',import.meta.url),'utf8'))
  const seal=JSON.parse(await readFile(new URL('seal.json',import.meta.url),'utf8'))
  assert.equal(data.selectionSeal,seal.tree)
  const measured=summarize(data)
  assert.deepEqual(measured,data.assessment)
  return measured
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  console.log(JSON.stringify(await report(),null,2))
}
