import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {host,warehouseAgent} from '../benchmarks/structural/sites.mjs'
import {rehearseStructural} from '../skills/designweave/scripts/sr-run.mjs'
import {restoreStructural} from '../skills/designweave/scripts/sr-transaction.mjs'
import {fileState} from '../skills/designweave/scripts/sr-files.mjs'
import {exclusive} from '../skills/designweave/scripts/auto-apply.mjs'

test('SR8 | a compiled warehouse rebuilds the actual selection, protects other work, then reverses the group',async()=>{
  const p=await host('react')
  const unchanged=await p.hash()
  let original,state
  const result=await rehearseStructural({...p,assist:warehouseAgent,budget:{screens:360},
    rehearsalStep:async({stage,trial})=>{
      if(stage==='selected'){
        original=await fileState(join(trial,'src/main.jsx'))
        await writeFile(join(trial,'local-notes.txt'),'unrelated edits')
      }
      if(stage==='written')state=await fileState(join(trial,'src/main.jsx'))
    }})
  assert.equal(result.status,'rehearsed',JSON.stringify(result))
  assert.equal(result.choice,'B')
  assert.equal(result.eligible,false)
  assert.deepEqual(result.files,[])
  assert.equal(result.trialFiles.length,2)
  assert.notEqual(state.hash,original.hash)
  assert.equal(state.mode,original.mode)
  assert.equal(await p.hash(),unchanged)
  assert.equal((await readdir(join(result.trial,'src'))).length,2)
  const args={root:result.trial,work:result.work,driverRoot:p.driverRoot,toolchain:p.toolchain}
  const preview=await restoreStructural(args)
  assert.equal(preview.active[0],'frontend')
  assert.deepEqual(await fileState(join(result.trial,'src/main.jsx')),state)
  await assert.rejects(restoreStructural({...args,root:p.root,write:true}),/disposable/)
  await assert.rejects(restoreStructural({...args,write:true,allowed:()=>false}),/authorization/)
  await exclusive({root:args.root,access:{id:'other'}},async()=>{
    await assert.rejects(restoreStructural({...args,write:true}),/Another site session/)
  })
  const restored=await restoreStructural({...args,write:true})
  assert.equal(restored.status,'restored',JSON.stringify(restored))
  assert.deepEqual((await restoreStructural(args)).remaining,[])
  const final=await fileState(join(result.trial,'src/main.jsx'))
  assert.equal(final.hash,original.hash)
  assert.equal(final.mode,original.mode)
  assert.deepEqual(await readdir(join(result.trial,'src')),['main.jsx'])
  assert.equal(await readFile(join(result.trial,'local-notes.txt'),'utf8'),'unrelated edits')
  assert.equal(await p.hash(),unchanged)
})
