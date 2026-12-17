import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {originals,project,sourceId} from '../benchmarks/auto/sites.mjs'

test('A0 | frozen sites and control oracle reject the same count with the wrong row',async()=>{
  const fixed=JSON.parse(await readFile('benchmarks/auto/frozen.json'))
  for(const [k,v] of Object.entries(originals))assert.equal(sourceId(v),fixed.sources[k])
  const browser=await chromium.launch()
  try{
    const original=originals.static
    for(const wrong of [false,true]){
      const files={...original}
      if(wrong)files['index.html']=files['index.html'].replace('b.textContent=','document.querySelector("#unit0").textContent=')
      const site=await project(files)
      const page=await browser.newPage({offline:true})
      for(const width of [390,1440]){
        await page.setViewportSize({width,height:850})
        await page.goto(pathToFileURL(join(site.root,'index.html')).href)
        await page.click('#unit1')
        const names=await page.locator('button').allTextContents()
        assert.equal(names.filter(x=>x==='已接手').length,1)
        assert.deepEqual(names,wrong?['已接手','接手']:['接手','已接手'])
      }
      assert.equal(await site.hash(),sourceId(files))
      await page.close()
    }
  }finally{await browser.close()}
})
