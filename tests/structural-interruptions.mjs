// Long running SR9 acceptance suite. Each process starts from a separate two-region synthetic site.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {access,readFile,readdir,writeFile,rename} from 'node:fs/promises'
import {host} from '../benchmarks/structural/sites.mjs'
import {restoreStructural} from '../skills/designweave/scripts/sr-transaction.mjs'
import {rehearseStructural} from '../skills/designweave/scripts/sr-run.mjs'
import {manage} from '../tools/install.mjs'

const html='<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<main><h1>Status</h1>\r\n<section><h2>Monday</h2><p>一</p></section><article><h2>Tuesday</h2><p>二</p></article></main></html>'
const make=()=>host('static',{'index.html':html})
const exec=promisify(execFile)
const options=p=>({root:join(p.work,'trial'),work:join(p.work,'session'),driverRoot:p.driverRoot})
async function intact(dir,expected=html){
  assert.deepEqual(await readdir(dir),['index.html'])
  assert.deepEqual(await readFile(join(dir,'index.html')),Buffer.from(expected))
}
const phases=['backup','intent','staged-0','published-0','staged-1','published-1','staged-2','probe','displace',
  'published-2','written','verified','undo-probe','undo-original','undo-child','no-space']
for(const phase of phases)test('SR9 | reconcile '+phase+' without changing the input',async()=>{
  const p=await make(),opts=options(p)
  const child=exec(process.execPath,['tests/structural-crash.mjs',p.root,p.work,phase],{windowsHide:true,timeout:480000})
  if(phase==='no-space')await child
  else await assert.rejects(child,e=>{assert.equal(e.code,75,e.message);return true})
  await intact(p.root)
  if(phase==='backup'){
    await assert.rejects(access(join(opts.work,'journal.json')),{code:'ENOENT'})
    await assert.rejects(restoreStructural({...opts,write:true}))
  }else{
    const before=await restoreStructural(opts)
    assert.equal(before.status,'preview')
    if(phase==='no-space'){
      assert.deepEqual(before.remaining,[])
      assert.deepEqual(before.active,[])
      assert.equal(before.pending,null)
    }else{
      if(phase.startsWith('undo-'))assert.equal(before.pending,'undo')
      else if(phase==='written'||phase==='verified')assert.deepEqual(before.active,['frontend'])
      else assert.equal(before.pending,'apply')
      const repaired=await restoreStructural({...opts,write:true})
      assert.equal(repaired.status,'restored',JSON.stringify(repaired))
      const after=await restoreStructural(opts)
      assert.deepEqual(after.remaining,[])
      assert.deepEqual(after.active,[])
      assert.equal(after.pending,null)
      if(phase==='undo-child'){
        const repeated=await restoreStructural({...opts,write:true})
        assert.equal(repeated.status,'restored',JSON.stringify(repeated))
      }
    }
  }
  await intact(opts.root)
  await intact(p.root)
})

test('SR9 | preserve concurrent source and reject a changed decision at the last check',async()=>{
  for(const when of ['selected','written']){
    const p=await make()
    const r=await rehearseStructural({...p,rehearsalStep:async({stage,trial,work})=>{
      if(stage!==when)return
      if(when==='selected')await writeFile(join(trial,'index.html'),html+'<!-- newer local edit -->')
      else{
        const path=join(work,'decision.json')
        const frozen=JSON.parse(await readFile(path))
        frozen.selected=frozen.selected==='A'?'B':'A'
        await writeFile(path,JSON.stringify(frozen))
      }
    }})
    if(when==='selected'){
      assert.equal(r.status,'unchanged')
      assert.match(r.reason,/changed|drift/i)
      await intact(options(p).root,html+'<!-- newer local edit -->')
    }else{
      assert.equal(r.status,'restored',JSON.stringify(r))
      assert.match(r.reason,/decision/i)
      await intact(options(p).root)
    }
    await intact(p.root)
  }
})
test('SR9 | withdrawal of an installed catalog halts the batch and does not block undo',async()=>{
  const p=await make()
  const {target}=await manage('install',p.dir)
  const {rehearseStructural:run}=await import(pathToFileURL(join(target,'scripts','sr-run.mjs')))
  const file=join(target,'assets','structural-index.json')
  let revoked=false
  const r=await run({...p,rehearsalStep:async({stage,index})=>{
    if(stage==='published'&&index===0){
      await rename(file,file+'.withdrawn')
      revoked=true
    }
  }})
  assert.ok(revoked)
  assert.equal(r.status,'restored',JSON.stringify(r))
  assert.deepEqual(r.remaining,[])
  await intact(options(p).root)
  await intact(p.root)
})
