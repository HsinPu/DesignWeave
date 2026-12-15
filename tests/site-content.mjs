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

scenarios.counter=async(p,pixels)=>{
  await pixels(p.locator('#bread .plate').first(),'bread',12)
  await p.click('#bread [data-i="3"]')
  await p.check('#bag')
  await p.click('#bill')
  await p.fill('#paid','100')
  await paint(p,'dark')
  assert.match(await p.innerText('#balance'),/尚差.*155/)
  assert.equal(await p.isDisabled('#confirm'),true)
  await p.fill('#paid','300')
  await paint(p,'light')
  assert.match(await p.innerText('#balance'),/找零.*45/)
  await p.click('#confirm')
  await paint(p,'dark')
  assert.match(await p.innerText('#printout'),/255/)
  await go(p,'sales')
  assert.match(await p.innerText('#report'),/1 筆交易.*\s*NT\$ 255/)
}
scenarios.remit=async p=>{
  const option=i=>p.locator('#invoices [value="'+i+'"]')
  await option(1).check()
  await paint(p,'dark')
  assert.ok(await p.isDisabled('#match'))
  await option(1).uncheck()
  await option(2).check()
  await paint(p,'light')
  assert.equal(await p.locator('#invoices :checked').count(),2)
  assert.equal(await p.innerText('#gap'),'0')
  await p.click('#match')
  await go(p,'matches')
  await paint(p,'dark')
  assert.match(await p.innerText('#links'),/6,800/)
}
scenarios.polyglot=async p=>{
  await p.click('[data-lang="2"]')
  await p.click('.poster a')
  await p.fill('#target','ようこそ！')
  await p.click('#save')
  await paint(p,'dark')
  assert.match(await p.innerText('#status'),/\{name\}/)
  const message='{name}さん、ようこそ！'
  await p.fill('#target',message)
  await p.click('#save')
  await paint(p,'light')
  assert.match(await p.innerText('#status'),/已儲存/)
  await go(p,'bundle')
  assert.ok(Object.values(JSON.parse(await p.textContent('#json'))).includes(message))
}
scenarios.clayroom=async(p,pixels)=>{
  await p.click('#make')
  await p.locator('[data-form]').nth(1).click()
  await p.locator('[data-glaze]').nth(2).click()
  const glaze=await p.locator('[data-glaze]').nth(2).getAttribute('data-glaze')
  const current=()=>p.locator('.stage svg').evaluate(el=>getComputedStyle(el).fill)
  const color=await current()
  assert.ok(glaze)
  const vessel=()=>p.locator('.stage svg').evaluate(svg=>[svg.outerHTML,
    [...svg.querySelectorAll('path,ellipse,circle,g')].map(e=>{
      const s=getComputedStyle(e)
      return [s.fill,s.stroke,s.opacity,s.display]
    })])
  const shape=await vessel()
  // Sample the solid glaze inside the tilted vase, then check the complete
  // vector and every shape's computed paint, including the outline and shadow.
  await pixels('.stage svg','glaze',5,[.36,.64,.32,.5])
  await paint(p,'light')
  assert.deepEqual(await vessel(),shape)
  await paint(p,'dark')
  assert.deepEqual(await vessel(),shape)
  assert.equal(await current(),color)
  await p.click('#choose')
  await p.selectOption('#people','3')
  assert.equal(await p.locator('#dates button:disabled').count(),2)
  await p.click('#book')
  await paint(p,'light')
  assert.match(await p.innerText('#receipt'),/09\.19.*3.*3,600/)
  await p.click('#drop')
  assert.match(await p.innerText('#receipt'),/已取消/)
}
scenarios.tavola=async(p,pixels)=>{
  await pixels('.feature img','meal',10,[.18,.82,.24,.7])
  await go(p,'reserve')
  await p.selectOption('#guests','4')
  await p.check('#slots input:enabled')
  await paint(p,'dark')
  assert.equal(await p.locator('#slots input:disabled').count(),2)
  await p.click('#review')
  const summary=await p.innerText('#summary')
  await paint(p,'light')
  await p.click('#edit')
  await p.click('#review')
  assert.equal(await p.innerText('#summary'),summary)
  await p.click('#finish')
  await paint(p,'dark')
  await p.click('#cancel')
}
scenarios.exhibition=async p=>{
  const date=p.locator('.dates label').last()
  await date.click()
  await p.locator('.ticket').last().click()
  await paint(p,'dark')
  // A custom radio covers the entire label but must stay invisible.
  assert.equal(await p.locator('.dates input:disabled').evaluate(el=>getComputedStyle(el).opacity),'0')
  await p.click('#next')
  await paint(p,'light')
  await p.click('#edit')
  assert.ok(await date.locator('input').isChecked())
  assert.ok(await p.isChecked('[name=type][value=學生票]'))
  await p.click('#next')
  const details=await p.innerText('#details')
  assert.match(details,/學生票/)
  await p.click('#confirm')
  await paint(p,'dark')
  assert.equal(await p.innerText('#summary'),details)
}
scenarios['market-cart']=async p=>{
  await p.click('#bundle')
  for(let i=0;i<3;i++)await p.click('[aria-label="增加線紋杯"]')
  await paint(p,'dark')
  assert.equal(await p.innerText('[data-id=cup] output'),'3')
  assert.match(await p.innerText('#feedback'),/僅剩/)
  await p.selectOption('#delivery','0')
  const total=await p.innerText('#total')
  await p.click('#next')
  await paint(p,'light')
  await p.click('#back')
  assert.equal(await p.innerText('#total'),total)
  assert.equal(await p.inputValue('#delivery'),'0')
}
scenarios.inbox=async p=>{
  for(const [i,body] of [[0,'第一封草稿'],[1,'第二封草稿']]){
    await go(p,'home')
    await p.click('#mail-'+i)
    await p.click('#respond')
    assert.equal(await p.inputValue('#text'),'')
    await p.fill('#text',body)
    await paint(p,i?'dark':'light')
    await p.click('#save')
  }
  assert.deepEqual(await p.locator('#saved p').allTextContents(),['第一封草稿','第二封草稿'])
  await p.locator('#saved a').first().click()
  assert.equal(await p.inputValue('#text'),'第一封草稿')
}
scenarios.diffdesk=async p=>{
  await p.click('#accept-0')
  await paint(p,'dark')
  await p.click('#keep-1')
  await go(p,'history')
  assert.equal(await p.locator('#records p').count(),2)
  await paint(p,'light')
  await p.click('#undo')
  assert.equal(await p.locator('#records p').count(),1)
}
scenarios['file-desk']=async(p,pixels)=>{
  await go(p,'search')
  await p.fill('#search-box','svg')
  await p.click('#results [data-file=bird]')
  await pixels('#preview svg','file',8)
  await paint(p,'dark')
  await p.click('#star')
  await go(p,'stars')
  assert.equal(await p.locator('#starred [data-file=bird]').count(),1)
}

const group=batch||candidate
const cases=baseline.inventory.filter(i=>scenarios[i.id]&&(!group||i.phase===group))
assert.ok(cases.length)
const browser=await chromium.launch()
try{
  await mkdir(dest,{recursive:true})
  const failures=[]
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
      catch(error){failures.push(id+' '+w+' '+error.message.slice(0,215))}
      return {id,w,art}
    })
  })
  if(failures.length)throw new Error(failures.join('\n'))
  await writeFile(dest+'/'+(group||'all')+'.json',
    JSON.stringify({runtime:catalog.runtime,environment:environment(browser),rows},null,2)+'\n')
  console.log(cases.length,'scenarios in both viewports,',rows.reduce((v,r)=>v+Object.keys(r.art).length,0),'pixel comparisons in four modes')
}finally{await browser.close()}
