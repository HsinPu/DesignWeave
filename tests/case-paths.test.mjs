import assert from 'node:assert/strict'
import {test} from 'node:test'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {evaluate} from '../benchmarks/case-search.mjs'

test('held-out case ranking observes the thresholds and abstains',async()=>{
  const report=await evaluate()
  assert.equal(report.action.summary.pass,true,JSON.stringify(report.action.summary))
})

test('additional paths in the five offline examples',async t=>{
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  async function open(id){
    const page=await browser.newPage({offline:true,viewport:{width:320,height:768},reducedMotion:'reduce'})
    const problems=[]
    page.on('pageerror',e=>problems.push(e.message))
    page.on('request',req=>{if(!req.url().startsWith('file:'))problems.push(req.resourceType())})
    t.after(async()=>{await page.close();assert.deepEqual(problems,[])})
    page.setDefaultTimeout(4500)
    await page.goto(pathToFileURL(resolve('examples',id,'index.html')).href)
    return page
  }
  await t.test('escape returns to the actual trigger after advancing',async()=>{
    const page=await open('folio')
    await page.click('[data-work="2"]')
    await page.click('#next')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('[data-work="2"]:focus').count(),1)
    assert.ok(await page.locator('dialog').isHidden())
  })
  await t.test('whitespace-only validation preserves existing input',async()=>{
    const page=await open('studio')
    await page.click('[data-kind="weekly"]')
    await page.fill('#place','   ')
    await page.fill('#idea','靠窗位置')
    await page.click('form button')
    assert.equal(await page.locator('#place:focus[aria-invalid=true]').count(),1)
    assert.equal(await page.inputValue('#idea'),'靠窗位置')
    await page.fill('#place','模擬商店')
    await page.click('form button')
    assert.match(await page.innerText('#result'),/空間週花/)
    await page.selectOption('#kind','table')
    assert.equal(await page.innerText('#result'),'')
  })
  await t.test('read-only before setup and after reaching role selection',async()=>{
    const page=await open('team-setup')
    await page.selectOption('#account','viewer')
    assert.ok(await page.isDisabled('#next'))
    await page.selectOption('#account','owner')
    await page.click('#next')
    await page.selectOption('#account','viewer')
    assert.ok(await page.isDisabled('#invite'))
    await page.click('#back')
    assert.ok(await page.isDisabled('#next'))
    assert.ok(await page.isHidden('#receipt'))
  })
  await t.test('late stream chunks are cancelled and cannot duplicate the next answer',async()=>{
    const page=await open('assistant')
    await page.clock.install()
    await page.click('#send')
    await page.fill('#draft','後續提問')
    await page.click('#stop')
    const partial=await page.innerText('#reply')
    await page.clock.runFor(5000)
    assert.equal(await page.innerText('#reply'),partial)
    assert.ok(await page.isHidden('#source'))
    await page.click('#retry')
    await page.clock.runFor(3000)
    assert.equal(await page.innerText('#status'),'已完成')
    assert.equal((await page.innerText('#reply')).split('週四').length,2)
    assert.equal(await page.inputValue('#draft'),'後續提問')
    await page.click('#send')
    assert.equal(await page.innerText('#question'),'後續提問')
    await page.clock.runFor(4000)
    assert.equal(await page.locator('article').count(),1)
    assert.equal(await page.innerText('#status'),'已完成')
  })
  await t.test('two undo batches restore order without losing a new selection',async()=>{
    const page=await open('file-desk')
    for(const id of ['plan','book']){
      await page.click('#'+id)
      await page.click('#trash')
    }
    await page.click('#print')
    await page.click('#undo')
    assert.ok(await page.isChecked('#print'))
    assert.ok(await page.isChecked('#book'))
    assert.equal(await page.locator('#plan').count(),0)
    await page.click('#undo')
    assert.equal(await page.locator('input:checked').count(),3)
    assert.deepEqual(await page.locator('#list input').evaluateAll(list=>list.map(i=>i.id)),['plan','book','print'])
    assert.ok(await page.isHidden('#undo'))
  })
})
