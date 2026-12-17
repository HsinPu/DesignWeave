import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replay} from '../benchmarks/flagships/replay.mjs'

test('Flagship cut | ten direct views, five operations and five independent negative controls',async()=>{
  const r=await replay(['cut'],{sizes:[[390,844]],themes:['light']})
  assert.deepEqual([r.views,r.flows,r.faults],[10,5,5])
})

import {chromium} from 'playwright'
import {testPage,original} from '../benchmarks/flagships/replay.mjs'
test('Takeframe | paused frames, playing state, panel sizing, project isolation and annotations',async()=>{
  const browser=await chromium.launch()
  try{
    const {p,$,hit,route,role,done}=await testPage(browser,original,'cut')
    assert.equal(await $('[data-do=audio]').getAttribute('aria-pressed'),'false')
    await p.focus('#ratio')
    await p.keyboard.press('ArrowRight')
    assert.equal(await $('#ratio').inputValue(),'51')
    await hit('play')
    await p.waitForFunction(()=>Number(document.querySelector('#jump').value)>126)
    const a=Number(await $('#jump').inputValue())
    await hit('theme')
    await p.waitForFunction(n=>Number(document.querySelector('#jump').value)>n,a)
    assert.equal(await $('[data-do=play]').getAttribute('aria-label'),'暫停')
    await hit('play')
    await hit('theme')
    const f=await $('#jump').inputValue()
    assert.ok(+f>125)
    await p.focus('#content')
    await p.keyboard.press('ArrowRight')
    assert.equal(+(await $('#jump').inputValue()),+f+1)
    await route('projects')
    await hit('project','2')
    await $('body[data-view=timeline]').waitFor()
    assert.equal(await $('#jump').inputValue(),'125')
    await route('projects')
    await hit('project','0')
    await $('body[data-view=timeline]').waitFor()
    assert.equal(+(await $('#jump').inputValue()),+f+1)
    await role('reviewer')
    await route('program')
    await p.fill('#remark','檢查下一幀的曝光')
    await p.click('#annotation button')
    assert.match(await $('main').innerText(),/檢查下一幀的曝光/)
    await route('timeline')
    assert.equal(await $('[data-do=split]').count(),0)
    await done()
  }finally{await browser.close()}
})

import {measureGroups} from '../skills/designweave/scripts/flagship-adopt.mjs'
import {recommend} from '../skills/designweave/scripts/flagships.mjs'
test('Flagship cut | source and program frame association requires the original values in one group',async()=>{
  const browser=await chromium.launch()
  try{
    const p=await browser.newPage({offline:true})
    const cells=["M-42","來源 51 幀","成片 81 幀"]
    const markup=items=>'<article>'+items.map(x=>'<span>'+x+'</span>').join('')+'</article>'
    await p.setContent('<main>'+markup(cells)+'</main>')
    const {groups}=await p.evaluate(measureGroups,[])
    assert.equal(groups.length,1)
    const slots=Object.keys(groups[0].items)
    const needs=[{id:'N1',text:"source and program frame",flow:groups[0].flow}]
    const out=await recommend({mode:'create',enabled:true,needs,slots})
    assert.equal(out.use[0].site,'cut')
    assert.equal((await recommend({mode:'create',enabled:true,needs,slots:slots.slice(1)})).blocked,true)
    await p.setContent('<main>'+markup(cells.slice(1))+markup(cells.slice(0,1))+'</main>')
    assert.equal((await p.evaluate(measureGroups,[])).groups.length,0)
  }finally{await browser.close()}
})
