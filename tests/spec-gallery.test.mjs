import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {main} from '../skills/designweave/scripts/spec.mjs'
import {sha} from '../skills/designweave/scripts/spec-model.mjs'

test('gallery loads live file previews and captured WebP in both sizes without remote assets',async t=>{
  assert.deepEqual((await main(['list','驗收'])).map(r=>r.id),['SP-07'])
  assert.deepEqual((await main(['list','api','ink'])),[])
  assert.equal((await main(['list','API']))[0].id,'SP-06')
  const temp=await mkdtemp(join(tmpdir(),'spec-gallery-'))
  t.after(()=>rm(temp,{recursive:true,force:true}))
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const errors=[]
  for(const mode of ['live','webp']){
    const out=join(temp,mode)
    const cmd=['gallery',out,...(mode==='webp'?['--screenshots']:[])]
    const {index}=await main(cmd)
    await assert.rejects(main(['gallery',out]),/new folder/)
    const p=await browser.newPage({offline:true})
    p.setDefaultTimeout(4500)
    p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await p.goto(pathToFileURL(index).href)
    assert.equal(await p.locator('article').count(),16)
    for(const [device,w,h] of [['desktop',1440,900],['mobile',390,844]]){
      await p.click('[data-device='+device+']')
      if(mode==='webp'){
        await p.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
        assert.ok(await p.locator('img').evaluateAll((els,[w,h])=>els.length===16&&els.every(img=>img.naturalWidth===w&&img.naturalHeight===h),[w,h]))
        const info=JSON.parse(await readFile(join(out,'gallery.json'))).capture
        assert.equal(Object.keys(info.images).length,32)
        for(const [name,meta] of Object.entries(info.images))assert.equal(sha(await readFile(join(out,name))),meta.sha256)
      }else{
        const frames=p.frames().filter(f=>f!==p.mainFrame())
        assert.equal(frames.length,16)
        for(const f of frames){
          assert.equal(await f.evaluate(()=>innerWidth),w)
          assert.equal(await f.locator('.rail').evaluate(el=>getComputedStyle(el).position),device==='mobile'?'static':'fixed')
        }
      }
      for(const width of [320,390,1440]){
        await p.setViewportSize({width,height:900})
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
    }
    await p.click('[data-device=flow]')
    assert.equal(new URL(p.url()).hash,'#flowcharts')
    assert.equal(await p.locator('.flow-sheet:visible').count(),16)
    assert.equal(await p.locator('.preview:visible').count(),0)
    assert.equal(await p.locator('.flow-sheet .pc-node:visible').count(),172)
    for(const width of [320,390,1440]){
      await p.setViewportSize({width,height:900})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await p.fill('input','配額足夠')
    assert.equal(await p.locator('article:visible').count(),1)
    const decision=p.locator('article:visible .pc-node[data-pick-node="P04"]')
    await decision.press('Enter')
    await p.waitForURL('**/SP-06/workflows.html#FL-01-node-P04')
    assert.ok((await p.locator('.pc-current h3').innerText()).includes('配額足夠'))
    await p.goto(pathToFileURL(index).href+'#flowcharts')
    assert.equal(await p.locator('[data-device=flow]').getAttribute('aria-pressed'),'true')
    await p.click('[data-device=desktop]')
    assert.equal(await p.locator('.preview:visible').count(),16)
    assert.equal(await p.locator('.flow-sheet:visible').count(),0)
    await p.click('[data-scope=special]')
    assert.equal(await p.locator('article:visible').count(),8)
    await p.fill('input','AsyncAPI')
    assert.deepEqual(await p.locator('article:visible .case').evaluateAll(a=>a.map(e=>e.getAttribute('href'))),['SP-12/index.html'])
    await p.click('[data-scope=classic]')
    assert.equal(await p.locator('article:visible').count(),0)
    await p.fill('input','nothing matches')
    await p.click('[data-reset]')
    await p.fill('input','告警')
    assert.equal(await p.locator('article:visible').count(),1)
    const nav=p.locator('article:visible nav a')
    assert.deepEqual(await nav.evaluateAll(els=>els.map(el=>el.getAttribute('href'))),
      ['requirements','workflows','api','acceptance'].map(k=>'SP-07/'+k+'.html'))
    await p.locator('article:visible a.case').press('Enter')
    await p.waitForURL('**/SP-07/index.html')
    await p.getByText('← 版型圖鑑').click()
    await p.waitForURL(pathToFileURL(index).href)
    await p.close()
  }
  assert.deepEqual(errors,[])
})
