import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rm} from 'node:fs/promises'
import {request,fixture,script} from '../benchmarks/optimization/controls.mjs'
import {openOptimization,discover,collect} from '../skills/designweave/scripts/op-scope.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
import {replayOperations,compareOperations} from '../skills/designweave/scripts/op-replay.mjs'
import {passCriteria} from '../skills/designweave/scripts/op-verify.mjs'

test('OP6 | unchanged visible feedback cannot mask a wrong target, duplicate event or lost keyboard path',async t=>{
  const root=await fixture(),opts={root,request,synthetic:true,driverRoot:process.cwd()},ctx=await openOptimization(opts)
  t.after(async()=>{await dispose(ctx);for(const p of [root,ctx.work])await rm(p,{recursive:true,force:true})})
  await discover(ctx,opts)
  const frames=ctx.frames.slice(0,1)
  const run=async src=>{
    const assets=new Map(ctx.original.assets)
    assets.set('desk.js',Buffer.from(src))
    return replayOperations(ctx,{assets},undefined,frames)
  }
  const base=await run(script)
  assert.equal(base.total,7)
  assert.equal(base.total,base.verified)
  assert.ok(compareOperations(base,await run(script)).passed)
  for(const modified of [
    script.replace('detail:{id}',"detail:{id:'A-41'}"),
    script.replace('document.dispatchEvent',"document.dispatchEvent(new CustomEvent('review',{detail:{id}})); document.dispatchEvent"),
    script.replace('()=>{','e=>{if(e.detail===0)return;')
  ])assert.equal(compareOperations(base,await run(modified)).passed,false)
  assert.equal(compareOperations(base,{...base,tests:base.tests.slice(0,-1)}).passed,false)
})
test('OP6 | enforce independent gates even at full QA score',()=>{
  const passed={passed:true,total:10}
  const qa={score:100,exit:0,blocks:[],coverage:1,missing:[],cells:[{point:'A',rule:'GAP-01',status:'passed'}]}
  const checks={source:true,scope:[],stable:passed,behavior:passed,style:passed,pixels:passed,goals:true,baseline:qa,decision:qa}
  assert.ok(passCriteria(checks).passed)
  for(const patch of [{source:false},{scope:['missing-role']},{stable:{passed:false}},{behavior:{passed:true,total:9}},
    {style:{passed:false}},{pixels:{passed:false}},{goals:false},{decision:{...qa,cells:[]}},
    {baseline:{...qa,coverage:0.9}},{decision:{...qa,cells:[{...qa.cells[0],status:'excluded'}]}}]){
    assert.equal(passCriteria({...checks,...patch}).passed,false)
  }
})

test('OP9 | hidden controls, duplicate events already in the baseline and cancellation writes remain unverified',async t=>{
  const root=await fixture(),opts={root,request,synthetic:true,driverRoot:process.cwd()},ctx=await openOptimization(opts)
  t.after(async()=>{await dispose(ctx);for(const p of [root,ctx.work])await rm(p,{recursive:true,force:true})})
  await discover(ctx,opts)
  const injected=async js=>{
    const assets=new Map(ctx.original.assets)
    assets.set('desk.js',Buffer.from(js))
    const view={assets}
    const [frame]=await collect({...ctx,discovery:{...ctx.discovery,check:{...ctx.discovery.check,sizes:[[320,800]]}}},view)
    return replayOperations(ctx,view,undefined,[frame])
  }
  const hidden=await injected(script+"; document.body.insertAdjacentHTML('beforeend','<button hidden id=unseen>Other</button>')")
  assert.ok(hidden.tests.some(r=>r.missing?.includes('hidden controls')))
  const duplicate=await injected(script.replace('document.dispatchEvent',"document.dispatchEvent(new CustomEvent('review',{detail:{id}})); document.dispatchEvent"))
  assert.ok(duplicate.tests.some(r=>r.missing?.includes('Repeated event')))
  const dialog=script+"; document.body.insertAdjacentHTML('beforeend','<button hidden id=exit>Cancel</button>'); const close=document.querySelector('#exit'); document.querySelectorAll('.claims button').forEach(b=>b.addEventListener('click',()=>close.hidden=false)); close.onclick=()=>{close.hidden=true}"
  const ok=await injected(dialog)
  assert.equal(ok.verified,ok.total,JSON.stringify(ok.tests.filter(r=>r.missing)))
  const wrong=await injected(dialog.replace('close.hidden=true','close.hidden=true;sessionStorage.setItem("unexpected","yes")'))
  assert.ok(wrong.tests.some(r=>r.missing?.includes('Cancel changed')))
})
