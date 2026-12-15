// Standalone test for either an extracted archive or a fresh developer build.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
const site=resolve(process.argv[2]||'')
const url=pathToFileURL(resolve(site,'index.html')).href
const pack=JSON.parse(await readFile(resolve(site,'pack.json'),'utf8'))
const browser=await chromium.launch()
const errors=[]
const widths=[320,390,690,691,768,1024,1041,1440]
function monitor(page){
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('Unexpected '+r.url())})
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(5000)
}
async function fit(page){
  for(const width of widths){
    await page.setViewportSize({width,height:870})
    const over=await page.evaluate(()=>[...document.querySelectorAll('body,main,header,.view,.card,.tools,.hero,.states,aside,dialog,details[open] pre,#columns article')]
      .filter(el=>el.offsetWidth && el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName))
    assert.deepEqual(over,[],page.url()+' '+width+' '+over.join(','))
  }
}
try{
  const page=await browser.newPage({offline:true,locale:'zh-TW'})
  monitor(page)
  await page.goto(url)
  const $=s=>page.locator(s)
  await fit(page)
  assert.equal(await $('.card').count(),pack.cases.length)
  if(pack.cases.some(item=>item.id==='night-wave')){
    const ids=await $('.card').evaluateAll(cards=>cards.map(c=>c.dataset.case))
    if(ids.includes('aerfield')){
      const groups=[
        ['corporate',['aerfield','hushform','portlane','margin']],
        ['saas',['relay','signal','sunday','foldform']]
      ]
      if(ids.includes('cuecast'))groups.unshift(
        ['production',['cuecast','cutline','takebook','mixroom']],
        ['backoffice',['stockroom','daymark','gatehouse','pulsegrid']])
      if(ids.includes('beacon')){
        const recent={
          fleet:['beacon','hostline','rackbay','meshview','greenbar'],
          login:['cove','keyring','daypost','portal','hearth'],
          production:['chroma','subtext','aircut','lumos','renderbay'],
          backoffice:['claims','dispatch','counter','shiftbook','remit'],
          corporate:['strataworks','lenslab','loopmill','arcspan','roastery'],
          saas:['dealroom','slotty','ledgerly','polyglot','flowkit']
        }
        for(const [group,expected] of groups)expected.unshift(...recent[group])
        groups.push(['fleet',recent.fleet],['login',recent.login])
        for(const [query,expected] of [['server',recent.fleet],['主機監控',recent.fleet],
          ['login',recent.login],['登入頁面風格',recent.login],['SSO',['portal']],['OTP',['daypost']],['GPU',['greenbar']]]){
          await $('.search input').fill(query)
          assert.deepEqual(await $('.card:visible').evaluateAll(cards=>cards.map(e=>e.dataset.case)),expected,query)
        }
        await $('#reset').click()
      }
      for(const [group,expected] of groups){
        await $('select[name=page]').selectOption(group)
        assert.deepEqual(await $('.card:visible').evaluateAll(cards=>cards.map(e=>e.dataset.case)),expected)
      }
      await $('#reset').click()
      await $('.search input').fill('SaaS 內部便條')
      assert.equal(await $('.card:visible').getAttribute('data-case'),'sunday')
      await $('#reset').click()
    }
    if(ids.includes('tavola'))assert.deepEqual(ids.filter(id=>['tavola','wild-coast','forma','paper-isle'].includes(id)),['tavola','wild-coast','forma','paper-isle'])
    assert.deepEqual(ids.filter(id=>['mist-lodge','sunzip','night-wave'].includes(id)),
      ['mist-lodge','sunzip','night-wave'])
    assert.equal(await $('.card .swatches circle').count(),pack.cases.length*3)
    await $('select[name=style]').selectOption('neon')
    assert.deepEqual(await $('.card:visible').evaluateAll(cards=>cards.map(e=>e.dataset.case)),
      ids.includes('beacon')?['greenbar','keyring','lumos','lenslab','flowkit','night-wave']:['night-wave'])
    await $('#reset').click()
    await $('.search input').fill('普普撞色')
    assert.equal(await $('.card:visible').getAttribute('data-case'),'sunzip')
    await $('#reset').click()
  }
  for(const item of pack.cases){
    const data=JSON.parse(await readFile(resolve(site,'details',item.id+'.json'),'utf8'))
    const card=$('.card[data-case="'+item.id+'"]')
    assert.equal(await card.locator('.visit').getAttribute('href'),'examples/'+item.id+'/index.html')
    assert.ok(await card.locator('.shortcuts a').count()>=2)
    for (const link of await card.locator('.shortcuts a').all()) {
      assert.ok((await link.getAttribute('href')).startsWith('examples/'+item.id+'/index.html#'))
    }
    for(const name of data.files.filter(name=>name.endsWith('.webp'))){
      const original=await readFile(resolve('examples',item.id,name))
      assert.deepEqual(await readFile(resolve(site,'examples',item.id,name)),original)
    }
    if(data.files.includes('hero.webp')){
      const demo=await browser.newPage({offline:true})
      monitor(demo)
      await demo.goto(pathToFileURL(resolve(site,'examples',item.id,'index.html')).href)
      const images=demo.locator('img')
      assert.ok(await images.count(),item.id)
      await images.evaluateAll(list=>Promise.all(list.map(img=>img.decode())))
      await demo.close()
    }
    assert.deepEqual(data.states.map(s=>s.id),item.states)
    await $('.card[data-case="'+item.id+'"] .cover').click()
    // During navigation all views coexist until the detail script selects one.
    await page.waitForSelector('html.ready .view:visible')
    await page.evaluate(()=>document.fonts.ready)
    await fit(page)
    for(const state of data.states){
      await $('button[data-state="'+state.id+'"]').click()
      const pane=$('.view:visible')
      assert.equal(await pane.locator('.expect').innerText(),state.expect)
      assert.equal(await pane.locator('.try').getAttribute('href'),'../examples/'+item.id+'/index.html'+state.query)
      for(const [device,size] of [['desktop','1440x900'],['mobile','390x844']]){
        await $('button[data-device='+device+']').click()
        const shot=pane.locator('img:visible')
        assert.ok((await shot.getAttribute('src')).endsWith(item.id+'/'+state.id+'/'+size+'.png'))
        await shot.evaluate(img=>img.decode())
      }
      await pane.locator('summary').click()
      const code=pane.locator('details[open] code')
      await code.waitFor({state:'visible'})
      assert.equal(await code.textContent(),state.excerpt)
      await fit(page)
    }
    await $('.back').click()
    await page.waitForSelector('.ready .cards')
    assert.equal(await page.evaluate(()=>document.activeElement.closest('[data-case]')?.dataset.case),item.id)
  }
  await page.goto(url)
  const box=$('.search input')
  if(pack.cases.some(c=>c.id==='folio')){
    await box.fill('PoRtFoLiO')
    assert.equal(await $('.card:visible').count(),1)
    assert.equal(await $('.card:visible').getAttribute('data-case'),'folio')
  }
  await box.fill('找不到這個案例')
  assert.ok(await $('#none').isVisible())
  await $('#none button').click()
  assert.ok(await box.evaluate(el=>el===document.activeElement))
  await page.setViewportSize({width:390,height:844})
  await $('.toggle').click()
  await $('select[name=industry]').selectOption('operations')
  assert.equal(await $('.card:visible').count(),1)
  await $('select[name=state]').selectOption('retry')
  await $('.card:visible .cover').click()
  // Static HTML exposes every state and an empty form before gallery.js
  // restores the saved selection. Wait for both pages to finish that step.
  await $('html.ready #view-retry').waitFor({state:'visible'})
  await $('.back').click()
  await $('html.ready .cards').waitFor({state:'visible'})
  assert.equal(await $('select[name=industry]').inputValue(),'operations')
  assert.equal(await $('select[name=state]').inputValue(),'retry')
  assert.equal(await page.evaluate(()=>document.activeElement.closest('[data-case]')?.dataset.case),'filters')
  await $('.card:visible input').check()
  await $('.toggle').click()
  await $('#reset').click()
  await $('[data-case=exhibition] input').check()
  await $('[data-case=market-cart] input').check()
  assert.equal(await $('.card input:checked').count(),3)
  if(pack.cases.length>3)assert.equal(await $('.card input:disabled').count(),pack.cases.length-3)
  await box.fill('額滿')
  const omitted=await $('[data-case=market-cart] h2 a').textContent()
  await $('.selected button').filter({hasText:omitted.trim()}).click()
  assert.ok(await $('[data-case=filters] input').isChecked())
  assert.equal(await $('.card input:checked').count(),2)
  await $('#pair').focus()
  await page.keyboard.press('Enter')
  assert.equal(await $('#columns article').count(),2)
  await $('select[name=shared]').selectOption('retry')
  assert.equal(await $('#columns .pictures img').count(),2)
  assert.match(await $('#columns').innerText(),/未提供此狀態/)
  await fit(page)
  await page.keyboard.press('Escape')
  assert.ok(await $('dialog').isHidden())
  assert.ok(await $('#pair').evaluate(el=>el===document.activeElement))
  const plain=await browser.newPage({offline:true,javaScriptEnabled:false})
  monitor(plain)
  await plain.goto(url)
  assert.equal(await plain.locator('.card:visible').count(),pack.cases.length)
  const first=await plain.locator('.card').first().getAttribute('data-case')
  await plain.locator('.card .cover').first().click()
  await plain.locator('.view').first().waitFor({state:'visible'})
  assert.equal(await plain.locator('.view:visible').count(),pack.cases.find(c=>c.id===first).states.length)
  assert.deepEqual(errors,[])
  console.log('Gallery passed:',pack.cases.length,'examples,',pack.cases.flatMap(c=>c.states).length,
    'states,',widths.length,'widths, mobile filters, compare, focus, offline and without JS')
}finally{await browser.close()}
