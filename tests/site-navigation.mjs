// Exercise frame reloads, mobile keyboard navigation and print outside the
// measurement loop. A preview change may not reset history or the current form.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {resolveEntry} from '../skills/designweave/scripts/color-query.mjs'
import {openPage,pool,settle,sha,environment} from '../benchmarks/colors/replay.mjs'
import {sources} from '../benchmarks/colors/site-sources.mjs'
import {reviewHash,reviewPath} from '../benchmarks/colors/site-review.mjs'

const {values:{candidate,batch,ids}}=parseArgs({options:{
  candidate:{type:'string'},batch:{type:'string'},ids:{type:'string'}}})
if(candidate)assert.match(candidate,/^F[2-6]$/)
const base=process.env.DW_COLORS||(candidate?'.artifacts/colors/'+candidate+'/preview':'dist/colors')
const {catalog,palette,baseline,build}=await sources(base)
const choice=palette.entries.find(e=>e.id==='deep-tide')
const paints=resolveEntry(choice)
const items=baseline.inventory.filter(i=>catalog.cases[i.id].tier==='full'&&
  (!(batch||candidate)||i.phase===(batch||candidate))&&(!ids||ids.split(',').includes(i.id)))
assert.ok(items.length&&(!ids||items.length===ids.split(',').length))
const rgb=hex=>'rgb('+hex.slice(1).match(/../g).map(h=>parseInt(h,16)).join(', ')+')'
const browser=await chromium.launch()
async function test({id,version,routes}){
  return openPage(browser,1440,900,async page=>{
    const url=pathToFileURL(resolve(base,'index.html'))
    url.hash=new URLSearchParams({site:id,id:choice.id,version:choice.version,caseVersion:version,theme:'dark'})
    await page.goto(url.href)
    await page.waitForFunction(id=>document.querySelector('#report').textContent.endsWith('深色 · '+id),id)
    await page.selectOption('#size','mobile')
    const frame=await (await page.locator('#frame').elementHandle()).contentFrame()
    const wait=theme=>frame.waitForFunction(theme=>document.documentElement.dataset.dwTheme===theme,theme)
    await wait('dark')
    await frame.waitForFunction(()=>innerWidth===390)
    const menu=frame.locator('[data-menu]')
    const hasMenu=await menu.count()>0
    const stage=frame.locator('[data-page]:visible')
    assert.equal(await stage.getAttribute('data-page'),'home')
    if(hasMenu){
      await menu.focus()
      await page.keyboard.press('Enter')
      const link=frame.locator('[data-nav] a:focus')
      await link.waitFor({state:'visible'})
      for(const mode of ['dark','light']){
        const values=paints[mode]
        const result=await frame.evaluate(({mode,values})=>{
          const first=document.activeElement
          if(!dwPreview.apply({mode,values}).ok||document.activeElement!==first)throw Error('Lost active menu item')
          const s=getComputedStyle(first)
          return [s.color,s.backgroundColor,s.outlineColor,parseFloat(s.outlineWidth)>=2]
        },{mode,values})
        assert.deepEqual(result,[rgb(values['text.link']),rgb(values['surface.panel']),rgb(values['focus.outer']),true])
      }
      await page.keyboard.press('Escape')
      assert.ok(await frame.locator('[data-menu]:focus').isVisible())
      assert.equal(await menu.getAttribute('aria-expanded'),'false')
      await frame.evaluate(values=>dwPreview.apply({mode:'dark',values}),paints.dark)
    }
    const dest=routes.find(s=>s!=='home')
    assert.ok(dest)
    await frame.evaluate(key=>{location.hash=key},dest)
    await frame.waitForFunction(key=>document.documentElement.dataset.view===key,dest)
    assert.equal(await stage.getAttribute('data-page'),dest)
    await wait('dark')
    await frame.evaluate(()=>history.back())
    await frame.waitForFunction(()=>document.documentElement.dataset.view==='home')
    await wait('dark')
    // The previous document is already loaded and dark. Wait for a new
    // document before checking that the gallery sent the theme again.
    const origin=await frame.evaluate(()=>performance.timeOrigin)
    await Promise.all([
      page.waitForEvent('framenavigated',child=>child===frame),
      frame.evaluate(()=>location.reload())
    ])
    await frame.waitForFunction(({id,origin})=>performance.timeOrigin!==origin&&
      document.readyState==='complete'&&window.dwBinding?.id===id&&
      document.documentElement.dataset.dwTheme==='dark',{id,origin})
    assert.equal(await frame.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),rgb(paints.dark['surface.page']))
    await page.selectOption('#size','desktop')
    await frame.waitForFunction(()=>innerWidth===1440)
    await settle(page)
    await page.emulateMedia({media:'print'})
    const paper=()=>frame.evaluate(()=>[...document.querySelectorAll('body,header,main,section,button,input,textarea,p')].map(el=>{
      const s=getComputedStyle(el)
      return [s.display,s.color,s.backgroundColor,s.borderTopColor]
    }))
    const before=sha(JSON.stringify(await paper()))
    await frame.evaluate(()=>dwPreview.clear())
    assert.equal(sha(JSON.stringify(await paper())),before,'Print affected '+id)
    return {id,hasMenu,history:dest,print:before}
  })
}
try{
  const rows=await pool(items,3,async site=>{
    try{return await test(site)}
    catch(error){throw Error(site.id+' '+error.message.slice(0,430),{cause:error})}
  })
  const dest=reviewPath(catalog.runtime,'navigation',{candidate,batch,ids})
  await mkdir(dest,{recursive:true})
  await writeFile(dest+'/'+(batch||candidate||'all')+'.json',
    JSON.stringify({runtime:catalog.runtime,review:await reviewHash(build),environment:environment(browser),rows},null,2)+'\n')
  console.log(rows.length,'gallery reloads, history and print comparisons,',rows.filter(r=>r.hasMenu).length,'keyboard menus')
}finally{await browser.close()}
