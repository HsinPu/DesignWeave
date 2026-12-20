import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {textProbes,regressions} from '../skills/designweave/scripts/sr-text.mjs'
import {host} from '../benchmarks/structural/sites.mjs'
import {planSite} from '../skills/designweave/scripts/sr-plan.mjs'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('SR9 | doubling text and extending labels leave source intact and catch clipping independently of normal layout',async()=>{
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({offline:true,viewport:{width:320,height:844}})
    const ctx={access:{check:async()=>{}},deadline:Date.now()+10000,usage:{observations:0},limits:{observations:4}}
    await page.setContent('<main><h1>Title</h1><button style="color:black">Check the total</button></main>')
    const initial=await page.content()
    const a=await textProbes(ctx,page)
    assert.equal(await page.content(),initial)
    assert.deepEqual(regressions(a,a),[])
    await page.addStyleTag({content:'button{max-width:122px;white-space:nowrap;overflow:hidden}'})
    const b=await textProbes(ctx,page)
    assert.deepEqual(regressions(a,b),['zoom','long'])
    assert.throws(()=>regressions(a,b.slice(1)),/Missing/)
    assert.equal(ctx.usage.observations,4)
  }finally{await browser.close()}
})
test('SR9 | declared dark mode must stay in the matrix and cannot be dropped from obligations',async()=>{
  const p=await host('static',{'index.html':'<style>@media (prefers-color-scheme: dark){body{color:white;background:black}}</style>'+
    '<main><h1>Daily news</h1><section><h2>Top stories</h2></section><article><h2>Calendar</h2></article></main>'})
  const plan=await planSite(p)
  assert.equal(plan.status,'planned')
  const {obligations}=JSON.parse(await readFile(join(p.work,'blueprint.json')))
  assert.deepEqual(obligations.themes,['light','dark'])
  assert.equal(obligations.coverage.points,12)
  await assert.rejects(planSite({...p,work:join(p.dir,'other'),themes:['light']}),/dark scheme/)
})
