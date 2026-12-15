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

scenarios.loopmill=async(p,pixels)=>{
  for(let i=0;i<3;i++){
    const dot=p.locator('#dots button').nth(i)
    await dot.click()
    const material=await swatch(p,'#dots [aria-pressed=true]')
    // The largest corner radius is 90px. The 30px inset is inside the arc.
    await pixels('#hero','sample'+i,30)
    await paint(p,'dark')
    assert.equal((await swatch(p,'#dots [aria-pressed=true]'))[1],material[1])
    assert.equal(await dot.getAttribute('aria-label'),await p.getAttribute('#hero','aria-label'))
  }
  await go(p,'chips')
  await p.click('#stock [data-add="0"]')
  await p.click('#stock [data-add="1"]')
  await go(p,'kit')
  await paint(p,'light')
  await p.click('#tray [data-add="0"]')
  assert.equal(await p.locator('#tray .row').count(),1)
}
scenarios.stillwood=async(p,pixels)=>{
  await pixels('.spread .b','paper-chair',12)
  await go(p,'build')
  for(let i=0;i<3;i++){
    await p.locator('#set button').nth(i).click()
    const name=await p.innerText('#finish')
    await pixels('#pic','wood'+i,20)
    assert.equal(await p.innerText('#finish'),name)
  }
}
scenarios['paper-isle']=async(p,pixels)=>{
  await go(p,'ferry')
  const storage=()=>p.evaluate(()=>localStorage.getItem('designweave.paper-isle.v1'))
  const original=await storage()
  await pixels('[data-page=ferry] .plate','cover',40)
  await p.click('[data-save=ferry]')
  await paint(p,'dark')
  await p.click('[data-page=ferry] .next')
  const pageNo=await p.innerText('[data-page=ferry] .turns b')
  assert.match(pageNo,/^2 \//)
  await go(p,'shelf')
  await paint(p,'light')
  await p.click('#bookmarks a')
  assert.equal(await p.innerText('[data-page=ferry] .turns b'),pageNo)
  assert.equal(await storage(),original)
  await p.reload()
  assert.equal(await storage(),original)
  assert.equal(await p.innerText('#count'),'0')
}
scenarios['tea-day']=async p=>{
  await go(p,'leaves')
  await p.click('[data-tea="2"]')
  await p.selectOption('#infusion',{index:1})
  assert.equal(await p.innerText('#time'),'00:35')
  await p.click('#play')
  const end=await p.evaluate(()=>deadline)
  await paint(p,'dark')
  await p.waitForFunction(()=>document.querySelector('#time').innerText!=='00:35')
  await paint(p,'light')
  assert.equal(await p.evaluate(()=>deadline),end)
  assert.equal(await p.innerText('#status'),'浸泡中')
  await p.click('#play')
  await p.click('#write')
  await p.fill('#note','蜜香')
  await paint(p,'dark')
  assert.equal(await p.inputValue('#note'),'蜜香')
}
scenarios.parade=async(p,pixels)=>{
  await go(p,'visit')
  await pixels('#photo','postcard',20)
  for(let i=0;i<3;i++){
    await p.click('#mark')
    await paint(p,i===1?'dark':'light')
    assert.equal(await p.isDisabled('#mark'),true)
    assert.equal(await p.innerText('#badge'),(i+1)+'／3')
    await p.click('#next')
  }
  await go(p,'book')
  assert.ok(await p.isVisible('#letter'))
  assert.equal(await p.locator('#seals .taken').count(),3)
}
scenarios.sprout=async(p,pixels)=>{
  await go(p,'flora')
  await pixels(p.locator('#floraGrid .plate').first(),'plant',22)
  for(let i=0;i<3;i++)await p.click('#pack-'+i)
  await paint(p,'dark')
  if(await p.isEnabled('#pack-3')){
    await p.click('#pack-3')
    assert.match(await p.innerText('#msg'),/已滿/)
  }
  assert.equal(await p.locator('#floraGrid [aria-pressed=true]').count(),3)
  await p.click('#pack-1')
  await paint(p,'light')
  await p.click('#pack-3')
  await go(p,'pouch')
  assert.equal(await p.locator('#bagList .row').count(),3)
  assert.match(await p.innerText('#bagList'),/蒔蘿/)
}
scenarios.lenslab=async p=>{
  const layers=()=>p.locator('#lens [data-layer]').evaluateAll(nodes=>nodes.map(g=>
    [g.getAttribute('transform'),...g.querySelectorAll('ellipse')].map(e=>typeof e==='string'||!e?e:e.outerHTML)))
  const original=await layers()
  assert.equal(original.length,5)
  await p.click('#expand')
  const closed=await layers()
  await paint(p,'dark')
  assert.deepEqual(await layers(),closed)
  await p.click('#expand')
  await paint(p,'light')
  assert.deepEqual(await layers(),original)
}
scenarios.strataworks=async(p,pixels)=>{
  await pixels('#shot','project',10,[0,1,0,.55])
  const before=await p.innerText('#number')
  await paint(p,'dark')
  await p.click('#next')
  assert.notEqual(await p.innerText('#number'),before)
  await paint(p,'light')
  await p.click('#prev')
  assert.equal(await p.innerText('#number'),before)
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
      async function pixels(selector,name,inset=5,[from,to,top=0,bottom=1]=[0,1]){
        const el=typeof selector==='string'?p.locator(selector):selector
        const evidence={}
        for(const mode of ['original','light','dark','restored']){
          await paint(p,mode)
          await el.scrollIntoViewIfNeeded()
          await p.mouse.move(0,0)
          await settle(p)
          const {x,y,width,height}=await el.boundingBox()
          const size=await p.viewportSize()
          const x1=Math.ceil(Math.max(0,x+from*width)+inset),y1=Math.ceil(Math.max(0,y+top*height)+inset)
          const x2=Math.floor(Math.min(size.width,x+to*width)-inset)
          const y2=Math.floor(Math.min(size.height,y+bottom*height)-inset)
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
