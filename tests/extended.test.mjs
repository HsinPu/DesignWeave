import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const base=new URL('../examples/extended/index.html',import.meta.url)
const data=JSON.parse(await readFile(new URL('../library/extended/workflows.json',import.meta.url)))
const scenarios=JSON.parse(await readFile(new URL('../benchmarks/extended/scenarios.json',import.meta.url)))

test('Advanced cases | unique tasks have an original, a recovery and independent assertions',async()=>{
  const legacy=JSON.parse(await readFile(new URL('../skills/designweave/assets/cases.json',import.meta.url)))
  assert.deepEqual(data.map(r=>r.id),Object.keys(scenarios))
  const catalog=JSON.parse((await readFile(new URL('catalog.js',base),'utf8')).split('window.WeaveExtension = ')[1])
  assert.deepEqual(data.map(r=>r.id),catalog.map(r=>r.id))
  for(const key of ['id','task','action','recover','pattern'])assert.equal(new Set(data.map(r=>r[key])).size,data.length)
  for(const row of data){
    assert.ok(legacy.entries.some(e=>e.id===row.id))
    const scenario=scenarios[row.id]
    assert.ok(scenario.error && scenario.final && scenario.try.length && scenario.check.length)
    assert.ok(!row.pattern.includes('<'))
  }
})

test('Advanced cases | search, full previews, return link, safe URLs and local keyboard navigation',async t=>{
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('requestfailed',req=>errors.push(req.url()))
  page.setDefaultTimeout(7000)
  await page.goto(base.href)
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:860})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  for(const size of ['desktop','mobile']){
    await page.click('[data-cmd='+size+']')
    assert.equal(await page.locator('.case').count(),data.length)
    const images=await page.locator('.visual img').evaluateAll(async imgs=>{
      for(const img of imgs)img.loading='eager'
      await Promise.all(imgs.map(img=>img.decode()))
      return imgs.map(i=>[i.naturalWidth,i.naturalHeight])
    })
    assert.ok(images.every(([w,h])=>size==='desktop'?w===1440&&h===900:w===390&&h===844))
  }
  await page.click('[data-group=systems]')
  await page.fill('input[type=search]','server 交班')
  assert.equal(await page.locator('.case').count(),1)
  await page.locator('#beacon .visual').focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('html[data-site=beacon]')
  await page.click('a[aria-label="回進階圖鑑"]')
  await page.waitForSelector('#beacon .visual:focus')
  assert.equal(await page.locator('.case').count(),1)
  assert.equal(await page.locator('.mobile').count(),1)
  await page.fill('input[type=search]','not-a-real-id-404')
  await page.click('[data-cmd=clear]')
  assert.equal(await page.locator('.case').count(),data.length)
  await page.goto(base.href+'?case=../../private&q='+encodeURIComponent('<img src=x>'))
  assert.ok(await page.locator('.missing').isVisible())
  assert.equal(await page.locator('img[src=x]').count(),0)
  assert.deepEqual(errors,[])
})
