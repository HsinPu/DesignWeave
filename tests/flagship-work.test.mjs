import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replay} from '../benchmarks/flagships/replay.mjs'

test('Flagship work | ten direct views, five operations and five independent negative controls',async()=>{
  const r=await replay(['work'],{sizes:[[390,844]],themes:['light']})
  assert.deepEqual([r.views,r.flows,r.faults],[10,5,5])
})

import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
test('Orbitlane | touch movement uses the same key and restores focus on the destination lane',async()=>{
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true,isMobile:true})
    page.setDefaultTimeout(4000)
    await page.goto(pathToFileURL(resolve('library/flagships/work/site/index.html')).href+'?task=work-02')
    await page.tap('[data-do=move][data-id=W-12]')
    assert.equal(await page.locator('#destination').inputValue(),'1')
    assert.equal(await page.locator('#after').inputValue(),'W-05')
    await page.tap('#confirm-move')
    assert.equal(await page.locator('#lane').inputValue(),'1')
    assert.deepEqual(await page.locator('.current [data-card]').evaluateAll(cards=>cards.map(e=>e.dataset.card)),['W-05','W-12'])
    assert.equal(await page.evaluate(()=>document.activeElement.id),'open-W-12')
  }finally{await browser.close()}
})

import {measureGroups} from '../skills/designweave/scripts/flagship-adopt.mjs'
import {recommend} from '../skills/designweave/scripts/flagships.mjs'
test('Flagship work | board position association requires the original values in one group',async()=>{
  const browser=await chromium.launch()
  try{
    const p=await browser.newPage({offline:true})
    const cells=["DEV-234","進行中","第 3 項"]
    const markup=items=>'<article>'+items.map(x=>'<span>'+x+'</span>').join('')+'</article>'
    await p.setContent('<main>'+markup(cells)+'</main>')
    const {groups}=await p.evaluate(measureGroups,[])
    assert.equal(groups.length,1)
    const slots=Object.keys(groups[0].items)
    const needs=[{id:'N1',text:"board position",flow:groups[0].flow}]
    const out=await recommend({mode:'create',enabled:true,needs,slots})
    assert.equal(out.use[0].site,'work')
    assert.equal((await recommend({mode:'create',enabled:true,needs,slots:slots.slice(1)})).blocked,true)
    await p.setContent('<main>'+markup(cells.slice(1))+markup(cells.slice(0,1))+'</main>')
    assert.equal((await p.evaluate(measureGroups,[])).groups.length,0)
  }finally{await browser.close()}
})
