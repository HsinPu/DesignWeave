import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {fixture,offlinePage,hash} from '../benchmarks/ledger.mjs'

const local=file=>pathToFileURL(resolve(file)).href
async function session(job) {
  await mkdir('.artifacts/scenarios',{recursive:true})
  const browser=await chromium.launch()
  try {await job(browser)} finally {await browser.close()}
}
const noOverflow=async p=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)

test('B: sold-out, mobile and desktop reservations, change and restart',()=>session(async browser=>{
  for(const width of [320,390,1024,1440]) {
    const p=await browser.newPage({viewport:{width,height:900},locale:'zh-TW'})
    await p.goto(local('examples/exhibition/index.html'))
    await noOverflow(p)
    await p.screenshot({path:'.artifacts/scenarios/booking-'+width+'.png',fullPage:true})
    assert.equal(await p.locator('[name=date]').nth(1).isDisabled(),true)
    await p.click('#next')
    assert.equal(await p.locator('form').isVisible(),true)
    await p.locator('[name=date]').first().focus()
    await p.keyboard.press('Space')
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.locator('[name=date]').last().isChecked(),true)
    await p.keyboard.press('Tab')
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('Tab')
    await p.keyboard.press('Enter')
    await p.locator('#details').waitFor({state:'visible',timeout:2500})
    const student=await p.innerText('#details')
    assert.match(student,/4 月 10 日 14:00/)
    assert.match(student,/學生票 1 張.*120/)
    await p.click('#edit')
    assert.equal(await p.locator('[name=type]').last().isChecked(),true)
    await p.locator('[name=date]').first().check()
    await p.locator('[name=type]').first().check()
    await p.click('#next')
    await p.click('#confirm')
    assert.match(await p.innerText('#summary'),/4 月 3 日 10:00\n全票 1 張.*240/)
    await noOverflow(p)
    await p.click('#reset')
    assert.equal(await p.locator('[name=date]:checked').count(),0)
    await p.close()
  }
}))

test('C: fewer interactions, identical row IDs, busy, error, retry, cancel, empty, zoom and dark theme',()=>session(async browser=>{
  const url=local('examples/filters/index.html')
  const ids=p=>p.locator('tbody td:first-child').allTextContents()
  for(const width of [320,390,1440]){
    const p=await browser.newPage({viewport:{width,height:850},colorScheme:'dark',reducedMotion:'reduce'})
    const flows=[]
    for (const query of ['?original','']) {
      await p.goto(url+query)
      await noOverflow(p)
      assert.equal((await ids(p)).length,80)
      assert.equal(await p.getAttribute('html','data-theme'),'dark')
      let steps=0
      if (await p.isVisible('#open')) {await p.click('#open'); steps++}
      await p.fill('input','南港'); steps++
      await p.selectOption('select','待出貨'); steps++
      await p.click('#submit'); steps++
      await p.waitForSelector('form[aria-busy="false"]',{state:'attached'})
      flows.push({steps,rows:await ids(p)})
    }
    assert.deepEqual(flows[0].rows,flows[1].rows)
    assert.deepEqual(flows[1].rows,Array.from({length:14},(_,i)=>'T-'+String(i*6+1).padStart(3,'0')))
    assert.deepEqual(flows.map(f=>f.steps),[4,3])
    await p.screenshot({path:'.artifacts/scenarios/filters-'+width+'.png'})
    await p.evaluate(()=>document.documentElement.style.fontSize='200%')
    await noOverflow(p)
    assert.equal(await p.locator('#theme').evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
    await p.clock.install({time:new Date('2026-04-01T00:00:00Z')})
    await p.clock.pauseAt(new Date('2026-04-01T00:01:00Z'))
    await p.goto(url+'?failure')
    await p.keyboard.press('Tab') // theme
    await p.keyboard.press('Tab') // search
    assert.ok(await p.locator('input').evaluate(el=>el===document.activeElement))
    await p.keyboard.type('T-001')
    await p.keyboard.press('Enter')
    assert.equal(await p.getAttribute('form','aria-busy'),'true')
    await p.clock.runFor(400)
    await p.waitForSelector('#retry')
    assert.match(await p.innerText('[role=status]'),/失敗/)
    assert.equal((await ids(p)).length,80)
    assert.ok(await p.locator('#retry').evaluate(el=>el===document.activeElement))
    await p.keyboard.press('Enter')
    await p.clock.runFor(400)
    await p.waitForSelector('form[aria-busy="false"]')
    assert.deepEqual(await ids(p),['T-001'])
    await p.fill('input','NOT-FOUND')
    await p.click('#submit')
    await p.click('#cancel')
    await p.clock.runFor(420) // exceed the fixture's delayed response
    assert.deepEqual(await ids(p),['T-001'])
    assert.equal(await p.inputValue('input'),'T-001')
    await p.fill('input','NOT-FOUND')
    await p.click('#submit')
    await p.clock.runFor(400)
    await p.waitForSelector('form[aria-busy="false"]')
    assert.equal((await ids(p)).length,0)
    assert.match(await p.innerText('[role=status]'),/沒有符合/)
    await p.click('#theme')
    assert.equal(await p.getAttribute('html','data-theme'),'light')
    await noOverflow(p)
    await p.close()
  }
}))

test('D: reproduce the two review findings and retain the valid control without edits',()=>session(async browser=>{
  const file='benchmarks/fixtures/review/checkout.html'
  const before=hash(await readFile(file))
  const p=await browser.newPage()
  await p.goto(local(file))
  await p.locator('label').first().click()
  assert.equal(await p.evaluate(()=>document.activeElement.id),'receipt')
  assert.equal(await p.getByRole('textbox',{name:'電子郵件',exact:true}).count(),0)
  assert.equal(await p.getByRole('textbox',{name:'聯絡電話'}).count(),1)
  await p.keyboard.press('Tab')
  assert.equal(await p.evaluate(()=>document.activeElement.id),'phone')
  await p.keyboard.press('Tab')
  assert.equal(await p.evaluate(()=>document.activeElement.tagName==='BUTTON'),false)
  assert.equal(hash(await readFile(file)),before)
}))

test('E: replay isolated reports and distinguish component reuse from a project-only rule',()=>session(async browser=>{
  const files=await fixture()
  for(const group of ['mapping','control']) {
    files['reports.html']=await readFile('benchmarks/fixtures/memory/'+group+'.html.txt','utf8')
    for(const width of [320,1440]) {
      const p=await offlinePage(browser,files,width,900)
      await p.goto('https://fixture.test/reports.html')
      assert.equal(await p.innerText('.toolbar h1'),'月報表')
      assert.equal(await p.getByRole('button',{name:'匯出',exact:true}).count(),1)
      assert.equal(await p.locator('.toolbar .batch').count(),0)
      assert.deepEqual(await p.locator('.toolbar .format').allTextContents(),group==='mapping'?['CSV']:[])
      await noOverflow(p)
      await p.context().close()
    }
  }
}))
