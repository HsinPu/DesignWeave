import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cp,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
import {openOptimization,discover} from '../skills/designweave/scripts/op-scope.mjs'
import {replayOperations,compareOperations} from '../skills/designweave/scripts/op-replay.mjs'
import {readTree} from '../skills/designweave/scripts/auto-source.mjs'
import {request} from '../benchmarks/optimization/controls.mjs'

// Unmodified public sites shared with the structural redesign benchmark. They
// contain only synthetic local data. Inject each negative control in memory.
for(const id of ['interval','monitor'])test('Optimization | controlled selection, visible reading and reset · '+id,async t=>{
  const root=await mkdtemp(resolve(tmpdir(),'dw-selection-'))
  await cp(resolve('benchmarks/structural',id),root,{recursive:true})
  const before=(await readTree(root)).hashes
  const opts={root,request,driverRoot:process.cwd(),synthetic:true}
  const ctx=await openOptimization(opts)
  t.after(async()=>{await dispose(ctx);for(const p of [root,ctx.work])await rm(p,{recursive:true,force:true})})
  const scope=await discover(ctx,opts)
  assert.deepEqual(scope.missing,[])
  const base=await replayOperations(ctx,ctx.original,undefined,ctx.frames)
  assert.equal(base.total,base.verified,JSON.stringify(base.tests.filter(x=>!x.proof)))
  const selectors=id==='interval'?1:2
  const activations=ctx.frames.reduce((n,f)=>n+(f.point.size[0]<500?3:2)*selectors,0)
  assert.equal(base.tests.filter(row=>row.branch==='reset').length,activations)
  if(id==='interval'){
    assert.ok(base.tests.some(row=>row.nativePicker==='simulated'&&row.method==='touch'))
    assert.ok(!base.tests.some(row=>row.nativePicker&&row.method==='keyboard'))
  }
  const file=id==='interval'?'index.html':'fleet.js'
  const replay=async(from,to)=>{
    const assets=new Map(ctx.original.assets)
    const body=assets.get(file).toString()
    if(from){
      assert.ok(body.includes(from))
      assets.set(file,Buffer.from(body.replace(from,to)))
    }
    return replayOperations(ctx,{assets},undefined,ctx.frames.slice(0,1))
  }
  const ref=await replay()
  assert.equal(ref.verified,id==='interval'?5:8)
  assert.ok(compareOperations(ref,await replay()).passed)
  const mistakes=id==='interval'?[
    ['item.sample',"'S742'"],["pick.value='new'","pick.value='previous'"],['pick.onchange=refresh',"pick.onkeydown=e=>e.preventDefault();pick.onchange=refresh"]
  ]:[
    ['row.host',"'tw-07'"],['row.sample',"'S742'"],["current.focus()","buttons[0].focus()"],
    ["byId('clear').disabled=true","byId('clear').disabled=false"]
  ]
  for(const bad of mistakes){
    const attempt=await replay(...bad)
    assert.ok(attempt.verified<attempt.total,bad[0])
    assert.equal(compareOperations(ref,attempt).passed,false)
  }
  assert.deepEqual((await readTree(root)).hashes,before)
})
