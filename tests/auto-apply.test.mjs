import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {readFile,appendFile} from 'node:fs/promises'
import {sha} from '../skills/designweave/scripts/spec-model.mjs'
import {project} from '../benchmarks/auto/sites.mjs'
import {prepare,redRun} from '../skills/designweave/scripts/auto-plan.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
import {proposals} from '../skills/designweave/scripts/auto-design.mjs'
import {compare} from '../skills/designweave/scripts/auto-compare.mjs'
import {choose} from '../skills/designweave/scripts/auto-select.mjs'
import {exclusive,writeBatches} from '../skills/designweave/scripts/auto-apply.mjs'
import {apply as applyLegacy} from '../skills/designweave/scripts/qa-apply.mjs'
import {applyVerified} from '../skills/designweave/scripts/auto-recover.mjs'
import {edit} from '../skills/designweave/scripts/redesign-edit.mjs'
const host={request:'使用 DesignWeave 全自動重構網站',synthetic:true,toolchain:resolve('benchmarks/react')}
for(const kind of ['react','static'])test('A6 | '+kind+' staged writes verify the actual approved source and behavior once',async()=>{
  let allow=true
  const p=await project(kind),before=await p.hash()
  const ctx=await prepare({...p,...host,allowed:()=>allow})
  try{
    const pick=await choose(ctx,await compare(ctx,host,await proposals(ctx)))
    await assert.rejects(edit(await redRun(ctx),'batch1','apply',true),/live automatic/)
    await assert.rejects(applyLegacy(ctx.qa,{root:ctx.qaRoot,driverRoot:ctx.driverRoot,
      write:true,approval:pick.approved.approval}),/automatic session/)
    assert.equal(await p.hash(),before)
    allow=false
    await assert.rejects(writeBatches(ctx,pick),/Permission/)
    allow=true
    await assert.rejects(writeBatches(ctx,pick,{checks:async()=>false}),/checks failed/)
    assert.equal(await p.hash(),before)
    const events=[]
    const out=await exclusive(ctx,async()=>{
      await assert.rejects(exclusive(ctx,()=>null),/EEXIST/)
      return writeBatches(ctx,pick,{checks:async({phase})=>{events.push(phase);return true}})
    })
    assert.deepEqual(events,['before',...out.done,'final'])
    assert.equal(out.done.length,kind==='static'?2:1)
    assert.equal(out.verified.status,'matched')
    assert.notEqual(await p.hash(),before)
    for(const [file,hash] of Object.entries(pick.item.changes))assert.equal(sha(await readFile(join(ctx.root,file))),hash)
    await assert.rejects(applyVerified(ctx,pick),/replay/)
    assert.notEqual(await p.hash(),before)
    await appendFile(join(ctx.root,'index.html'),' ')
    await assert.rejects(writeBatches(ctx,pick),/changed/)
  }finally{await dispose(ctx)}
})
