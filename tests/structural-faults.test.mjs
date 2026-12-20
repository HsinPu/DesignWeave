import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,readdir,rename,writeFile,link} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {host} from '../benchmarks/structural/sites.mjs'
import {rehearseStructural} from '../skills/designweave/scripts/sr-run.mjs'
import {restoreStructural} from '../skills/designweave/scripts/sr-transaction.mjs'
import {address,fileState} from '../skills/designweave/scripts/sr-files.mjs'
const pages={'index.html':'<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<main><h1>Status</h1>\r\n<section><h2>Monday</h2><p>一</p></section><article><h2>Tuesday</h2><p>二</p></article></main></html>'}
const args=p=>({root:join(p.work,'trial'),work:join(p.work,'session'),driverRoot:p.driverRoot})
test('SR8 | crash between publication and completion, dead lock, preview and explicit restoration',async()=>{
  const p=await host('static',pages)
  const start=await p.hash()
  const exec=promisify(execFile)
  await assert.rejects(exec(process.execPath,['tests/structural-crash.mjs',p.root,p.work],{windowsHide:true,timeout:240000}),
    err=>{assert.equal(err.code,75,err.message);return true})
  const opts=args(p)
  const preview=await restoreStructural(opts)
  assert.equal(preview.pending,'apply')
  assert.equal(preview.remaining.length,1)
  assert.equal((await readdir(opts.root)).length,2)
  const result=await restoreStructural({...opts,write:true})
  assert.equal(result.status,'restored',JSON.stringify(result))
  assert.deepEqual(await readdir(opts.root),['index.html'])
  assert.equal(await readFile(join(opts.root,'index.html'),'utf8'),pages['index.html'])
  assert.equal(await p.hash(),start)
})
test('SR8 | explicit halt includes rollback, recreated bytes and a late edit must survive later recovery',async()=>{
  const p=await host('static',pages)
  let allowed=true
  const r=await rehearseStructural({...p,allowed:()=>allowed,rehearsalStep:({stage})=>{if(stage==='written')allowed=false}})
  assert.equal(r.status,'partial',JSON.stringify(r))
  assert.equal(r.remaining.length,3)
  const child=join(r.trial,r.remaining.find(f=>f.endsWith('.css')))
  const bytes=await readFile(child)
  await rename(child,join(r.trial,'user-copy.txt'))
  await writeFile(child,bytes,{flag:'wx'})
  await writeFile(join(r.trial,'index.html'),'do not discard')
  const restore=await restoreStructural({...args(p),write:true})
  assert.equal(restore.status,'partial')
  assert.equal(restore.remaining.length,2)
  assert.equal(await readFile(join(r.trial,'index.html'),'utf8'),'do not discard')
  assert.deepEqual(await readFile(child),bytes)
  assert.deepEqual(await readFile(join(r.trial,'user-copy.txt')),bytes)
})
test('SR8 | a failed actual build rolls back all original and created sources with a fresh replay',async()=>{
  const p=await host('static',pages)
  const called=[]
  const r=await rehearseStructural({...p,checkProject:({source,phase})=>{
    called.push(phase)
    return {source,passed:phase!=='applied',verified:[]}
  }})
  assert.equal(r.status,'restored',JSON.stringify(r))
  assert.ok(called.includes('applied')&&called.at(-1)==='restored')
  assert.deepEqual(await readdir(r.trial),['index.html'])
  assert.equal(await readFile(join(r.trial,'index.html'),'utf8'),pages['index.html'])
})
test('SR8 | generated name conflicts, case aliases, links, traversal and stale source fail closed',async()=>{
  const p=await host('static',pages)
  const r=await rehearseStructural({...p,rehearsalStep:async({stage,trial,index,file})=>{
    if(stage==='before'&&index===1)await writeFile(join(trial,file),'already owned',{flag:'wx'})
  }})
  assert.equal(r.status,'partial',JSON.stringify(r))
  const items=await readdir(r.trial)
  assert.equal(items.length,2)
  const created=items.find(f=>f.endsWith('.js'))
  assert.equal(await readFile(join(r.trial,created),'utf8'),'already owned')
  await assert.rejects(address(r.trial,created.toUpperCase()),/collision/)
  await assert.rejects(address(r.trial,'../private.js'),/relative/)
  await link(join(r.trial,created),join(r.trial,'copy.txt'))
  await assert.rejects(fileState(join(r.trial,created)),/Unsafe/)
})
