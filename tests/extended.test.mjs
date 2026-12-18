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

test('Advanced cases | local audio requires an action and follows the active draft',async t=>{
  const browser=await chromium.launch({args:['--mute-audio']})
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const proto=AudioBufferSourceNode.prototype
    const start=proto.start,stop=proto.stop
    window.playbacks=[]
    window.stops=0
    proto.start=function(...args){
      const samples=this.buffer.getChannelData(0)
      let peak=0,total=0
      for(const value of samples){
        peak=Math.max(peak,Math.abs(value))
        total+=value*value
      }
      window.playbacks.push({peak,total,duration:this.buffer.duration})
      return start.apply(this,args)
    }
    proto.stop=function(...args){
      window.stops++
      return stop.apply(this,args)
    }
  })
  const count=()=>page.evaluate(()=>playbacks.length)
  const click=cmd=>page.locator('[data-cmd="'+cmd+'"]:visible').first().click()
  for(const id of ['orbital','night-wave']){
    await page.goto(base.href+'?case='+id)
    await page.waitForSelector('[data-cmd=listen]')
    await click('mode')
    assert.equal(await count(),0)
    await click('listen')
    await page.waitForFunction(()=>playbacks.length===1)
    await click('settings')
    await page.selectOption('#palette',{index:5})
    await page.keyboard.press('Escape')
    assert.equal(await count(),1)
    await click('silence')
    assert.equal(await page.evaluate(()=>stops),1)
    const first=await page.evaluate(()=>playbacks[0])
    assert.ok(first.peak>.01&&first.peak<.4&&first.total>1)
    assert.equal(first.duration,id==='orbital'?3:6)
    const sel=id==='orbital'?'band2':'fade'
    await page.locator('[data-field='+sel+']').fill('12')
    await click('listen')
    assert.equal(await count(),1)
    assert.match(await page.locator('[data-audio-status]').innerText(),/請先/)
    await page.locator('[data-field='+sel+']').fill('2')
    await click(id==='orbital'?'flat':'listen')
    await page.waitForFunction(()=>playbacks.length===2)
    assert.notEqual(await page.evaluate(()=>playbacks[1].total),first.total)
    await click('reset')
    await click('confirm-reset')
    await page.waitForFunction(()=>stops===2)
    assert.equal(await count(),2)
  }
  assert.deepEqual(errors,[])
})

test('Advanced cases | a 90-minute meeting fits and tagged notes stay out of the customer view',async t=>{
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true})
  page.setDefaultTimeout(5000)
  await page.goto(base.href+'?case=slotty')
  await page.click('[data-pick=length][data-value="3"]')
  await page.locator('.availability [data-value="32"]').last().click()
  assert.match(await page.locator('button:focus').getAttribute('aria-label'),/倫敦/)
  await page.click('[data-cmd=find-time]')
  await page.click('main [data-cmd=review]')
  await page.waitForSelector('[data-step=review]')
  assert.match(await page.locator('main').textContent(),/17:30 – 19:00/)
  await page.goto(base.href+'?case=sunday')
  await page.fill('[data-field=note0]','內部第一行\n內部第二行')
  await page.click('[data-cmd=misplace]')
  assert.doesNotMatch(await page.locator('.customer').innerText(),/內部/)
  await page.click('main [data-cmd=review]')
  await page.click('[data-cmd=fix]')
  assert.equal(await page.locator('[data-field=note0]').inputValue(),'內部第一行\n內部第二行')
  assert.doesNotMatch(await page.locator('[data-field=reply0]').inputValue(),/內部/)
})

test('Advanced cases | an invalid measurement survives selection and direct review attempts',async t=>{
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true,viewport:{width:360,height:720}})
  page.setDefaultTimeout(5000)
  await page.goto(base.href)
  await page.fill('input[type=search]','drift')
  await page.locator('#drift summary').click()
  assert.match(await page.locator('#drift details[open]').innerText(),/左右腳/)
  await page.locator('#drift .visual').click()
  const field=page.locator('[data-field=left]')
  await field.fill('390')
  await page.locator('[data-pick=allowance][data-value="5"]').click()
  await page.waitForSelector('#problem:visible')
  assert.equal(await field.inputValue(),'390')
  await page.evaluate(()=>{location.hash='review'})
  await page.waitForFunction(()=>location.hash==='#edit')
  assert.equal(await field.inputValue(),'390')
  assert.equal(await page.locator('[data-pick=allowance][aria-pressed=true]').getAttribute('data-value'),'10')
  await page.click('[data-cmd=fix]')
  assert.ok(await field.evaluate(el=>el===document.activeElement))
  await field.fill('246')
  await field.press('Enter')
  await page.waitForSelector('html[data-step=review]')
  await page.click('.utilities [data-cmd=settings]')
  assert.match(await page.locator('#settings').innerText(),/較長腳/)
  await page.keyboard.press('Escape')
  await page.goto(base.href+'?case=keyring#review')
  await page.waitForSelector('html[data-step=edit]')
  assert.equal(await page.locator('[data-cmd=commit]').count(),0)
})

test('Advanced cases | compare every original and extended screenshot in the filtered keyboard dialog',async t=>{
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:830}})
  page.setDefaultTimeout(7000)
  const failures=[]
  page.on('pageerror',e=>failures.push(e.message))
  page.on('requestfailed',r=>failures.push(r.url()))
  await page.goto(base.href+'?compare=beacon')
  const dialog=page.locator('#compare[open]')
  await dialog.waitFor()
  assert.equal(await dialog.locator('[data-cmd=dismiss]:focus').count(),1)
  for(const [device,width,height] of [['desktop',1440,900],['mobile',390,844]]){
    await dialog.locator('[data-cmd=compare-'+device+']').click()
    for(const row of data){
      const images=await dialog.locator('img').evaluateAll(async list=>Promise.all(list.map(async img=>{
        await img.decode()
        const {width,height}=img.getBoundingClientRect()
        return [img.getAttribute('src'),img.naturalWidth,img.naturalHeight,width,height,img.closest('a').href===img.src]
      })))
      const file='previews/'+row.id+'-'+device+'.webp'
      assert.deepEqual(images.map(i=>i[0]),['../'+file,file])
      assert.equal(images[0][1],width)
      assert.ok(images[0][2]>=height)
      assert.deepEqual(images[1].slice(1,3),[width,height])
      // Chromium rounds fractional grid tracks to 1/64 CSS pixel units.
      for(const k of [3,4])assert.ok(Math.abs(images[0][k]-images[1][k])<=1/32)
      assert.equal(images[0][5],images[1][5])
      assert.ok(images[0][3]>0&&images[0][4]>0&&images[0][5])
      const target=new URL(await dialog.locator('.open-task').getAttribute('href'),base)
      assert.equal(target.searchParams.get('case'),row.id)
      await page.keyboard.press('ArrowRight')
    }
  }
  await page.keyboard.press('Escape')
  await page.waitForSelector('#beacon [data-cmd=compare]:focus')
  await page.click('[data-group=systems]')
  await page.click('#beacon [data-cmd=compare]')
  await page.keyboard.press('ArrowLeft')
  assert.match(await dialog.locator('h2').innerText(),/批次派工/)
  for(const width of [320,390,480,720,768,1024,1440]){
    await page.setViewportSize({width,height:844})
    for(const mode of ['desktop','mobile']){
      await dialog.locator('[data-cmd=compare-'+mode+']').click()
      assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1))
    }
  }
  await page.keyboard.press('Escape')
  await page.waitForSelector('#greenbar [data-cmd=compare]:focus')
  await page.fill('input[type=search]','beacon')
  await page.click('#beacon [data-cmd=compare]')
  assert.equal(await dialog.locator('button:disabled').count(),2)
  await dialog.locator('.open-task').click()
  await page.waitForSelector('html[data-site=beacon] main h1')
  await page.click('.utilities a')
  await page.waitForSelector('#beacon .visual:focus')
  assert.equal(await page.locator('.case').count(),1)
  assert.deepEqual(failures,[])
})

test('Advanced cases | new samples preserve the prior timeline and login approval is consumed once',async t=>{
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true,viewport:{width:390,height:844}})
  page.setDefaultTimeout(6000)
  const click=cmd=>page.locator('[data-cmd="'+cmd+'"]:visible').first().click()
  await page.goto(base.href+'?case=beacon')
  await page.click('[data-pick=node][data-value="2"]')
  await page.click('[data-pick=scale][data-value="1"]')
  const readings=async()=> (await page.locator('.ops-chart').getAttribute('aria-label')).split('百分比 ')[1].split('、')
  const before=await readings()
  assert.equal(before.length,12)
  assert.equal(before.at(-1),'缺樣')
  await click('sample')
  const after=await readings()
  assert.deepEqual(after.slice(0,-1),before.slice(0,-1))
  assert.equal(after.at(-1),'58')
  await page.click('main [data-cmd=review]')
  await click('commit')
  await page.waitForSelector('.ticket')
  const record=await page.locator('.ticket .review-values').innerText()
  assert.match(record,/觀測時間\s*17:15/)
  assert.match(record,/nas-khh-01/)
  await click('again')
  await page.click('[data-pick=node][data-value="0"]')
  await click('records')
  await page.waitForSelector('.ticket')
  assert.equal(await page.locator('.ticket .review-values').innerText(),record)
  await page.goto(base.href+'?case=cove')
  await page.click('main [data-cmd=review]')
  await click('commit')
  await page.waitForSelector('.ticket')
  await page.goBack()
  await page.waitForSelector('html[data-step=edit]')
  assert.equal(await page.locator('[data-cmd=commit]').count(),0)
  await click('records')
  await page.waitForSelector('.ticket')
  assert.equal(await page.locator('.record').count(),1)
  await click('logout')
  await page.waitForSelector('html[data-step=edit]')
  await page.goBack()
  assert.equal(await page.locator('.ticket').count(),0)
})
