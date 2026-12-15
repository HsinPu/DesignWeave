// Stateful samples at both sizes. Compare the actual rendered work, retaining
// only local hashes and screenshots. Use disposable demo inputs throughout.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {resolveEntry} from '../skills/designweave/scripts/color-query.mjs'
import {openPage,pool,settle,sha,environment,devices} from '../benchmarks/colors/replay.mjs'
import {artifactDir,sources} from '../benchmarks/colors/site-sources.mjs'

const {values:{candidate,batch}}=parseArgs({options:{candidate:{type:'string'},batch:{type:'string'}}})
if(candidate)assert.match(candidate,/^F[2-6]$/)
const base=process.env.DW_COLORS||(candidate?'.artifacts/colors/'+candidate+'/preview':'dist/colors')
const {catalog,palette,baseline}=await sources(base)
const colors=resolveEntry(palette.entries.find(e=>e.id==='deep-tide'))
const dest=artifactDir(catalog.runtime,'content')
const paint=async(page,mode)=>{
  const result=await page.evaluate(({mode,values})=>values?dwPreview.apply({mode,values}):dwPreview.clear(),{mode,values:colors[mode]})
  assert.equal(result.ok,true)
  await settle(page)
}
const go=async(page,key)=>{
  await page.evaluate(key=>{location.hash=key},key)
  await page.waitForFunction(k=>document.documentElement.dataset.view===k,key)
}
const scenarios={}
const swatch=(p,s)=>p.locator(s).evaluate(el=>[el.dataset.theme,getComputedStyle(el).backgroundColor,getComputedStyle(el).color])

scenarios.chroma=async(p,pixels)=>{
  await p.selectOption('#preset','午夜藍')
  await p.fill('[data-param="2"]','42')
  for(let i=0;i<4;i++){
    await p.click('[data-clip="'+i+'"]')
    await pixels('#preview','still'+i,7)
    assert.equal(await p.inputValue('[data-param="2"]'),i?'100':'42')
  }
  await p.click('[data-clip="0"]')
  await go(p,'wipe')
  await paint(p,'dark')
  await p.fill('#wipe','40')
  // The vertical divider is an interface control. Compare both images up to it.
  await pixels('.split','wipe-original',5,[0,.4])
  await pixels('.split','wipe-graded',5,[.4,1])
  assert.equal(await p.inputValue('#wipe'),'40')
  assert.equal(await p.innerText('#ratio'),'60%')
  await paint(p,'light')
  await p.fill('#wipe','70')
  assert.equal(await p.innerText('#ratio'),'30%')
}
scenarios.claims=async p=>{
  await paint(p,'dark')
  await p.click('#approve')
  await p.fill('#memo','請補收據。')
  const original=await p.innerText('#sum')
  await paint(p,'light')
  assert.equal(await p.inputValue('#memo'),'請補收據。')
  await p.click('#return')
  assert.match(await p.innerText('#status'),/1242 已退回/)
  await go(p,'archive')
  await paint(p,'dark')
  assert.equal(await p.locator('#records button').count(),2)
  assert.ok((await p.innerText('#records')).includes(original))
  assert.match(await p.innerText('#records'),/請補收據。/)
  await p.click('[data-undo="1242"]')
  assert.equal(await p.inputValue('#memo'),'請補收據。')
  await paint(p,'original')
  assert.equal(await p.innerText('#sum'),original)
  await go(p,'archive')
  assert.equal(await p.locator('#records button').count(),1)
}
scenarios.foldform=async(p,pixels)=>{
  await go(p,'build')
  for(const key of ['peach','lime','lilac']){
    await p.selectOption('#theme',key)
    const ink=await swatch(p,'#preview')
    assert.equal(ink[0],key)
    await pixels('#preview',key)
    await paint(p,'dark')
    await p.click('#editor button')
    await p.locator('#poll').waitFor()
    assert.deepEqual(await swatch(p,'#poll'),ink)
    await p.check('#choices [value="2"]')
    await p.fill('#comment','分支測試')
    await paint(p,'light')
    assert.deepEqual(await swatch(p,'#poll'),ink)
    assert.equal(await p.inputValue('#comment'),'分支測試')
    await paint(p,'original')
    await go(p,'build')
  }
}
scenarios.folio=async(p,pixels)=>{
  for(let i=0;i<3;i++){
    const btn=p.locator('[data-work="'+i+'"]')
    await btn.press('Enter')
    await p.locator('dialog').waitFor()
    await pixels('#large svg','print'+i)
    await paint(p,'dark')
    await p.click('#close')
    assert.ok(await btn.evaluate(el=>el===document.activeElement))
  }
}

const group=batch||candidate
const cases=baseline.inventory.filter(i=>scenarios[i.id]&&(!group||i.phase===group))
assert.ok(cases.length)
const browser=await chromium.launch()
try{
  await mkdir(dest,{recursive:true})
  const rows=await pool(cases.flatMap(i=>devices.map(([w,h])=>[i.id,w,h])),2,async ([id,w,h])=>{
    return openPage(browser,w,h,async p=>{
      await p.goto(pathToFileURL(resolve(base,'sites',id,'preview.html')).href)
      await p.evaluate(()=>document.fonts.ready)
      const art={}
      // Inset excludes UI selection rings, borders and clipping at rounded corners.
      async function pixels(selector,name,inset=5,[from,to]=[0,1]){
        const el=typeof selector==='string'?p.locator(selector):selector
        const evidence={}
        for(const mode of ['original','light','dark','restored']){
          await paint(p,mode)
          await el.scrollIntoViewIfNeeded()
          await p.mouse.move(0,0)
          await settle(p)
          const {x,y,width,height}=await el.boundingBox()
          const size=await p.viewportSize()
          const x1=Math.ceil(Math.max(0,x+from*width)+inset),y1=Math.ceil(Math.max(0,y)+inset)
          const x2=Math.floor(Math.min(size.width,x+to*width)-inset)
          const y2=Math.floor(Math.min(size.height,y+height)-inset)
          assert.ok(x2-x1>=10&&y2-y1>=10,name+' sample too small')
          const clip={x:x1,y:y1,width:x2-x1,height:y2-y1}
          const file=id+'-'+w+'-'+name+'-'+mode+'.png'
          const bytes=await p.screenshot({path:dest+'/'+file,clip,caret:'hide',animations:'disabled'})
          const hash=sha(bytes)
          evidence[mode]={file,clip,hash}
          assert.deepEqual(clip,evidence.original.clip)
          assert.equal(hash,evidence.original.hash,id+' '+w+' '+name+' changed '+mode)
        }
        art[name]=evidence
      }
      try{await scenarios[id](p,pixels)}
      catch(error){throw Error(id+' '+w+' '+error.message.slice(0,460),{cause:error})}
      return {id,w,art}
    })
  })
  await writeFile(dest+'/'+(group||'all')+'.json',
    JSON.stringify({runtime:catalog.runtime,environment:environment(browser),rows},null,2)+'\n')
  console.log(cases.length,'scenarios in both viewports,',rows.reduce((v,r)=>v+Object.keys(r.art).length,0),'pixel comparisons in four modes')
}finally{await browser.close()}
