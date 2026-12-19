import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {originals,project} from '../benchmarks/auto/sites.mjs'
import {runAuto,restoreAuto} from '../skills/designweave/scripts/auto-redesign.mjs'
import {prepare} from '../skills/designweave/scripts/auto-plan.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
import {productStyles} from '../skills/designweave/scripts/auto-design.mjs'

const host={request:'使用 DesignWeave 全自動重構網站',synthetic:true}
const source={...originals.static,'index.html':originals.static['index.html']
  .replace('主機告警','訂單配貨明細').replace('資料庫叢集','待備貨').replaceAll('db-','PK-')}

test('P8 | a unique order-line reference reaches all three proposals, the original QA write path and restoration',async()=>{
  const p=await project(source)
  const before=await p.hash(),seen=[]
  const out=await runAuto({...p,...host,layout:({reference,id,css})=>{
    assert.equal(reference.caseId,'filters')
    assert.equal(reference.state,'fulfill')
    assert.match(reference.reason,/單號和行號/)
    assert.match(css,/tabular-nums slashed-zero/)
    seen.push(id)
  }})
  assert.equal(out.status,'applied',JSON.stringify(out))
  assert.deepEqual(seen,['A','B','C'])
  assert.equal(out.reportError,undefined)
  assert.match(await readFile(join(p.work,'report.html'),'utf8'),/單號和行號/)
  assert.equal(await readFile(join(p.root,'index.html'),'utf8'),source['index.html'])
  const css=await readFile(join(p.root,'watch.css'),'utf8')
  assert.match(css,/tabular-nums slashed-zero/)
  assert.doesNotMatch(css,/T-001|方格本|filters/)
  assert.equal((await restoreAuto(p.work,{...p,...host,write:true})).status,'restored')
  assert.equal(await p.hash(),before)
})

test('P8 | an explicit project rule suppresses workflow use in an automatic run',async()=>{
  const p=await project(source)
  const before=await p.hash()
  const ctx=await prepare({...p,...host,flagships:{projectRule:true}})
  try{
    assert.equal(ctx.product,undefined)
    assert.equal(productStyles(ctx),'')
    assert.equal(await p.hash(),before)
  }finally{await dispose(ctx)}
})
