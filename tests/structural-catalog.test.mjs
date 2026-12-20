import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile,rename} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {manage} from '../tools/install.mjs'
import {project} from '../benchmarks/auto/sites.mjs'
import {structuralCatalog,verifyCatalog} from '../skills/designweave/scripts/sr-catalog.mjs'

const direct={request:'使用 DesignWeave 全自動重構網站'}
test('SR3 | every design has two real measurements, every task has a distinct method and return path',async()=>{
  const data=await structuralCatalog(direct)
  assert.equal(data.entries.length,86)
  assert.equal(data.entries.reduce((n,e)=>n+2+2*e.flows.length,0),384)
  for(const e of data.entries){
    assert.ok(e.title&&e.version&&e.source)
    for(const flow of e.flows){
      assert.ok(flow.keys.length&&flow.roles.length&&flow.devices.length)
      assert.ok(flow.method&&flow.protect&&flow.check&&flow.recover)
      assert.ok(flow.measure.desktop.title>0&&flow.measure.mobile.title>0)
      for(const dep of flow.depends)assert.ok(e.flows.some(q=>q.revision===dep))
    }
  }
  const profiles=JSON.parse(await readFile('library/products/surfaces.json'))
  for(const p of profiles.entries){
    const row=data.entries.find(e=>e.id===p.id)
    for(const sample of p.samples){
      const found=[row.home,...row.flows.map(f=>f.measure)].find(m=>m.view===sample.view)
      const {width,view,...facts}=sample
      assert.deepEqual(found[width===390?'mobile':'desktop'],facts)
    }
  }
  await assert.rejects(verifyCatalog({...direct,skip:true},data.id),/catalog changed/)
})
test('SR3 | installed evidence rejects mixed revisions, missing views and forged dependencies, skip reads nothing',async()=>{
  const p=await project(),{target}=await manage('install',p.root)
  const {structuralCatalog:load}=await import(pathToFileURL(join(target,'scripts/sr-catalog.mjs')))
  const base=await load(direct)
  assert.equal(base.id,(await structuralCatalog(direct)).id)
  for(const filename of ['structural-index','flagship-ops','flagship-index','flagship-lock','extended-cases','cases','product-cases']){
    const file=join(target,'assets',filename+'.json')
    const raw=await readFile(file)
    await rename(file,file+'.hidden')
    await assert.rejects(load(direct))
    for(const denied of [{cases:false},{source:'page'},{flagships:{projectRule:true}},{request:'說明使用 DesignWeave 全自動重構網站'}])
      assert.equal((await load({...direct,...denied})).status,'skipped')
    const data=JSON.parse(raw)
    data.revoked=['beacon','ops@1.1.0']
    await writeFile(file,JSON.stringify(data))
    await assert.rejects(load(direct))
    await writeFile(file,raw)
  }
  assert.equal((await load(direct)).id,base.id)
})
