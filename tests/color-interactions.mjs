import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {portableIndex} from '../skills/designweave/scripts/colors.mjs'
import {resolveEntry} from '../skills/designweave/scripts/color-query.mjs'
const root=resolve(process.env.DW_COLORS||'dist/colors')
const browser=await chromium.launch()
const index=await portableIndex()
const combinations=index.entries.flatMap(e=>Object.entries(resolveEntry(e)).map(([mode,values])=>({mode,values,id:e.id})))
const results=[],errors=[]
const path=file=>pathToFileURL(resolve(root,file)).href
try{
  for(const [key,selector] of [['cove','#sign .primary'],['beacon','#auto']]){
    for(const [width,height] of [[1440,900],[390,844]]){
      const page=await browser.newPage({locale:'zh-TW',viewport:{width,height},reducedMotion:'reduce',offline:true})
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(path('sites/'+key+'/preview.html'))
      const target=page.locator(selector)
      await target.scrollIntoViewIfNeeded()
      await page.mouse.move(0,0)
      for(const state of ['fill','hover','pressed']){
        if(state==='hover')await target.hover()
        if(state==='pressed')await page.mouse.down()
        const result=await target.evaluate((button,{state,combinations})=>{
          const css=code=>'rgb('+code.slice(1).match(/../g).map(c=>parseInt(c,16)).join(', ')+')'
          const before=button.outerHTML,focus=document.activeElement
          if(state==='pressed'&&!button.matches(':active'))throw Error('Missing active state')
          if(state==='hover'&&!button.matches(':hover'))throw Error('Missing hover state')
          for(const item of combinations){
            const applied=dwPreview.apply(item),s=getComputedStyle(button)
            if(!applied.ok||s.color!==css(item.values['action.on-fill'])||
              s.backgroundColor!==css(item.values['action.'+state])||focus!==document.activeElement)throw Error(item.id+' '+item.mode+' '+state)
          }
          dwPreview.clear()
          return before===button.outerHTML
        },{state,combinations})
        assert.equal(result,true)
        results.push({key,width,state,count:combinations.length})
      }
      await page.mouse.move(0,0)
      await page.mouse.up()
      // A stale binding or malformed value must revert to the unmodified site.
      assert.ok(await page.evaluate(({mode,values})=>{
        const initial=getComputedStyle(document.body).backgroundColor
        dwPreview.apply({mode,values})
        const bad=dwPreview.apply({mode,values:{...values,'text.body':'var(--bad)'}})
        const el=document.querySelector(window.dwBinding.anchors[0].selector)
        const duplicate=el.cloneNode(true)
        el.after(duplicate)
        const mismatch=dwPreview.apply({mode,values})
        duplicate.remove()
        return !bad.ok&&!mismatch.ok&&getComputedStyle(document.body).backgroundColor===initial
      },combinations[0]))
      await page.close()
    }
  }
  // Validate the 81 entry points through the actual host, on the file protocol.
  const catalog=JSON.parse((await readFile(root+'/catalog.js','utf8')).replace(/^window\.dwCatalog=/,''))
  const page=await browser.newPage({locale:'zh-TW',viewport:{width:1280,height:850},offline:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(6000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))errors.push(r.url().split('/').at(-1))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected external request')})
  await page.goto(path('index.html'))
  await page.click('[data-palette=deep-tide]')
  const preview=page.frameLocator('#frame')
  let count=0
  for(const entry of Object.values(catalog.cases)){
    if(entry.tier==='none')continue
    const id=entry.id
    if(await page.inputValue('#target')!==id)await page.selectOption('#target',id)
    await page.waitForFunction(id=>document.getElementById('report').textContent.endsWith(' · '+id),id)
    await page.click('[data-view=dark]')
    await page.waitForFunction(id=>document.getElementById('report').textContent.endsWith('深色 · '+id),id)
    assert.equal(await preview.locator('html').getAttribute('data-dw-theme'),'dark')
    await page.click('[data-view=original]')
    await page.waitForFunction(()=>document.getElementById('report').textContent.includes('還原'))
    assert.equal(await preview.locator('html').getAttribute('data-dw-theme'),null)
    await page.click('[data-view=light]')
    await page.waitForFunction(id=>document.getElementById('report').textContent.endsWith('淺色 · '+id),id)
    count++
  }
  assert.equal(count,81)
  assert.deepEqual(errors,[])
  const summary={chromium:browser.version(),offline:true,results,sites:count,
    buttonCells:results.reduce((sum,s)=>sum+s.count,0),errors}
  await mkdir('.artifacts/colors',{recursive:true})
  await writeFile('.artifacts/colors/interaction.json',JSON.stringify(summary,null,2)+'\n')
  console.log(count,'offline entries,',summary.buttonCells,'computed button states, invalid values and stale anchors rejected')
}finally{await browser.close()}
