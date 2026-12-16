import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {example,good,css,html} from '../benchmarks/qa/repair.mjs'
import {repair,selectRound} from '../skills/designweave/scripts/qa-repair.mjs'
import {undo} from '../skills/designweave/scripts/qa-apply.mjs'
import {usage,clearDeadLock,charge,mutate,reserveReview,startSession,session} from '../skills/designweave/scripts/qa-session.mjs'

test('Q7 | a hard process exit after the first file retains a recovery point and budget',async()=>{
  const c=await example({plan:{writable:['ui.css','index.html']}})
  await startSession(c.plan,c.work,c)
  const candidate=await c.copy(good,{'index.html':html.replace('Activity','Overview')})
  await repair(c.work,{...c,candidate,reason:'correct color and sizing across two files'})
  const {approval}=await selectRound(c.work,c,'best')
  const url=pathToFileURL(resolve('skills/designweave/scripts/qa-apply.mjs')).href
  const js='import {apply} from '+JSON.stringify(url)+';await apply(process.argv[1],{root:process.argv[2],driverRoot:process.cwd(),approval:process.argv[3],write:true,afterFile:()=>process.exit(17)})'
  await assert.rejects(promisify(execFile)(process.execPath,['--input-type=module','-e',js,c.work,c.root,approval]),e=>e.code===17)
  const spent=usage(await session(c.work,c))
  assert.equal(spent.screens,20)
  assert.equal(spent.rounds,1)
  assert.ok((await clearDeadLock(c.work,false,c)).dead)
  assert.ok((await clearDeadLock(c.work,true,c)).cleared)
  assert.ok((await undo(c.work,{...c,write:true})).verified)
  assert.equal(await readFile(c.stylePath,'utf8'),css)
  assert.equal(await readFile(join(c.root,'index.html'),'utf8'),html)
  assert.deepEqual(usage(await session(c.work,c)),spent)
})
test('Q7 | failed attempts count across restart, including model, timeout and repeated source',async()=>{
  const c=await example({plan:{budget:{rounds:3,modelCalls:2,screens:24}}})
  await startSession(c.plan,c.work,c)
  await reserveReview(c.work,c,'baseline',2)
  await assert.rejects(reserveReview(c.work,c,'baseline',1),/modelCalls/)
  const copy=await c.copy(css)
  await writeFile(join(copy,'index.html'),'unapproved edit')
  await assert.rejects(repair(c.work,{...c,candidate:copy,reason:'not authorized'}),/scope/)
  const {stop}=await repair(c.work,{...c,candidate:await c.copy(css),reason:'unchanged'})
  assert.equal(stop,'repeated-content')
  const state=await session(c.work,c)
  assert.equal(usage(state).rounds,2)
  assert.equal(usage(state).modelCalls,2)
  assert.equal(usage(state).screens,16)
  await assert.rejects(mutate(c.work,c,async ctx=>{
    ctx.meta.started=Date.now()-2000000
    await charge(ctx,'expired',{rounds:1})
  }),/time exhausted/)
  assert.equal(await readFile(c.stylePath,'utf8'),css)
})
test('Q7 | two no-progress attempts stop without altering the original',async()=>{
  const c=await example()
  await startSession(c.plan,c.work,c)
  for(const comment of ['one','two']){
    const result=await repair(c.work,{...c,candidate:await c.copy(css+'/*'+comment+'*/'),reason:'candidate '+comment})
    if(comment==='two')assert.equal(result.stop,'two-rounds-without-progress')
  }
  await assert.rejects(repair(c.work,{...c,candidate:await c.copy(good),reason:'too late'}),/Stopped/)
  assert.equal(await readFile(c.stylePath,'utf8'),css)
})
