import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {lookup} from '../skills/designweave/scripts/cases.mjs'

const url = pathToFileURL(resolve('examples/index.html')).href
const featured = ['mist-lodge','sunzip','night-wave']
const linkTo = id => new URL(id + '/index.html', url).href

test('featured sites are searchable by task in Chinese and English',async()=>{
  for (const [id,zh,en] of [
    ['cuecast','導演台切換鏡位','video switcher switch camera'],
    ['cutline','影片剪片與匯出字幕','video editor export subtitles'],
    ['takebook','分鏡表與通告單','storyboard call sheet'],
    ['mixroom','混音台匯出音訊','audio mixer export audio'],
    ['stockroom','後臺管理的庫存管理與到貨驗收','inventory management receive goods'],
    ['daymark','場地排程與時段衝突','weekly calendar booking conflict'],
    ['gatehouse','角色權限矩陣和稽核記錄','permission matrix audit trail'],
    ['pulsegrid','監控儀表板與告警認領','monitoring dashboard acknowledge alert'],
    ['aerfield','能源企業綠電試算與採購提案','electricity target and energy plan'],
    ['hushform','辦公艙規格比較與詢價單','office pods compare products and request quote'],
    ['portlane','海運查船期與貨態追蹤','vessel schedule and track shipment'],
    ['margin','顧問案例與工作坊預約','consulting case studies book workshop'],
    ['relay','SaaS 專案看板與指派任務','kanban assign task'],
    ['signal','SaaS 分析儀表板與轉換漏斗','analytics dashboard funnel'],
    ['sunday','共享信箱分派信件與內部便條','assign conversation and internal note'],
    ['foldform','表單範本與條件追問','form templates conditional fields'],
    ['tavola','餐廳訂位剩餘座位','reserve a table available seats'],
    ['forma','建築作品集篩選作品、洽談專案','architecture project index filter projects project brief'],
    ['wild-coast','步道篩選與裝備清單','filter trails gear checklist'],
    ['paper-isle','書店搜尋書名與收藏頁碼','bookshop search books save page'],
    ['mist-lodge','手機旅宿查詢空房，客滿改查日期','hotel booking check availability and alternative dates'],
    ['sunzip','氣泡飲商品頁切換規格，加入購物袋','soda product page pack size add to bag'],
    ['night-wave','音樂播放器切換曲目，調整播放進度','music player next track and seek audio']
  ]) {
    for (const text of [zh,en]) {
      const result=await lookup({text})
      assert.equal(result.items[0]?.id,id,text)
      assert.equal(result.items[0].matched.length,2)
    }
  }
  for(const [text,id] of [['導演台','cuecast'],['影片剪片','cutline'],['分鏡','takebook'],['混音台','mixroom'],
    ['庫存管理','stockroom'],['場地排程','daymark'],['角色權限','gatehouse'],['服務監控','pulsegrid']]){
    assert.equal((await lookup({text})).items[0]?.id,id,text)
  }
  assert.equal((await lookup({text:'後臺管理'})).status,'no-match')
  assert.equal((await lookup({text:'霓虹 普普風 山林攝影'})).status,'no-match')
})

async function browserFor(t) {
  const browser=await chromium.launch()
  const errors=[]
  t.after(async()=>{await browser.close();assert.deepEqual(errors,[])})
  return async (options={})=>{
    const page=await browser.newPage({offline:true,locale:'zh-TW',...options})
    page.setDefaultTimeout(6000)
    page.on('request',request=>{if(!request.url().startsWith('file:'))errors.push(request.url())})
    page.on('requestfailed',request=>errors.push(request.url()))
    page.on('pageerror',e=>errors.push(e.message))
    return page
  }
}

test('source gallery, README, mobile and desktop previews match the same 31 examples',async t=>{
  const open=await browserFor(t)
  const page=await open()
  await page.goto(url)
  const $=selector=>page.locator(selector)
  const catalog=JSON.parse(await readFile('skills/designweave/assets/cases.json','utf8'))
  const readme=await readFile('README.md','utf8')
  const ids=await $('article').evaluateAll(cards=>cards.map(el=>el.dataset.case))
  assert.equal(ids.length,31)
  assert.deepEqual(ids.slice(0,8),['cuecast','cutline','takebook','mixroom','stockroom','daymark','gatehouse','pulsegrid'])
  assert.deepEqual(ids.slice(8,16),['aerfield','hushform','portlane','margin','relay','signal','sunday','foldform'])
  assert.deepEqual(ids.slice(16,20),['tavola','wild-coast','forma','paper-isle'])
  assert.deepEqual(ids.slice(20,23),featured)
  assert.deepEqual(ids.toSorted(),catalog.entries.map(e=>e.id).toSorted())
  assert.equal(await $('article .swatches circle').count(),ids.length*3)
  for (const id of ids) {
    const item=$('article[data-case="'+id+'"]')
    assert.equal(await item.locator('.open').getAttribute('href'),id+'/index.html')
    for(const [mode,w] of [['desktop',1440],['mobile',390]]) {
      const src='previews/'+id+'-'+mode+'.webp'
      const img=item.locator('.'+mode)
      assert.equal(await img.getAttribute('src'),src)
      assert.ok(readme.includes('](examples/'+src+')'))
      assert.equal(await img.evaluate(async el=>{
        el.loading='eager'
        await el.decode()
        return el.naturalWidth
      }),w)
    }
  }
  for (const width of [320,360,390,650,651,760,761,768,1040,1050,1051,1440]) {
    await page.setViewportSize({width,height:844})
    for(const mode of ['mobile','desktop']){
      await $('button[data-mode='+mode+']').click()
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('html,header,article,.groups,.devices,.open')]
        .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName))
      assert.deepEqual(overflow,[],width+' '+mode)
    }
  }
  await $('[data-group="生活風格"]').click()
  assert.equal(await $('article:visible').count(),4)
  await $('[data-group="影像主視覺"]').click()
  assert.equal(await $('article:visible').count(),3)
  const first=$('article[data-case=mist-lodge] .shot')
  await first.focus()
  await page.keyboard.press('Enter')
  assert.ok(await $('dialog').isVisible())
  await page.keyboard.press('ArrowLeft')
  assert.equal(await $('#visit').evaluate(a=>a.href),linkTo('night-wave'))
  await $('#toggle').click()
  assert.match(await $('#picture').getAttribute('src'),/night-wave-mobile.webp$/)
  await page.keyboard.press('ArrowRight')
  await $('#next').click()
  assert.match(await $('#picture').getAttribute('src'),/sunzip-mobile.webp$/)
  await $('#previous').click()
  await page.keyboard.press('Escape')
  await first.locator('.mobile').waitFor({state:'visible'})
  await page.waitForFunction(()=>document.activeElement.matches('article[data-case="mist-lodge"] .shot'))
  await page.reload()
  assert.equal(await $('article:visible').count(),3)
  assert.equal(await $('[data-mode=mobile]').getAttribute('aria-pressed'),'true')
  await page.setViewportSize({width:320,height:740})
  await first.click()
  assert.ok(await $('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth))
  await $('#visit').click()
  await page.waitForURL(linkTo('mist-lodge'))
  assert.ok(await $('#booking').isVisible())
  const plain=await open({javaScriptEnabled:false})
  await plain.goto(url)
  assert.equal(await plain.locator('article:visible').count(),ids.length)
  assert.equal(await plain.locator('noscript a:visible').count(),ids.length)
  assert.ok(await plain.locator('.tools').isHidden())
})

test('mobile gallery preserves production, admin and business filters and recognizes previous links',async t=>{
  const open=await browserFor(t)
  const page=await open({viewport:{width:320,height:740}})
  const cases=()=>page.locator('article:visible').evaluateAll(cards=>cards.map(c=>c.dataset.case))
  await page.goto(url+'#device=mobile&group='+encodeURIComponent('本期新作'))
  assert.deepEqual(await cases(),['tavola','wild-coast','forma','paper-isle'])
  await page.locator('article:visible .shot').first().click()
  await page.goto(url+'#device=mobile&group='+encodeURIComponent('後臺管理'))
  await page.locator('dialog').waitFor({state:'hidden'})
  assert.deepEqual(await cases(),['stockroom','daymark','gatehouse','pulsegrid'])
  for(const [group,expected] of [
    ['影音製作',['cuecast','cutline','takebook','mixroom']],
    ['後台管理',['stockroom','daymark','gatehouse','pulsegrid']],
    ['企業官網',['aerfield','hushform','portlane','margin']],
    ['SaaS',['relay','signal','sunday','foldform']]
  ]){
    await page.locator('[data-group="'+group+'"]').click()
    await page.reload()
    assert.deepEqual(await cases(),expected)
    assert.equal(await page.locator('article .mobile:visible').count(),4)
    await page.locator('article:visible .shot').first().click()
    await page.keyboard.press('ArrowLeft')
    assert.equal(await page.locator('#visit').evaluate(a=>a.href),linkTo(expected.at(-1)))
    await page.keyboard.press('Escape')
  }
})

test('preview pages fit the image, respect keyboard controls and keep audio local',async t=>{
  const open=await browserFor(t)
  const page=await open()
  for(const id of featured){
    await page.goto(linkTo(id))
    await page.locator('img').evaluate(el=>el.decode())
    for(const width of [320,351,390,730,731,768,940,951,1101,1440]){
      await page.setViewportSize({width,height:width<700?780:900})
      const fits=await page.evaluate(()=>[...document.querySelectorAll('html,header,main,.headline,section,label,button')]
        .every(node=>node.scrollWidth<=node.clientWidth+1))
      assert.ok(fits,id+' @ '+width)
    }
  }
  const play=page.locator('#play')
  const seek=page.locator('#seek')
  assert.equal(await play.getAttribute('aria-label'),'播放')
  await seek.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await seek.inputValue(),'1')
  await play.click()
  await page.waitForFunction(()=>document.querySelector('#seek').valueAsNumber>=2)
  await play.click()
  assert.equal(await play.getAttribute('aria-label'),'播放')
  await page.locator('#volume').focus()
  await page.keyboard.press('Home')
  assert.equal(await page.locator('#volume').inputValue(),'0')
  await page.locator('#prev').click()
  assert.equal(await page.locator('h1').innerText(),'Vesper')
  assert.equal(await seek.inputValue(),'0')
  assert.ok(await page.locator('#error').isHidden())
})
