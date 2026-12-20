import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {appendFile,readFile,writeFile} from 'node:fs/promises'
import {sandbox} from '../benchmarks/optimization/rehearsal.mjs'
import {disposable} from '../skills/designweave/scripts/op-sandbox.mjs'
import {rehearseOptimization} from '../skills/designweave/scripts/op-run.mjs'
import {parseOptions} from '../skills/designweave/scripts/auto-optimize.mjs'
import {restoreAuto} from '../skills/designweave/scripts/auto-recover.mjs'
import {exclusive} from '../skills/designweave/scripts/auto-apply.mjs'

test('OP8 | one explicit disposable authorization cannot become an ordinary write or be reused',async t=>{
  const p=await sandbox()
  t.after(()=>p.cleanup())
  assert.throws(()=>parseOptions(['--request',p.options.request,'--disposable',p.options.disposable]))
  await assert.rejects(disposable({...p.options,disposable:'0'.repeat(64)}))
  await assert.rejects(disposable({...p.options,request:p.options.request+'，先預覽'}))
  await assert.rejects(disposable({...p.options,synthetic:false}))
  await disposable(p.options)
  await assert.rejects(disposable(p.options),{code:'EEXIST'})
  const ctx={root:p.root,access:{id:'project-owner'}}
  await exclusive(ctx,async()=>assert.rejects(exclusive(ctx,()=>assert.fail('concurrent writer')),{code:'EEXIST'}))
  assert.deepEqual(await p.snapshot(),p.baselineFiles)
})
test('OP8 | one verified option applies to the disposable target, restores exactly once and rejects a changed scope',async t=>{
  const p=await sandbox()
  t.after(()=>p.cleanup())
  const r=await rehearseOptimization(p.options)
  assert.equal(r.status,'applied',JSON.stringify(r))
  assert.ok(r.rehearsal&&r.target===p.root&&r.acceptance.passed)
  assert.deepEqual(r.files,[])
  assert.deepEqual(r.targetFiles,['desk.css'])
  assert.equal(await readFile(join(p.root,'desk.css'),'utf8'),p.files['desk.css'].replace('gap:2px','gap:8px'))
  assert.equal(r.transaction.verified.interactions.total,29)
  const options={...p.options,write:true}
  const preview=await restoreAuto(p.work,p.options)
  assert.deepEqual(preview.remaining,['desk.css'])
  await assert.rejects(restoreAuto(p.work,{...options,allowed:async()=>false}),/authorization/)
  const undo=await restoreAuto(p.work,options)
  assert.equal(undo.status,'restored',JSON.stringify(undo))
  assert.equal(undo.verified.interactions.verified,29)
  assert.deepEqual(await p.snapshot(),p.baselineFiles)
  const twice=await restoreAuto(p.work,options)
  assert.ok(twice.previous&&!twice.restored.length)
  const file=join(p.work,'scope.json'),scope=JSON.parse(await readFile(file))
  scope.interactions.hash='0'.repeat(64)
  await writeFile(file,JSON.stringify(scope))
  await assert.rejects(restoreAuto(p.work,options),/recovery record/)
})
for(const fault of ['failed-check','concurrent-edit','cancel']){
  test('OP8 | '+fault+' preserves the correct source and reports the real recovery status',async t=>{
    const p=await sandbox(),controller=new AbortController()
    t.after(()=>p.cleanup())
    const file=join(p.root,'desk.css')
    const r=await rehearseOptimization({...p.options,signal:controller.signal,checks:async({phase})=>{
      if(phase!=='final')return true
      if(fault==='concurrent-edit')await appendFile(file,'\n/* later edit */')
      if(fault==='cancel')controller.abort()
      return fault!=='failed-check'
    }})
    if(fault==='concurrent-edit'){
      assert.equal(r.status,'partial',JSON.stringify(r))
      assert.match(await readFile(file,'utf8'),/later edit/)
      assert.ok(r.transaction.remaining.includes('desk.css'))
    }else{
      assert.equal(r.status,'restored',JSON.stringify(r))
      assert.deepEqual(await p.snapshot(),p.baselineFiles)
      assert.equal(r.transaction.verified.phase,'restore')
    }
  })
}
