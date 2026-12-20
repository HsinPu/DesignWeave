import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {join,dirname} from 'node:path'
import {access} from 'node:fs/promises'

for(const kind of ['static','monitor'])test('SR9 | offline '+kind+' demo switches between four sites and their measured screens',async()=>{
  const monitor=kind==='monitor'
  const select=monitor?'#view12':'#line02',clear=monitor?'#clear':'#cancel'
  const field=monitor?'#focus':'#line'
  const {stdout}=await promisify(execFile)(process.execPath,['benchmarks/structural/demo.mjs',...(monitor?[kind]:[])],{windowsHide:true})
  const demo=JSON.parse(stdout)
  assert.equal(demo.status,'preview')
  assert.equal(demo.selection,'B')
  assert.equal(demo.writesToInput,false)
  assert.deepEqual(demo.remaining,['independent-visual-review'])
  assert.equal(demo.usage.screens,monitor?180:210)
  assert.deepEqual(demo.tasks,monitor?['node07','node12']:['line01','line02'])
  assert.equal(demo.references[0].id,monitor?'ops':'filters')
  assert.deepEqual(demo.references[0].axes,monitor?['operation']:['design','operation'])
  const browser=await chromium.launch()
  try{
    for(const width of [320,390,768,1024,1440]){
      const page=await browser.newPage({viewport:{width,height:950},offline:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
      await page.goto(pathToFileURL(demo.interactive).href)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      assert.match(await page.locator('.tally').innerText(),/86/)
      for(const name of ['B','A','C','original']){
        const button=page.locator('[data-page="'+name+'"]')
        if(name!=='B')await button.press('Enter')
        assert.equal(await button.getAttribute('aria-pressed'),'true')
        assert.equal(await page.locator('[data-page][aria-pressed=true]').count(),1)
        const frame=page.frames().at(-1)
        const folder=name==='original'?name:'copies/'+name
        await frame.waitForURL('**/'+folder+'/index.html')
        assert.equal(await page.locator('#open').getAttribute('href'),folder+'/index.html')
        await frame.locator(select).waitFor()
        assert.ok(await frame.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
        if(monitor){
          await frame.locator('#view07').click()
          assert.equal(await frame.locator('#temp').innerText(),'64 °C')
          assert.equal(await frame.locator(field).innerText(),'tw-07 / GPU-0 / S742 / 10:35')
        }
        await frame.locator(select).click()
        assert.equal(await frame.locator(field).innerText(),monitor?'tw-12 / GPU-0 / S743 / 10:35':'C91-02')
        if(monitor){
          assert.equal(await frame.locator('#temp').innerText(),'89 °C')
          assert.equal(await frame.locator('#view07').getAttribute('aria-pressed'),'false')
          assert.deepEqual(await frame.locator('#plot span').evaluateAll(bars=>bars.map(b=>parseInt(b.style.height,10))),
            [34,71,73,81,80,83,88,89,84,82])
        }
        assert.ok(await frame.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
        await frame.locator(clear).click()
        assert.equal(await frame.locator(field).innerText(),monitor?'尚未選取主機':'待選取')
        assert.equal(await frame.evaluate(()=>document.activeElement.id),select.slice(1))
        for(const href of await page.locator('a[href]').evaluateAll(as=>as.map(a=>a.getAttribute('href')))){
          await access(join(dirname(demo.interactive),href))
        }
        for(const id of ['desktop','mobile']){
          const image=await page.locator('#'+id).getAttribute('href')
          assert.ok(image.startsWith('screens/'+(name==='original'?'before':name)+'/'))
          assert.ok(image.includes(id==='desktop'?'-1440-':'-320-'))
        }
      }
      if(width>600){
        await page.locator('[data-size=narrow]').click()
        assert.equal(await page.locator('iframe').evaluate(i=>i.offsetWidth),390)
        await page.locator('[data-size=full]').click()
      }
      assert.deepEqual(errors,[])
      await page.close()
    }
  }finally{await browser.close()}
})
