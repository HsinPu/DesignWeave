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
                       'cases/index','cases/catalog','cases/selection','cases/roadmap']){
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
