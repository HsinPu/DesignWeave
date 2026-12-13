import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {step} from '../skills/designweave/scripts/check.mjs'

const source=resolve(process.env.DESIGNWEAVE_TEST_SITES || 'examples')
const home=key=>pathToFileURL(resolve(source,key,'index.html')).href
const viewport=width=>({width,height:width<760?844:900})
const sites=await readdir('library/cases')
const go=async(page,key,view)=>{
  await page.goto(home(key)+'#'+view)
  await page.locator('html[data-view="'+view+'"]').waitFor()
}
async function offline(t,width=390) {
  const browser=await chromium.launch()
  const errors=[]
  t.after(async()=>{await browser.close();assert.deepEqual(errors,[])})
  const page=await browser.newPage({offline:true,locale:'zh-TW',viewport:viewport(width),reducedMotion:'reduce'})
  page.on('request',request=>{if(!request.url().startsWith('file:'))errors.push(request.url())})
  page.on('requestfailed',request=>errors.push(request.url()))
  page.on('pageerror',error=>errors.push(page.url()+': '+error.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(page.url()+': '+msg.text())})
  page.setDefaultTimeout(6000)
  return page
}

test('every site has independent pages, working history, keyboard navigation and local artwork',async t=>{
  const page=await offline(t)
  let views=0
  for(const key of sites){
    const url=home(key)
    await page.setViewportSize(viewport(390))
    await page.goto(url)
    const title=await page.title()
    const info=await page.evaluate(()=>{
      const ids=[...document.querySelectorAll('[id]')].map(el=>el.id)
      const pages=[...document.querySelectorAll('[data-page]')].map(el=>el.dataset.page)
      const links=[...document.querySelectorAll('a[href^="#"]')].map(a=>a.hash.slice(1))
      return {pages,duplicates:ids.filter((id,i)=>ids.indexOf(id)!==i),
        broken:links.filter(id=>!pages.includes(id)&&!ids.includes(id))}
    })
    assert.ok(info.pages.includes('home') && info.pages.length>=4,key)
    assert.equal(info.pages.length,new Set(info.pages).size,key)
    assert.deepEqual(info.duplicates,[],key)
    assert.deepEqual(info.broken,[],key)
    const menu=page.locator('[data-menu]')
    if(await menu.count()){
      await menu.focus()
      await page.keyboard.press('Enter')
      assert.ok(await page.locator('[data-nav] a:focus').isVisible(),key)
      await page.keyboard.press('Escape')
      assert.ok(await page.locator('[data-menu]:focus').isVisible(),key)
      assert.equal(await menu.getAttribute('aria-expanded'),'false',key)
      await menu.click()
    }
    const link=page.locator('nav a:visible:not([href="#home"])').first()
    const hash=await link.getAttribute('href')
    await link.click()
    await page.waitForURL(url+hash)
    if(await menu.count())await page.locator('[data-nav]').waitFor({state:'hidden'})
    await page.goBack()
    await page.locator('[data-page=home]').waitFor({state:'visible'})
    assert.equal(await page.title(),title)
    for(const view of info.pages) {
      ++views
      await go(page,key,view)
      const active=page.locator('[data-page]:visible')
      assert.equal(await active.getAttribute('data-page'),view)
      assert.ok((await active.innerText()).trim(),key+'/'+view)
      if(view!=='home')assert.notEqual(await page.title(),title,key+'/'+view)
      await page.evaluate(async()=>{
        await document.fonts.ready
        await Promise.all([...document.images].filter(i=>i.offsetWidth).map(i=>i.decode()))
        for(const el of document.querySelectorAll('.plate')){
          if(!el.offsetWidth)continue
          const image=new Image()
          image.src=getComputedStyle(el,'::before').backgroundImage.slice(5,-2)
          await image.decode()
        }
      })
      for(const width of [320,390,760,761,1024,1440]){
        await page.setViewportSize(viewport(width))
        const over=await page.evaluate(()=>[...document.querySelectorAll('html,header,nav,main,[data-page],section,h1,h2,button,label,footer')]
          .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.className||el.tagName))
        assert.deepEqual(over,[],key+'/'+view+' at '+width)
      }
    }
  }
  t.diagnostic(sites.length+' sites, '+views+' views')
})

test('direct entry and local history preserve the right book and reading position',async t=>{
  const page=await offline(t)
  await go(page,'paper-isle','cat')
  await page.locator('[data-save=cat]').click()
  await page.locator('[data-page=cat] .next').click()
  await page.reload()
  assert.equal(await page.innerText('[data-page=cat] .turns b'),'2 / 3')
  await page.locator('[data-page=cat] .next').click()
  assert.ok(await page.locator('[data-page=cat] .next').isDisabled())
  await go(page,'paper-isle','shelf')
  assert.match(await page.innerText('#bookmarks'),/接續第 3 頁/)
  await page.locator('#bookmarks button').click()
  await page.reload()
  assert.equal(await page.locator('#bookmarks button').count(),0)
  await page.evaluate(()=>localStorage.setItem('designweave.paper-isle.v1','{"cat":-200,"bike":"x"}'))
  await page.reload()
  assert.equal(await page.locator('#bookmarks button').count(),0)
})

test('invites cannot repeat, read-only roles cannot remove members, and a withdrawal frees the slot',async t=>{
  const page=await offline(t,320)
  await page.goto(home('team-setup'))
  for(let i=0;i<2;++i) {
    if(i)await page.locator('#another').click()
    await page.locator('#next').click()
    await page.locator('#invite').click()
    await page.locator('#done a').click()
    await page.locator('[data-page=members]').waitFor({state:'visible'})
  }
  assert.equal(await page.locator('#members-list .member').count(),2)
  assert.ok(await page.locator('#another').isHidden())
  await page.selectOption('#account','viewer')
  assert.equal(await page.locator('#members-list button:enabled').count(),0)
  await page.selectOption('#account','owner')
  await page.locator('#members-list .soft').first().click()
  await page.locator('#another').click()
  await page.locator('[data-page=home]').waitFor({state:'visible'})
  assert.equal(await page.locator('[name=person]:visible').count(),1)
  assert.ok(await page.locator('[value="江岑"]').isChecked())
})

test('each registered flow uses shared files and the same local site as the gallery',async()=>{
  for(const key of sites){
    const plan=JSON.parse(await readFile('examples/'+key+'/check.json','utf8'))
    assert.ok(plan.files.includes('examples/site.js')&&plan.files.includes('examples/site.css'))
    for(const flow of plan.cases)assert.equal(flow.path,'examples/'+key+'/index.html')
  }
})

test('gallery shortcuts go straight to their intended view and keep the chosen group and device on return',async t=>{
  const page=await offline(t)
  const gallery=pathToFileURL(resolve(source,'index.html')).href
  await page.goto(gallery)
  const links=await page.locator('article').evaluateAll(cards=>cards.map(card=>({
    key:card.dataset.case, targets:[...card.querySelectorAll('.shortcuts a')].map(a=>a.hash.slice(1))
  })))
  assert.deepEqual(links.map(link=>link.key).sort(),sites.toSorted())
  for(const {key,targets} of links){
    assert.ok(targets.length>=2,key)
    assert.equal(new Set(targets).size,targets.length,key)
    for(const name of targets){
      const shortcut=page.locator('[data-case="'+key+'"] .shortcuts [href$="#'+name+'"]')
      assert.equal(await shortcut.getAttribute('href'),key+'/index.html#'+name)
      await shortcut.click()
      await page.locator('[data-page="'+name+'"]').waitFor({state:'visible'})
      assert.equal(await page.evaluate(()=>document.documentElement.dataset.view),name,key)
      await page.goBack()
      await shortcut.waitFor({state:'visible'})
    }
  }
  await page.locator('[data-group="本期新作"]').click()
  await page.locator('[data-mode=mobile]').click()
  await page.locator('[data-case=paper-isle] [href$="#ferry"]').click()
  await page.locator('[data-page=ferry]').waitFor({state:'visible'})
  await page.goBack()
  await page.locator('body[data-device=mobile]').waitFor()
  assert.equal(await page.locator('article:visible').count(),4)
  assert.equal(await page.locator('[data-group="本期新作"]').getAttribute('aria-pressed'),'true')
})

test('print actions keep the reviewed content and hide the site navigation',async t=>{
  const page=await offline(t,1200)
  // Intercept only the local print dialog. The PDF is rendered in memory by Chromium.
  await page.addInitScript(()=>{window.print=()=>{window.requestedPrint=true}})
  for(const [key,state] of Object.entries({
    'wild-coast':'itinerary','mist-lodge':'itinerary',tavola:'done',exhibition:'pass',
    'paper-isle':'event',folio:'commission',forma:'review'
  })){
    const example=JSON.parse(await readFile('library/cases/'+key+'/case.json','utf8'))
    const scenario=example.states.find(s=>s.id===state)
    const plan=JSON.parse(await readFile('examples/'+key+'/check.json','utf8'))
    const flow=plan.cases.find(c=>c.id===scenario.test)
    await page.emulateMedia({media:'screen'})
    await page.goto(home(key))
    for(const instruction of flow.steps.slice(0,scenario.step))await step(page,instruction,6000)
    await page.locator('[data-print]:visible').click()
    assert.ok(await page.evaluate(()=>window.requestedPrint),key)
    await page.emulateMedia({media:'print'})
    assert.equal(await page.locator('header:visible,footer:visible,[data-print]:visible').count(),0,key)
    await step(page,scenario.assert,6000)
    assert.ok((await page.pdf({format:'A4',preferCSSPageSize:true})).length>1000,key)
  }
})
