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
import {sources} from '../benchmarks/colors/site-sources.mjs'
import {reviewHash,reviewPath} from '../benchmarks/colors/site-review.mjs'

const {values:{candidate,batch}}=parseArgs({options:{candidate:{type:'string'},batch:{type:'string'}}})
if(candidate)assert.match(candidate,/^F[2-6]$/)
const base=process.env.DW_COLORS||(candidate?'.artifacts/colors/'+candidate+'/preview':'dist/colors')
const {catalog,palette,baseline,build}=await sources(base)
const colors=resolveEntry(palette.entries.find(e=>e.id==='deep-tide'))
const dest=reviewPath(catalog.runtime,'content',{candidate,batch})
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

scenarios.cutline=async(p,pixels)=>{
  // The strip is translucent. A token on the button behind it can tint
  // every frame despite leaving the image files and their filters intact.
  if(p.viewportSize().width<760)await p.selectOption('#zoom','2')
  const clips=p.locator('#clips button')
  assert.equal(await clips.count(),4)
  await pixels('#monitor','monitor',6,[0,1,0,.65])
  for(let i=0;i<4;i++){
    const button=clips.nth(i)
    const strip=button.locator('.strip')
    await strip.scrollIntoViewIfNeeded()
    const b=await button.boundingBox(),s=await strip.boundingBox()
    assert.ok(s.y+s.height*.6<b.y+b.height,'Strip sample clipped')
    // The time cursor is 42% into clip one. Stay clear of it and the rim.
    await pixels(strip,'strip'+i,5,[i===0 ? .52 : 0,1,0,.6])
  }
  await paint(p,'dark')
  await clips.nth(1).click()
  assert.equal(await clips.nth(1).getAttribute('aria-pressed'),'true')
  await pixels(clips.nth(1).locator('.strip'),'selected',6,[0,1,0,.6])
  assert.equal(await p.innerText('#tc'),'00:00:04:00')
}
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
  assert.ok(await p.locator('[data-page=shelf] dw-section [data-op=read]').isVisible())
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
  // Sprites blend with the original paper. The bag redraws them at a
  // different scale and position from the seed catalogue.
  await pixels('[data-page="home"] .plate','front',6)
  await go(p,'flora')
  for(let i=0;i<4;i++){
    await pixels(p.locator('#floraGrid .plate').nth(i),i?'plant'+i:'plant',6)
  }
  for(let i=0;i<3;i++)await p.click('#pack-'+i)
  await paint(p,'dark')
  if(await p.isEnabled('#pack-3')){
    await p.click('#pack-3')
    assert.match(await p.innerText('#msg'),/已滿/)
  }
  assert.equal(await p.locator('#floraGrid [aria-pressed=true]').count(),3)
  await go(p,'pouch')
  for(let i=0;i<3;i++)await pixels(p.locator('#bagList .plate').nth(i),'bag'+i,6)
  await go(p,'flora')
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

// These are stateful checks. A theme must leave computed quantities, routes,
// labelled chart values, coordinates and tab stops unchanged in the live page.
const chartInput=async(p,selector,value)=>{
  await p.locator(selector).evaluate((el,x)=>{
    el.value=String(x)
    el.dispatchEvent(new Event('input',{bubbles:true}))
  },value)
}
async function chartData(p,selector){
  const read=()=>p.locator(selector).evaluateAll(nodes=>nodes.map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    return [el.textContent,el.value,el.disabled,el.checked,el.open,
      ...['data-i','aria-label','aria-pressed','d','points','transform','cx','cy','title'].map(n=>el.getAttribute(n)),
      ...['--level','--pct','--start','--span','--n','--at'].map(n=>el.style.getPropertyValue(n)),
      x,y,width,height]
  }))
  await paint(p,'original')
  const sample=await read()
  assert.ok(sample.length,selector)
  for(const mode of ['light','dark','original']){
    await paint(p,mode)
    assert.deepEqual(await read(),sample,selector+' changed under '+mode)
  }
}
scenarios.renderbay=async(p,pixels)=>{
  await pixels(p.locator('#jobs .plate').first(),'project',14)
  await p.click('[data-job="1"]')
  await paint(p,'dark')
  await p.click('#advance')
  await chartData(p,'#allocation .machine,#jobs .progress i,#jobs .meta')
  await p.click('#advance')
  assert.match(await p.innerText('#allocation .machine:first-child'),/Mint/)
  await p.click('#jobs [data-open="1"]')
  await paint(p,'light')
  assert.equal(await p.locator('#pixels .ok').count(),76)
  assert.equal(await p.locator('#pixels i').count(),80)
}
scenarios.dispatch=async p=>{
  const route=()=>p.locator('#lines polyline').evaluateAll(lines=>lines.map(e=>e.getAttribute('points')))
  const before=await route()
  await p.click('.marker[data-i="0"]')
  await p.click('[data-truck="1"]')
  assert.match(await p.innerText('#msg'),/容量不足/)
  await paint(p,'light')
  assert.deepEqual(await route(),before)
  await p.click('[data-truck="2"]')
  assert.equal((await route())[0],before[0])
  assert.notEqual((await route())[1],before[1])
  await chartData(p,'.truck,.truck i,#request,#msg')
  await go(p,'home')
  await chartData(p,'#lines polyline,.marker,#stats b')
  await paint(p,'dark')
  const rings=await p.locator('.marker').evaluateAll(nodes=>nodes.map(e=>{
    const sample=document.createElement('span')
    sample.style.color=e.style.getPropertyValue('--t')
    return [getComputedStyle(e).borderTopColor,sample.style.color]
  }))
  for(const [rim,original] of rings)assert.equal(rim,original)
}
scenarios.shiftbook=async p=>{
  for(const [shift,label,hours] of [[1,'早',48],[2,'晚',48],[0,'休',40]]){
    const cell='#week [data-cell="0-3"]'
    await p.click(cell)
    await p.click('[data-new="'+shift+'"]')
    await paint(p,'light')
    assert.ok((await p.innerText('#forecast')).includes(hours+' 小時'))
    await p.click('#save')
    await paint(p,'dark')
    assert.ok((await p.innerText(cell)).startsWith(label))
    await chartData(p,'#week a,#gaps,#week b.warn')
    await go(p,'hours')
    assert.equal(await p.innerText('#hours .stat:first-child span'),hours+' 小時')
    await go(p,'home')
  }
}
scenarios.daymark=async p=>{
  for(const [name,room,start,hours] of [['第二棚','1','9','3'],['錄音','2','10','2'],['下一組','0','11','1']]){
    await p.click('#new')
    await p.fill('#name',name)
    await p.selectOption('#room',room)
    await p.selectOption('#time',start)
    await p.selectOption('#length',hours)
    await paint(p,'dark')
    await p.click('#booking [type=submit]')
    await p.waitForSelector('#review')
    await chartData(p,'.column.active .event')
  }
  assert.equal(await p.innerText('#review'),'核對變更 (3)')
  await p.click('#review')
  await paint(p,'light')
  await p.click('#restore')
  assert.ok(await p.isDisabled('#publish'))
}
scenarios.arcspan=async p=>{
  await chartData(p,'.drawing svg path,#annotations text')
  await p.click('#layer')
  await paint(p,'light')
  assert.equal(await p.isVisible('#annotations text'),false)
  await p.click('.legend a')
  await p.click('#parts button:nth-child(2)')
  await chartData(p,'#detail,#detail path,#name')
  await p.click('.zoom a')
  await p.selectOption('#size','3')
  await paint(p,'dark')
  await p.click('[data-i="1"]')
  await p.click('#make')
  assert.match(await p.innerText('#title'),/12\.19.*3 人/)
}
scenarios.dealroom=async p=>{
  await p.click('[data-phase="1"]')
  await p.click('[data-lead="1"]')
  await p.selectOption('#current','2')
  await p.fill('#memo','保留原始註記')
  await paint(p,'light')
  await p.click('#save')
  await paint(p,'dark')
  assert.match(await p.innerText('#last'),/保留原始註記/)
  await go(p,'forecast')
  await chartData(p,'#summary .record,#estimate')
  // Each deal has independent odds. Check the three inputs and each weighted
  // value as well as their stage totals, across all four palette states.
  const deals=['[data-op="lead:1"]','[data-op="lead:2"]','[data-op="lead:6"]']
  await chartData(p,deals.map(q=>'.head:has('+q+')').join(','))
  assert.match(await p.innerText('#summary .record:nth-child(3)'),/議價.*115,000.*3 案.*92,000/s)
  for(const [i,expected] of [/一月花藝.*24,000.*80%.*19,200/s,/海潮小館.*36,000.*80%.*28,800/s,/春山農場.*55,000.*80%.*44,000/s].entries())
    assert.match(await p.innerText('.head:has('+deals[i]+')'),expected)
}
scenarios.slotty=async p=>{
  await chartInput(p,'#hour',23)
  await chartData(p,'.clock path,.clock circle,#clocks b')
  await go(p,'times')
  await p.click('[data-day="18"]')
  await p.click('#prepare')
  await paint(p,'light')
  assert.match(await p.innerText('#zones .item:nth-child(2)'),/12\/19.*0:00/s)
  await p.selectOption('#topic','設計討論')
  await p.click('#add')
  await paint(p,'dark')
  await p.locator('#events .item').filter({hasText:'設計討論'}).locator('button').click()
  await go(p,'times')
  assert.equal(await p.isEnabled('[data-hour="23"]'),true)
}
scenarios.ledgerly=async p=>{
  await p.click('[data-months="6"]')
  await chartData(p,'#bars a,#metric')
  await p.click('#bars a:first-child')
  await paint(p,'dark')
  const values=await p.locator('#rows b,#result').evaluateAll(nodes=>nodes.map(e=>Number(e.textContent.replace(/[^\d-]/g,''))))
  assert.equal(values.length,5)
  assert.ok(values[3]<0)
  assert.equal(values.slice(0,4).reduce((a,b)=>a+b),values[4])
  await go(p,'plan')
  await chartData(p,'#split article')
}
scenarios.flowkit=async p=>{
  await chartData(p,'.nodes .node,.fork')
  await p.click('.condition')
  await p.fill('#threshold','3000')
  await p.selectOption('#ifTrue','財務覆核')
  await p.click('#apply')
  await go(p,'simulate')
  for(const [amount,expected] of [['3000','財務覆核'],['2999','直接登記']]){
    await p.fill('#price',amount)
    await paint(p,'dark')
    await p.click('#fire')
    assert.ok((await p.innerText('#result')).endsWith(expected))
  }
  await go(p,'runs')
  await p.locator('#log summary').last().click()
  await chartData(p,'#log details')
  assert.equal(await p.locator('#log details[open]').count(),2)
}
scenarios.pedal=async(p,pixels)=>{
  await pixels('.cover img','ride',8,[.7,.92,.04,.23])
  await p.click('#start')
  await p.click('[data-route="2"]')
  await chartData(p,'#height,#profile,#marker')
  assert.match(await p.innerText('#height'),/36 km.*235 m/)
  await chartInput(p,'#km',54)
  await paint(p,'dark')
  assert.match(await p.innerText('#height'),/54 km.*320 m/)
  await go(p,'pace')
  await p.click('[data-speed="24"]')
  await p.selectOption('#rest','30')
  await paint(p,'light')
  assert.equal(await p.innerText('#eta'),'10:30')
  await p.click('#card')
  await p.locator('article label input').first().check()
  await paint(p,'dark')
  assert.match(await p.innerText('#packed'),/1 \/ 3/)
}
scenarios.sonata=async p=>{
  await go(p,'seats')
  await p.selectOption('#event','10.17　15:00')
  await p.click('#seat-A2')
  await paint(p,'light')
  await p.click('#seat-D2')
  await chartData(p,'#plan button,#selected')
  assert.equal(await p.locator('#plan button:disabled').count(),7)
  assert.match(await p.innerText('#selected'),/A2、D2.*2,000/)
  await p.click('#hold')
  await paint(p,'dark')
  assert.match(await p.innerText('#ticket'),/A2、D2.*2,000/)
  await p.click('#clear')
  assert.equal(await p.locator('#plan [aria-pressed=true]').count(),0)
}
scenarios['wild-coast']=async(p,pixels)=>{
  await pixels('.coast img','trail',5,[.84,.95,.32,.64])
  await go(p,'routes')
  await p.selectOption('#land','稜線')
  await p.selectOption('#hours','60')
  await paint(p,'dark')
  assert.match(await p.innerText('#matches'),/沒有符合/)
  await p.click('#reset')
  for(const id of ['bluff','rail']){
    await go(p,id)
    await chartData(p,'[data-page="'+id+'"] .profile polyline,[data-page="'+id+'"] .stats')
    await p.click('[data-trail="'+id+'"]')
  }
  await go(p,'plan')
  const total=await p.innerText('#totals')
  await p.click('[data-up="1"]')
  await paint(p,'light')
  assert.equal(await p.innerText('#totals'),total)
  await go(p,'gear')
  await p.click('#kit label:first-child')
  await paint(p,'dark')
  assert.match(await p.innerText('#packed'),/已整理 1/)
}
scenarios.brine=async(p,pixels)=>{
  await pixels('.wave img','wave',8,[.58,.9,.32,.5])
  await p.click('#go')
  await p.click('[data-day]:nth-child(3)')
  await chartData(p,'#reading,#curve,.dates button')
  assert.match(await p.innerText('#reading'),/0\.6 m/)
  await p.click('#pick')
  await p.click('article:nth-child(2) [data-surf]')
  await paint(p,'light')
  await p.click('#view')
  assert.match(await p.innerText('#detail'),/06\.08.*個人練習.*2,400/)
}
scenarios.kite=async p=>{
  await chartData(p,'.kite path,.kite circle')
  await p.click('#begin')
  await p.click('#item-0')
  await paint(p,'light')
  await p.click('#item-1')
  assert.match(await p.innerText('#msg'),/重疊|衝突/)
  assert.equal(await p.getAttribute('#item-0','aria-pressed'),'true')
  assert.equal(await p.getAttribute('#item-1','aria-pressed'),'false')
  await p.click('#item-2')
  await paint(p,'dark')
  await p.click('#review')
  await p.click('#mine article:nth-child(2) a')
  const selected=p.locator('[data-place][aria-pressed=true]')
  assert.equal(await p.innerText('#location'),await selected.innerText())
}
scenarios.soundcheck=async p=>{
  await go(p,'stage')
  for(const [n,title] of [[45,'換場中'],[180,'合成樹'],[300,'演出結束']]){
    await chartInput(p,'#minute',n)
    await chartData(p,'#time,#who,#later,#star')
    assert.equal(await p.innerText('#who'),title)
    if(n===180)await p.click('#star')
    else assert.equal(await p.isHidden('#star'),true)
  }
  await paint(p,'dark')
  await p.click('#saved')
  assert.match(await p.innerText('[data-page=playlist]'),/合成樹/)
}
scenarios.habitbox=async p=>{
  const stops=()=>p.evaluate(()=>[...document.querySelectorAll('.day,.goal i')].map(e=>{
    const original=e.style.getPropertyValue('--meter')||e.style.backgroundImage
    const actual=getComputedStyle(e,e.classList.contains('day')?'::after':null).backgroundImage
    const n=s=>Number(/([\d.]+)%/.exec(s)?.[1])
    return [n(original),n(actual)]
  }))
  for(const [id,level] of [['#task-2','80%'],['#task-0','60%']]){
    await paint(p,'dark')
    await p.click(id)
    await settle(p)
    assert.equal(await p.innerText('#percent'),level)
    for(const [a,b] of await stops())assert.ok(Math.abs(a-b)<.001)
  }
  await p.click('#calendar')
  await p.click('#tick-2-2')
  await paint(p,'light')
  await go(p,'review')
  await chartData(p,'.goal span,#bars i,#total')
  assert.match(await p.innerText('.goal:nth-child(3) span'),/5 \/ 5.*✓/)
  await go(p,'add')
  await p.fill('#title','晚間散步')
  await p.selectOption('#goal','3')
  await paint(p,'dark')
  await p.click('form button')
  await p.waitForSelector('#task-5')
  const percentages=await stops()
  assert.equal(percentages.length,13)
  for(const [a,b] of percentages)assert.ok(Math.abs(a-b)<.001)
  await paint(p,'original')
  assert.equal(await p.locator('[style*="--dw-portion"]').count(),0)
}
scenarios.cartograph=async p=>{
  await p.click('#pin-2')
  await paint(p,'light')
  await p.click('#detail button')
  await chartData(p,'#trail,.pin,#short li')
  await p.click('#plan')
  await p.click('#action-2-0')
  await p.selectOption('#hour','10:00')
  await paint(p,'dark')
  assert.match(await p.innerText('#order .row:first-child b'),/10:00/)
  await go(p,'home')
  assert.equal(await p.innerText('#pin-2 b'),'3')
  assert.equal(await p.getAttribute('#trail','points'),'144,90 289,199 546,196 650,397')
}

// Read actual downloads back. The same actions run first against the approved
// original, then against all four states of the copy. No private media is used.
async function readExport(p,button,file){
  const [download]=await Promise.all([p.waitForEvent('download'),p.click(button)])
  assert.equal(download.suggestedFilename(),file)
  const pieces=[]
  for await(const bytes of await download.createReadStream())pieces.push(bytes)
  assert.equal(await download.failure(),null)
  await download.delete()
  return Buffer.concat(pieces)
}
const exportsBySite={
  async subtext(p){
    await p.click('#next')
    await p.fill('#start','3')
    await p.click('#save')
    assert.match(await p.innerText('#message'),/重疊/)
    await p.fill('#start','4')
    await p.fill('#en','Light & glass <2>')
    await p.fill('#zh','光線沿著玻璃流動。')
    await p.click('#save')
    await go(p,'style')
    await p.selectOption('#lang','en')
    await p.selectOption('#ink','#ffdf66')
    await p.selectOption('#place','top')
    await go(p,'export')
    return ['#download','glass.vtt',bytes=>{
      const vtt=bytes.toString('utf8')
      assert.equal(vtt,'WEBVTT\n\n'+[
        'Each piece of glass has its own time.','Light &amp; glass &lt;2&gt;',
        'The workshop falls quiet in the afternoon.','It is only finished when it cools.'
      ].map((line,i)=>{
        const stamp=s=>'00:00:'+String(s).padStart(2,'0')+'.000'
        return stamp(i*4)+' --> '+stamp(i*4+4)+'\n'+line
      }).join('\n\n')+'\n')
    }]
  },
  async mixroom(p){
    await p.click('#ch0 .solo')
    await chartInput(p,'#ch0 .balance',-100)
    await go(p,'pattern')
    await p.selectOption('#bpm','120')
    await p.click('#steps article:first-child .pads button:nth-child(2)')
    await go(p,'bounce')
    assert.match(await p.innerText('#tracks'),/鼓組/)
    return ['#save','midnight-120.wav',bytes=>{
      assert.equal(bytes.toString('ascii',0,4),'RIFF')
      assert.equal(bytes.toString('ascii',8,16),'WAVEfmt ')
      assert.equal(bytes.readUInt16LE(22),2)
      assert.equal(bytes.readUInt32LE(24),32000)
      assert.equal(bytes.readUInt16LE(34),16)
      assert.equal(bytes.length,44+8*32000*4)
      assert.equal(bytes.readUInt32LE(40),bytes.length-44)
      let left=0,right=0
      for(let i=44;i<bytes.length;i+=4){
        left+=Math.abs(bytes.readInt16LE(i))
        right+=Math.abs(bytes.readInt16LE(i+2))
      }
      assert.ok(left>0)
      assert.equal(right,0)
    }]
  },
  async moonmail(p){
    await p.click('#new')
    await p.click('[data-motif="2"]')
    await p.click('[data-ink="2"]')
    await p.click('#keep')
    await p.click('#book a')
    assert.equal(await p.innerText('#chosen'),'月兔 · 藍調')
    const original=await p.locator('#proof svg').evaluate(svg=>new XMLSerializer().serializeToString(svg))
    return ['#download','moonmail-11.svg',bytes=>{
      const svg=bytes.toString('utf8')
      assert.equal(svg,original)
      for(const text of ['#77d7fb','#081958','#8d72ff','M11','LUNAR POST'])assert.ok(svg.includes(text))
    }]
  }
}
async function verifyExports(id,p,original=false){
  const [button,file,check]=await exportsBySite[id](p)
  const records={}
  for(const mode of original?['source']:['original','light','dark','restored']){
    if(!original)await paint(p,mode)
    const data=await readExport(p,button,file)
    check(data)
    records[mode]={file,bytes:data.length,hash:sha(data)}
  }
  return records
}
scenarios.subtext=async(p,pixels)=>{
  await p.click('#next')
  await p.fill('#start','3')
  await p.click('#save')
  await paint(p,'dark')
  assert.match(await p.innerText('#message'),/重疊/)
  await p.fill('#start','4')
  await p.fill('#en','Light & glass <2>')
  await p.click('#save')
  await go(p,'style')
  await p.selectOption('#ink','#ffdf66')
  await p.selectOption('#place','top')
  await p.selectOption('#lang','en')
  await pixels('#demo','caption',8)
  await paint(p,'light')
  assert.equal(await p.innerText('#demo .caption'),'Light & glass <2>')
  assert.equal(await p.locator('#demo .caption').evaluate(e=>getComputedStyle(e).color),'rgb(255, 223, 102)')
  await go(p,'home')
  await chartData(p,'#track button,#time,#lines span')
}
scenarios.aircut=async p=>{
  await p.click('[data-id="1"]')
  await paint(p,'dark')
  assert.equal(await p.innerText('#duration'),'02:06')
  assert.ok(await p.isVisible('.speech.cut button'))
  await chartData(p,'#tape button,#tape i,#amount')
  await go(p,'order')
  await p.click('#sequence .item:nth-child(2) [data-step="-1"]')
  await go(p,'notes')
  await p.locator('#titles input').first().fill('從聲音開始')
  await paint(p,'light')
  await go(p,'proof')
  await chartData(p,'#article h2,#article p')
  assert.match(await p.innerText('#article'),/^00:00\s*從聲音開始.*00:21/s)
  assert.doesNotMatch(await p.innerText('#article'),/麥克風/)
}
scenarios.lumos=async(p,pixels)=>{
  await p.click('#quick [data-scene="1"]')
  await chartInput(p,'[data-fader="4"]',90)
  await p.click('#save')
  const beams=()=>p.locator('[data-lamp]').evaluateAll(lights=>lights.map(e=>
    [getComputedStyle(e).fill,Number(getComputedStyle(e).opacity)]))
  const levels=()=>p.locator('[data-fader]').evaluateAll(faders=>faders.map(e=>e.valueAsNumber))
  const lit=await beams(),stops=await levels()
  assert.equal(lit.length,6)
  assert.equal(stops[4],90)
  await pixels('.stage svg','lights',6)
  await paint(p,'dark')
  assert.deepEqual(await beams(),lit)
  await p.click('#dark')
  await pixels('.stage svg','blackout',6)
  await paint(p,'light')
  assert.deepEqual(await levels(),stops)
  assert.deepEqual(await beams(),lit.map(([color])=>[color,0]))
  await p.click('#dark')
  assert.deepEqual(await beams(),lit)
  await p.click('#quick [data-scene="2"]')
  assert.deepEqual(await levels(),[0,0,92,98,30,66])
}
scenarios.takebook=async(p,pixels)=>{
  await p.click('#cards button:nth-child(2)')
  await p.fill('#seconds','7')
  await p.fill('#note','收起雨傘再進場')
  await paint(p,'light')
  await p.click('#shot button.primary')
  await p.click('aside a[href="#list"]')
  await p.click('#tasks input[data-id="1"]')
  await paint(p,'dark')
  await p.click('#open')
  assert.equal(await p.locator('#tasks article').count(),3)
  await go(p,'sheet')
  assert.match(await p.innerText('#summary'),/1 \/ 4 鏡已拍.*20 秒/)
  await chartData(p,'#summary,#paper')
  await go(p,'reel')
  await chartInput(p,'#scrub',6)
  await pixels('#frame .plate','storyboard',9)
  await go(p,'home')
  await p.click('#cards button:nth-child(2)')
  assert.equal(await p.inputValue('#note'),'收起雨傘再進場')
}
scenarios.mixroom=async p=>{
  await p.click('#ch0 .solo')
  await chartInput(p,'#ch0 .balance',-100)
  await chartInput(p,'#ch2 .volume',29)
  await chartData(p,'.channel input,.trace path,#masterScope path,#heard')
  await go(p,'pattern')
  await p.selectOption('#bpm','120')
  await p.click('#steps article:first-child .pads button:nth-child(2)')
  await chartData(p,'.pads button')
  await go(p,'bounce')
  await chartData(p,'#tracks,#settings,#wave path')
  assert.match(await p.innerText('#settings'),/120 BPM.*8 秒.*32 kHz/)
}
scenarios.aurora=async(p,pixels)=>{
  await p.click('#first')
  await p.click('article:nth-child(2) [data-scene]')
  await p.click('#lens')
  await p.selectOption('#iso','1600')
  for(const t of ['8','2']){
    await p.selectOption('#time',t)
    await pixels('#picture','exposure-'+t,9)
    await paint(p,'dark')
    assert.equal(await p.innerText('#state'),'ISO 1600 · '+t+' s · '+(t==='8'?'適中':'偏暗'))
    await p.click('#snap')
  }
  await p.click('#open')
  await paint(p,'light')
  assert.equal(await p.locator('#frames article').count(),2)
  const brightness=await p.locator('#frames .frame').evaluateAll(frames=>frames.map(f=>getComputedStyle(f).filter))
  assert.deepEqual(brightness.sort(),['brightness(0.5)','brightness(1)'])
}
scenarios.parfum=async(p,pixels)=>{
  await pixels('img','perfume',12,[.26,.75,.23,.73])
  await go(p,'gift')
  await p.selectOption('#volume','50 ml')
  await p.click('[data-band="2"]')
  const ribbon=()=>p.locator('.box').evaluate(e=>getComputedStyle(e,'::before').backgroundColor)
  assert.equal(await ribbon(),'rgb(64, 93, 78)')
  await p.fill('#message','送妳一場春天。')
  await paint(p,'dark')
  assert.equal(await ribbon(),'rgb(64, 93, 78)')
  assert.match(await p.innerText('#price'),/3,380/)
  await p.click('#view')
  await paint(p,'light')
  assert.equal(await p.innerText('#words'),'送妳一場春天。')
  assert.match(await p.innerText('#summary'),/50 ml.*苔綠/)
}
scenarios.orbital=async(p,pixels)=>{
  await pixels('.cover img','headphones',6,[.72,.91,.15,.55])
  await p.click('#demo')
  await p.click('[data-profile="1"]')
  await p.click('#adjust')
  await chartInput(p,'[data-channel="2"]',65)
  await chartData(p,'#values,#sliders input')
  assert.equal(await p.innerText('#sound'),'播放合成音')
  await p.click('#save')
  await paint(p,'light')
  assert.equal(await p.innerText('#memory b'),'90 / 45 / 65 %')
  assert.equal(await p.evaluate(()=>window.audioStarts),0)
}
scenarios['night-wave']=async(p,pixels)=>{
  await chartInput(p,'#seek',12)
  await pixels('figure img','cover',9)
  await paint(p,'dark')
  assert.equal(await p.getAttribute('#seek','aria-valuetext'),'0:12 / 0:24')
  await p.click('#next')
  await chartInput(p,'#volume',0)
  await pixels('figure img','second-cover',9)
  assert.equal(await p.evaluate(()=>window.audioStarts),0)
  await p.click('#play')
  assert.equal(await p.getAttribute('#play','aria-label'),'暫停')
  for(const mode of ['dark','light','original']){
    await paint(p,mode)
    assert.equal(await p.inputValue('#volume'),'0')
    assert.equal(await p.innerText('#title'),'Orbit')
    assert.equal(await p.evaluate(()=>window.audioStarts),1)
    assert.equal(await p.getAttribute('#play','aria-label'),'暫停')
  }
  await p.click('#play')
  await go(p,'catalog')
  await p.click('[data-add="0"]')
  await p.click('[data-add="2"]')
  await go(p,'queue')
  await p.click('[data-up="1"]')
  await paint(p,'dark')
  assert.match(await p.innerText('#left'),/2 首，共 60 秒/)
  await p.click('#run')
  assert.equal(await p.innerText('#dock-title'),'Vesper')
  const starts=await p.evaluate(()=>window.audioStarts)
  await paint(p,'light')
  assert.equal(await p.evaluate(()=>window.audioStarts),starts)
  await p.click('#skip')
  assert.equal(await p.innerText('#dock-title'),'Afterglow')
  await p.click('#mini')
}
scenarios.moonmail=async(p,pixels)=>{
  await p.click('#new')
  await p.click('[data-motif="2"]')
  await paint(p,'dark')
  await p.click('[data-ink="2"]')
  await pixels('#live svg','stamp',9,[.12,.88,.08,.89])
  await p.click('#keep')
  await paint(p,'light')
  await p.click('#book a')
  assert.equal(await p.innerText('#chosen'),'月兔 · 藍調')
}
scenarios.noteboard=async p=>{
  await p.click('#add')
  await p.fill('#idea','開一間靜音放映室')
  await p.click('[data-hue="1"]')
  const paper=sel=>p.locator(sel).evaluate(e=>getComputedStyle(e).backgroundColor)
  const pink='rgb(255, 187, 201)'
  assert.equal(await paper('#sample .note'),pink)
  await paint(p,'dark')
  assert.equal(await paper('#sample .note'),pink)
  assert.equal(await paper('[data-hue][aria-pressed=true]'),pink)
  await p.click('#save')
  await go(p,'vote')
  for(const i of [3,9,2])await p.click('[data-vote="'+i+'"]')
  for(const mode of ['light','dark','original']){
    await paint(p,mode)
    assert.equal(await paper('[data-vote="9"]'),pink)
    assert.equal(await p.innerText('#balance'),'剩 0 票')
    assert.equal(await p.locator('[data-vote]:disabled').count(),7)
    assert.equal(await paper('[data-vote="0"]'),'rgb(255, 230, 132)')
  }
  await paint(p,'dark')
  await p.click('[data-vote="2"]')
  assert.equal(await p.innerText('#balance'),'剩 1 票')
  await p.click('#result')
  assert.equal(await p.innerText('#rank div:first-child b'),'4 票')
  assert.match(await p.innerText('#rank'),/開一間靜音放映室/)
}
scenarios.assistant=async p=>{
  await p.clock.install()
  await p.click('#send')
  await p.fill('#draft','明天要帶什麼？')
  await paint(p,'dark')
  await p.click('#stop')
  const first=await p.innerText('#reply')
  await p.clock.runFor(3500)
  assert.equal(await p.innerText('#reply'),first)
  assert.equal(await p.isHidden('#source'),true)
  await p.click('#retry')
  await paint(p,'light')
  assert.equal(await p.innerText('#status'),'重新生成中…')
  await p.clock.runFor(3000)
  assert.equal(await p.innerText('#status'),'已完成')
  assert.equal(await p.locator('article').count(),1)
  assert.equal(await p.inputValue('#draft'),'明天要帶什麼？')
  await p.click('#source summary')
  await paint(p,'dark')
  assert.equal(await p.isVisible('#citation'),true)
  await p.click('#save')
  await paint(p,'original')
  assert.equal(await p.locator('.memo').count(),1)
  await go(p,'tasks')
  assert.equal(await p.locator('.task input').count(),2)
}

const group=batch||candidate
const cases=baseline.inventory.filter(i=>scenarios[i.id]&&(!group||i.phase===group))
assert.ok(cases.length)
// Use complete raster tiles for pixel comparisons. Partial repaints of the
// same SVG filter can otherwise differ at the edges of unchanged tiles.
const browser=await chromium.launch({args:['--disable-partial-raster']})
try{
  await mkdir(dest,{recursive:true})
  const failures=[]
  const rows=await pool(cases.flatMap(i=>devices.map(([w,h])=>[i.id,w,h])),2,async ([id,w,h])=>{
    const url=pathToFileURL(resolve(base,'sites',id,'preview.html')).href
    const downloads=Object.hasOwn(exportsBySite,id)
    const files=downloads?await openPage(browser,w,h,async source=>{
      await source.goto(pathToFileURL(resolve('examples',id,'index.html')).href)
      return verifyExports(id,source,true)
    },{acceptDownloads:true}):{}
    return openPage(browser,w,h,async p=>{
      if(['night-wave','orbital'].includes(id)){
        await p.addInitScript(()=>{
          window.audioStarts=0
          for(const type of [AudioBufferSourceNode,OscillatorNode]){
            const start=type.prototype.start
            type.prototype.start=function(...args){
              window.audioStarts++
              return start.apply(this,args)
            }
          }
        })
      }
      await p.goto(url)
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
      try{
        await scenarios[id](p,pixels)
        if(downloads){
          await p.goto('about:blank')
          await p.goto(url)
          Object.assign(files,await verifyExports(id,p))
          for(const record of Object.values(files))assert.deepEqual(record,files.source)
        }
      }
      catch(error){failures.push(id+' '+w+' '+error.message.slice(0,215))}
      return {id,w,art,files}
    },{acceptDownloads:downloads})
  })
  if(failures.length)throw new Error(failures.join('\n'))
  await writeFile(dest+'/'+(group||'all')+'.json',
    JSON.stringify({runtime:catalog.runtime,review:await reviewHash(build),environment:environment(browser),rows},null,2)+'\n')
  console.log(cases.length,cases.length===1?'scenario in both viewports,':'scenarios in both viewports,',rows.reduce((v,r)=>v+Object.keys(r.art).length,0),'pixel comparisons in four modes,',
    rows.filter(r=>r.files.source).length,'exports checked against the approved source')
}finally{await browser.close()}
