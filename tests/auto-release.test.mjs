import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {project,originals} from '../benchmarks/auto/sites.mjs'
import {runAuto} from '../skills/designweave/scripts/auto-redesign.mjs'
import {gate} from '../skills/designweave/scripts/auto-compare.mjs'
const host={request:'使用 DesignWeave 全自動重構網站',synthetic:true,toolchain:resolve('benchmarks/react')}
const reviews={'index.html':{selector:'html',question:'Which task is available?',expected:'Review an invoice'}}
test('A9 | absent reviewer, data, budget, ambiguous sites and negative directives cannot write',async()=>{
  for(const [key,options,why] of [
    ['reviewer',{reviews},/no local reviewer/],['budget',{reviews,review:()=>{},budget:{modelCalls:9}},/Reserve full/],
    ['data',{synthetic:false},/synthetic/],['screens',{budget:{screens:1}},/Insufficient budget/],
    ['two',{},/single website/],['cancel',{signal:AbortSignal.abort()},/stopped/]
  ]){
    const p=await project(key==='two'?{...originals.static,'other/index.html':'<h1>Two</h1>'}:'static')
    const before=await p.hash()
    const out=await runAuto({...p,...host,...options})
    assert.equal(out.status,'unchanged',key)
    assert.match(out.reason,why)
    assert.equal(await p.hash(),before)
    await assert.rejects(stat(join(p.work,'redesign','events')),{code:'ENOENT'})
  }
})
test('A9 | secondary actions, disabled peers and local link destinations are independently exercised',async()=>{
  const index=originals.static['index.html']
  for(const [edit,reason] of [
    [index.replace('b.textContent=',"if(b.id==='unit0')return;b.textContent="),/intended item/],
    [index.replace('b.disabled=true',"b.disabled=true;document.querySelector('#unit0').disabled=true"),/neighbor/],
    [index.replace('<a href=',`<a onclick="event.preventDefault()" href=`),/navigation/]
  ]){
    const p=await project({...originals.static,'index.html':edit}),before=await p.hash()
    const result=await runAuto({...p,...host})
    assert.equal(result.status,'unchanged')
    assert.match(result.reason,reason)
    assert.equal(await p.hash(),before)
  }
})
test('A9 | visual protocol with an artificial reviewer rejects a conflicting pass and selects an eligible sibling',async()=>{
  // Transport and selection test only. This deterministic stub does not establish visual quality.
  const p=await project('react')
  const calls=[]
  const review=async({brief,images})=>{
    const {items,promptVersion,schemaVersion,phase}=brief
    assert.equal(phase,calls.length%2?'detail':'full')
    calls.push(phase)
    assert.ok(!JSON.stringify(brief).includes('Review an invoice'))
    assert.equal(items.length,2)
    return {schemaVersion,promptVersion,phase,kind:'model',model:'offline protocol fixture',reviewer:'stub',
      answers:items.map(item=>{
        assert.ok(images[item.image].length>100)
        return {image:item.image,verdict:'identified',confidence:'high',rect:[12,12,48,20],
          choice:calls.length===4?'Not the same task':'Review an invoice',
          clue:'synthetic fixture',impact:'test only',retest:'check the pair'}
      })}
  }
  const out=await runAuto({...p,...host,reviews,review})
  assert.equal(out.status,'applied',JSON.stringify(out))
  assert.equal(out.choice,'B')
  assert.equal(out.reportError,undefined)
  assert.equal(out.rounds,0)
  const result=JSON.parse(await readFile(join(p.work,'result.json')))
  assert.equal(result.attempts[0].qualified,false)
  assert.equal(result.usage.modelCalls,10)
  assert.equal(calls.length,10)
  assert.match(result.verified.visual,/^[0-9a-f]{64}$/)
})
test('A9 | a high score cannot overcome a wrong object, missing evidence or no observable gain',()=>{
  const cell={rule:'REG-02',status:'passed'}
  const decision={score:100,coverage:1,exit:0,findings:[],blocks:[],cells:[cell],missing:[]}
  const sample={decision,gain:true,labels:true,gaps:[]}
  assert.ok(gate(decision,sample).qualified)
  for(const diff of [{gain:false},{labels:false},{gaps:['tap']},{decision:{...decision,coverage:.99}},
    {decision:{...decision,missing:['page']}},{decision:{...decision,cells:[{...cell,status:'unverified'}]}},
    {decision:{...decision,findings:[{status:'failed',level:'P0'}]}}])
    assert.ok(!gate(decision,{...sample,...diff}).qualified)
})
