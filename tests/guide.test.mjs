import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFile,stat} from 'node:fs/promises'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {lookup} from '../skills/designweave/scripts/cases.mjs'

test('offline planning pages: local links, section navigation and responsive tables',async()=>{
  const browser=await chromium.launch()
  try {
    const page=await browser.newPage({locale:'zh-TW'})
    const network=[]
    await page.route(/^https?:/,route=>{network.push(route.request().url());return route.abort()})
    for(const name of ['index','architecture','roadmap','evaluation',
                       'cases/index','cases/catalog','cases/selection','cases/roadmap',
                       'colors/index','colors/model','colors/workflow','colors/roadmap']){
      const url=pathToFileURL(resolve('docs/planning/'+name+'.html'))
      await page.goto(url.href)
      if(name==='cases/selection'){
        const [input,shown]=(await page.locator('pre').allTextContents()).map(v=>JSON.parse(v))
        const out=await lookup(input)
        assert.equal(out.items.length,shown.items.length)
        for(const [k,v] of Object.entries(shown))if(k!=='items')assert.deepEqual(out[k],v)
        for(const [i,item] of shown.items.entries()){
          for(const [k,v] of Object.entries(item))assert.deepEqual(out.items[i][k],v)
        }
      }
      if(name==='cases/catalog'){
        const draft=JSON.parse(await page.locator('pre').filter({hasText:'schemaVersion'}).textContent())
        const original=JSON.parse(await readFile('library/cases/exhibition/case.json','utf8'))
        assert.deepEqual(draft,{...original,status:'draft'})
      }
      if(name==='colors/index'){
        const sample=page.locator('.samples')
        const colors=new Set()
        for(const id of ['tide','cedar','iris']){
          await page.locator('label[for="'+id+'"]').click()
          for(const dark of [true,false]){
            if(await page.locator('#night').isChecked()!==dark)await page.locator('label[for=night]').click()
            const {labels,rendered}=await sample.evaluate(el=>{
              const style=selector=>getComputedStyle(el.querySelector(selector))
              const hex=rgb=>'#'+rgb.match(/\d+/g).map(n=>Number(n).toString(16).padStart(2,'0')).join('').toUpperCase()
              const labels=[...el.querySelectorAll('.role-key code span')]
                .filter(n=>n.getClientRects().length).map(n=>n.textContent)
              const rendered=[style('.twins').backgroundColor,style('.login').backgroundColor,style('.login').color,
                style('.action').backgroundColor,style('.action').color,style('.warn em').color].map(hex)
              return {labels,rendered}
            })
            assert.deepEqual(labels,rendered,id+' dark='+dark)
            colors.add(rendered.join(','))
          }
        }
        assert.equal(colors.size,6)
        await page.focus('#iris')
        await page.keyboard.press('ArrowLeft')
        assert.equal(await page.locator('#cedar').isChecked(),true)
        await page.keyboard.press('Tab')
        await page.keyboard.press('Space')
        assert.equal(await page.locator('#night').isChecked(),true)
      }
      if(name==='colors/roadmap'){
        const sections=page.locator('#results details.verification')
        assert.equal(await sections.count(),2)
        for(const section of await sections.all()){
          await section.locator('summary').focus()
          await page.keyboard.press('Enter')
          assert.equal(await section.evaluate(el=>el.open),true)
        }
        const ids=await sections.locator('tbody tr th a').evaluateAll(a=>a.map(el=>el.getAttribute('href').split('/').at(-2)))
        const data=JSON.parse(await readFile('benchmarks/results/colors-c6.json','utf8'))
        assert.deepEqual(ids.sort(),data.detail.map(row=>row.id).sort())
        await page.emulateMedia({media:'print'})
        assert.equal(await sections.locator('tbody tr:visible').count(),81)
        assert.ok((await page.pdf({format:'A4'})).length>10000)
        await page.emulateMedia({media:'screen'})
      }
      const anchors=await page.locator('section').evaluateAll(nodes=>nodes.map(n=>'#'+n.id))
      assert.ok(anchors.length>0)
      for(const selector of ['.toc a','.mobile-toc a']){
        assert.deepEqual(await page.locator(selector).evaluateAll(links=>links.map(l=>l.hash)),anchors)
      }
      const links=await page.locator('[href]').evaluateAll(nodes=>nodes.map(a=>a.href))
      for(const href of links){
        const target=new URL(href)
        assert.equal(target.protocol,'file:')
        const file=fileURLToPath(target)
        assert.ok((await stat(file)).isFile())
        if(target.hash)assert.ok((await readFile(file,'utf8')).includes('id="'+target.hash.slice(1)+'"'),href)
      }
      for(const width of [320,390,720,721,1000,1001,1440]){
        await page.setViewportSize({width,height:900})
        const overflow=await page.evaluate(()=>[...document.querySelectorAll('body,main,section,td,pre,aside a,h1,h2')]
          .filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.tagName))
        assert.deepEqual(overflow,[],name+' at '+width)
      }
      await page.setViewportSize({width:320,height:820})
      await page.focus('.mobile-toc summary')
      await page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')
      await page.waitForURL(url.href+anchors[0],{timeout:2500})
    }
    assert.deepEqual(network,[])
  } finally {await browser.close()}
})
