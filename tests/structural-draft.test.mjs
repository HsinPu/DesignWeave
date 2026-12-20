import {test} from 'node:test'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {host,warehouseAgent} from '../benchmarks/structural/sites.mjs'
import {beginStudy,closeStudy,pointFor} from '../skills/designweave/scripts/sr-study.mjs'
import {prepareBlueprint} from '../skills/designweave/scripts/sr-plan.mjs'
import {createVariant,assertGenerated,readCopy,hostChecks} from '../skills/designweave/scripts/sr-transform.mjs'
import {smoke} from '../skills/designweave/scripts/sr-variants.mjs'
import {proveTask} from '../skills/designweave/scripts/sr-tasks.mjs'
import {isolate} from '../skills/designweave/scripts/sr-browser.mjs'

for(const kind of ['static','react','typed'])test('SR6 | '+kind+' writes only isolated copies, retains verified identity, focus, history and events',async()=>{
  const p=await host(kind)
  const before=await p.hash()
  const ctx=await beginStudy({...p,assist:warehouseAgent})
  try{
    const plan=await prepareBlueprint(ctx)
    assert.equal(plan.status,'planned')
    const signatures=new Set()
    for(const proposal of plan.proposals){
      const item=await createVariant(ctx,proposal.id)
      assert.equal(item.checks.types.status,kind==='typed'?'checked':'not-applicable')
      assert.ok(item.diff.every(d=>d.file!=='help.html'&&d.file!=='base.css'&&d.file!=='app.js'))
      signatures.add(item.view.id)
      const checks=await smoke(ctx,item)
      assert.equal(checks.filter(c=>c.evidence?.visited.length===3).length,2)
      const t=ctx.study.tasks[1]
      const replay=await proveTask(ctx.browser,item.view,t,pointFor(t.path,390))
      assert.equal(replay.hash,ctx.study.proofs.find(p=>p.task===t.id&&p.width===390).proof.hash)
      if(proposal.id==='B'){
        const test=await isolate(ctx.browser,item.view,pointFor('index.html',320),async page=>{
          const press=async selector=>page.locator(selector).click({timeout:1500})
          await press('#line02')
          assert.match(await page.locator('[data-dw-sr-context]').innerText(),/磅秤\s+02/)
          assert.doesNotMatch(await page.locator('[data-dw-sr-context]').innerText(),/C91/)
          await press('[data-dw-sr-panel="g1"] [data-dw-sr-jump]')
          await press('[data-dw-sr-resume]')
          assert.equal(await page.evaluate(()=>document.activeElement.id),'line02')
          await page.locator('#item02').evaluate(row=>row.dataset.lineId='09')
          await press('[data-dw-sr-panel="g1"] [data-dw-sr-jump]')
          await press('[data-dw-sr-resume]')
          assert.equal(await page.evaluate(()=>document.activeElement.dataset.dwSrPanel),'g1')
          assert.equal(await page.locator('[data-dw-sr-context]').textContent(),'')
          assert.equal(await page.locator('#line').textContent(),'C91-02')
          await press('#cancel')
          assert.equal(await page.evaluate(()=>document.activeElement.id),'line02')
          await press('#help')
          await page.goBack()
          assert.equal(await page.locator('h1').textContent(),'訂單逐行配貨')
          assert.equal(await page.evaluate(()=>location.hash),'')
        })
        assert.deepEqual(test.gaps,[])
        const altered=new Map(item.files)
        altered.set('base.css',Buffer.from('button{display:none}'))
        assert.throws(()=>assertGenerated(ctx,item,altered),/reproducible/)
        altered.set('../README.md',Buffer.from('bad'))
        assert.throws(()=>assertGenerated(ctx,item,altered),/relative/)
        await writeFile(join(item.folder,'other.js'),'x')
        await assert.rejects(readCopy(item.folder,item.hashes),/Unexpected/)
      }
    }
    assert.equal(signatures.size,3)
    assert.equal(await p.hash(),before)
    if(kind==='typed'){
      const invalid=new Map(ctx.tree.sources)
      invalid.set('src/main.tsx',Buffer.from('const age: number = "ten"'))
      await assert.rejects(hostChecks(ctx,invalid,'invalid'),/TS2322/)
    }
  }finally{await closeStudy(ctx)}
})
