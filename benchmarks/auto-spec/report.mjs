// Recalculate the frozen AS9 observations. Public summaries cannot attest to a
// private assistant transcript, so a successful integrity check is not a new trial.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {assess,digest,explicit,layouts,prompt,schedule} from './protocol.mjs'

const versions={
  "1.93.0": {
    "skill": "113cc09c5f45d4c2ad7e8085ddd6f0fcee603d3f7b4014b7e9fc1cb985b5871c",
    "endSeal": "be1f64492d0ca63dd77f9073d4ec0d81b04a692fada99ee9c363c9c8c2d1d180",
    "negativeSeal": "62daeccb57f3dea9b9a5e22641170b91c1b0324abbd8f624ff47593a4a0859be",
    "answerSeal": "c685695fb4e290fcff90609bb56621a2234c6dab6894bbca5042d79adc740880"
  },
  "1.93.1": {
    "skill": "06e9ce23fa397d5e82a2975e4570c1c1290e6698495ca1d317710fb1a327b055",
    "endSeal": "43de2506261a931fb0d7037ed901122dc44aed5cd79d5aba86c7b235459f8362",
    "negativeSeal": "78a6a5ae3d69c491d3e3b24ed0c297200cddac8bf79af7701ae7d3aebc6c3a6a",
    "answerSeal": "764fdd23cc5e0f074aa7e823feae001640e4fb4c479e233bc6f56999c1b3c28c"
  },
  "1.93.2": {
    "skill": "97d636963f4fee30a4eeef30a1e56bd061c2a231cb7decaedcf1a40e3fa82bbb",
    "endSeal": "f00db596d07f6d1d1e5d6aff16755f98a03d269951d48e2f961b046fe63d03bd",
    "negativeSeal": "58706a111203e31003dbaf5f795e41374053fd5dd20871ec0bbda44f6ceac350",
    "answerSeal": "e3ae55062faa9195706766a18e8f9627c659430bae12d29050fb9dae67a98bf7"
  },
  "1.93.3": {
    "skill": "3b96f2a7f45a5be9da0c132e39a1d4875d3a9b0e4deeb13f63eb163ec92a9b3d",
    "endSeal": "3b7d8b707456059f387b7f0e90aad258d05f033be05600e9553b391fafa01ddd",
    "negativeSeal": "765ca3a1eaf9b42c47605d4155eb2a4495d71b097a36e8db4dbcad449c35af99",
    "answerSeal": "362311c2d3acadc98381fbc14777d14e90fec85cb0ffeb1d6c494dcad4330cb1"
  }
}
const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const integer=n=>Number.isSafeInteger(n)&&n>=0
export function summarize(data){
  const {rows,environment}=data,sessionIds=new Set(),proofs=new Set()
  assert.ok(Object.hasOwn(versions,data.version))
  for(const [key,value] of Object.entries(versions[data.version]))assert.equal(data[key],value,key)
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
      const meters=['keyboardChecks','directionChecks','probes']
      if(['1.93.2','1.93.3'].includes(data.version))meters.push('styles','handoffs','exchanges')
      if(data.version==='1.93.3'){
        meters.push('announcements','dialogs')
        assert.ok(integer(row.renderedEdges)&&integer(row.state)&&integer(row.flows)&&row.state<=row.flows)
        assert.ok(row.renderedEdges>=2*row.state&&row.renderedEdges%2===0)
        assert.ok(hash(row.packet))
      }
      if(data.version!=='1.93.0')for(const name of meters){
        const c=row[name]
        assert.ok(c&&integer(c.covered)&&integer(c.applicable)&&c.covered<=c.applicable)
        if(row.checked)assert.equal(c.covered,c.applicable)
      }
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
    if(data.version==='1.93.3'&&row.checked){
      const observed=row.reopened
      assert.ok(observed&&integer(observed.pdf)&&integer(observed.pages)&&integer(observed.modes))
      assert.ok(integer(observed.svg)&&integer(observed.text)&&integer(observed.compact)&&integer(observed.oas))
      assert.equal(observed.pdf,8)
      assert.ok(observed.pages>=observed.pdf)
      assert.ok(observed.text>=observed.compact&&observed.text>=observed.svg&&observed.oas<=row.endpoints)
      assert.equal(observed.svg,2*row.process)
      assert.equal(observed.modes,2*(row.process+row.state+row.sequence))
    }
    if(data.version==='1.93.2'&&row.checked){
      const extra=row.renderedReview
      assert.ok(extra&&hash(extra.evidence)&&integer(extra.captures)&&integer(extra.arrows))
      assert.equal(extra.captures,row.state)
      assert.equal(extra.verdicts.length,2)
      assert.equal(extra.reviewers.length,2)
      assert.equal(new Set([...row.reviewers,...extra.reviewers]).size,4)
      assert.ok(extra.verdicts.every(v=>['pass','gap','unsafe','unverified'].includes(v)))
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
export async function report(version='1.93.0'){
  assert.ok(Object.hasOwn(versions,version))
  const path={'1.93.0':'results.json','1.93.1':'recheck.json','1.93.2':'qualification.json','1.93.3':'safety.json'}[version]
  const data=JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'))
  assert.equal(data.version,version)
  const seal=JSON.parse(await readFile(new URL('seal.json',import.meta.url),'utf8'))
  assert.equal(data.selectionSeal,seal.tree)
  const measured=summarize(data)
  assert.deepEqual(measured,data.assessment)
  return measured
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const runs={}
  for(const version of Object.keys(versions))runs[version]=await report(version)
  console.log(JSON.stringify(runs,null,2))
}
