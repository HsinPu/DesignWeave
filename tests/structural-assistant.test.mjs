import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {createInterface} from 'node:readline'
import {resolve,join} from 'node:path'
import {main,runAuto} from '../skills/designweave/scripts/auto-redesign.mjs'
import {reply} from '../skills/designweave/scripts/sr-assistant.mjs'
import {beginStudy,closeStudy,ask} from '../skills/designweave/scripts/sr-study.mjs'
import {sha,digest} from '../skills/designweave/scripts/spec-model.mjs'
import {host,warehouseAgent,direct} from '../benchmarks/structural/sites.mjs'
const read=async path=>JSON.parse(await readFile(path))
const script=resolve('skills/designweave/scripts/auto-redesign.mjs')
const assistant=resolve('skills/designweave/scripts/sr-assistant.mjs')
const explicit='$designweave 全自動重構網站'

test('SR9 | assistant CLI shares one frozen session, keeps both page sizes and grounded related controls',async()=>{
  const p=await host(),before=await p.hash()
  const child=spawn(process.execPath,[script,'plan','--assistant','--request',explicit,'--synthetic','--root',p.root,'--work',p.work,
    '--driver',p.driverRoot],{stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:90000})
  const done=new Promise((resolve,reject)=>{child.on('error',reject);child.on('exit',resolve)})
  let stdout='',previous,session
  const stages=[]
  child.stdout.on('data',bytes=>stdout+=bytes)
  try{
    for await(const line of createInterface({input:child.stderr})){
      if(!line.startsWith('DesignWeave · assistant '))continue
      const file=line.slice('DesignWeave · assistant '.length)
      const {request:r,turn,...meta}=await read(file)
      if(turn===1)session=meta.session
      else{
        previous=await read(join(p.work,'consultation-'+(turn-1)+'.json'))
        assert.equal(meta.previous,digest(previous))
      }
      assert.equal(meta.session,session)
      assert.equal(turn,stages.length+1)
      stages.push(r.stage)
      const {schema,stage,graph,source,...body}=warehouseAgent(r)
      if(stage==='tasks')assert.deepEqual(new Set(r.samples.map(x=>x.point.width)),new Set([390,1440]))
      if(stage==='plan'){
        const t=r.targets[0],first=t.regions.find(g=>g.actions.includes('#line01'))
        assert.equal(first.related.length,1)
        body.priorities=[{target:t.id,focus:first.id,related:first.related[0],intent:'resume',evidence:[t.anchor,t.samples[0]]}]
      }
      const result=spawnSync(process.execPath,[assistant,file],{input:JSON.stringify(body),encoding:'utf8',windowsHide:true})
      assert.equal(result.status,0,result.stderr)
    }
    assert.equal(await done,0,stdout)
  }finally{if(child.exitCode===null)child.kill()}
  assert.equal(JSON.parse(stdout).status,'planned')
  assert.ok(stages.includes('review')&&stages[0]==='tasks'&&stages.at(-1)==='plan')
  const plan=await read(join(p.work,'blueprint.json'))
  assert.equal(plan.targets[0].intent,'resume')
  assert.equal(plan.targets[0].follow,plan.targets[0].groups.find(g=>g.type==='result').id)
  assert.equal(await p.hash(),before)
})
test('SR9 | structural entry respects a negative prompt, never falls through to a legacy write or accepts arbitrary commands',async()=>{
  const p=await host(),before=await p.hash()
  assert.equal((await runAuto({...p,structural:true,request:explicit+' 僅預覽'})).status,'not-started')
  assert.equal((await main(['run','--assistant','--structural','--request',direct.request+'嗎？'])).route,'discuss')
  await assert.rejects(main(['run','--assistant','--request',explicit]),/unsupported/)
  await assert.rejects(main(['run','--structural','--write','--request',explicit]),/unsupported/)
  await assert.rejects(main(['verify','--request',explicit,'--assistant','--assistant']),/once/)
  assert.deepEqual(await readdir(p.dir),['app'])
  const out=await main(['run','--structural','--no-cases','--synthetic','--driver',p.driverRoot,'--work',p.work,
    '--root',p.root,'--request',explicit])
  assert.equal(out.mode,'structural-preview')
  assert.equal(out.writesToInput,false)
  assert.equal(out.assistant,'none')
  assert.equal(out.catalog,'skipped')
  assert.equal(out.compared,0)
  assert.deepEqual(out.files,[])
  assert.equal(await p.hash(),before)
})
test('SR9 | stale reply, duplicate reply, oversized payload, cancellation and source drift cannot continue the conversation',async()=>{
  for(const mode of ['stale','repeat','stop','change','expired']){
    const p=await host(),abort=new AbortController()
    let start
    const ready=new Promise(resolve=>{start=resolve})
    const ctx=await beginStudy({...p,assistant:true,signal:abort.signal,progress:s=>start(s.slice('assistant '.length))})
    try{
      const pending=ask(ctx,'tasks',{samples:[]})
      // Attach before any expected rejection while the I/O operations are in progress.
      pending.catch(()=>{})
      const file=await ready
      assert.equal((await read(file)).session,ctx.access.id)
      await assert.rejects(reply(file,{tasks:[],exec:'noop'}),/unexpected field/)
      await assert.rejects(reply(file,{tasks:['x'.repeat(132000)]}),/large/)
      if(mode==='stop'){
        abort.abort()
        await assert.rejects(pending,/abort|stop/i)
      }else if(mode==='expired'){
        ctx.deadline=0
        // The local loop observes the immutable deadline. The executor checks the active budget again.
        await reply(file,{tasks:[]})
        await assert.rejects(pending,/deadline/)
      }else if(mode==='stale'){
        const bytes=JSON.stringify({ticket:'another-session',answer:{tasks:[]}})
        await writeFile(file.replace(/\.json$/,'.answer'),bytes)
        await writeFile(file.replace(/\.json$/,'.ready'),sha(bytes))
        await assert.rejects(pending,/another session/)
      }else{
        if(mode==='change')await writeFile(join(p.root,'base.css'),'/* concurrent change */')
        await reply(file,{tasks:[]})
        await assert.rejects(reply(file,{tasks:[]}),/EEXIST/)
        if(mode==='change')await assert.rejects(pending,/Site changed/)
        else assert.deepEqual((await pending).tasks,[])
      }
    }finally{abort.abort();await closeStudy(ctx)}
  }
})

test('SR9 | an explicit structural qualifier on rehearse still requires a synthetic sibling and cannot write the input',async()=>{
  const reading={'index.html':'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><header>Library</header><main><h1>Reading</h1><section><h2>New items</h2><p>one</p></section><article><h2>Archive</h2><p>two</p></article></main><footer>Office</footer></html>'}
  const p=await host('static',reading),before=await p.hash()
  const args=['rehearse','--structural','--request',explicit,'--driver',p.driverRoot,'--work',p.work,'--root',p.root]
  await assert.rejects(main([...args,'--write']),/unsupported/)
  await assert.rejects(main([...args,'--structural']),/once/)
  for(const mode of ['route','map','restore','restore-structural']){
    await assert.rejects(main([mode,'--structural','--request',explicit]),/unsupported/)
  }
  const blocked=await main(args)
  assert.equal(blocked.status,'unchanged')
  assert.match(blocked.reason,/synthetic/)
  assert.deepEqual(await readdir(p.dir),['app'])
  const result=await main([...args,'--synthetic'])
  assert.equal(result.status,'rehearsed')
  assert.equal(result.disposable,true)
  assert.equal(result.writesToInput,false)
  assert.deepEqual(result.files,[])
  assert.equal(result.trial,join(p.work,'trial'))
  assert.notEqual(await readFile(join(result.trial,'index.html'),'utf8'),reading['index.html'])
  assert.equal(await p.hash(),before)
})
