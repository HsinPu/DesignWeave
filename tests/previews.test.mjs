import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {lookup} from '../skills/designweave/scripts/cases.mjs'

const url = pathToFileURL(resolve('examples/index.html')).href
const featured = ['mist-lodge','sunzip','night-wave']
const groups = {
  '伺服器監控': ['beacon','hostline','rackbay','meshview','greenbar'],
  '登入頁面': ['cove','keyring','daypost','portal','hearth'],
  '影音製作': ['chroma','subtext','aircut','lumos','renderbay','cuecast','cutline','takebook','mixroom'],
  '後台管理': ['claims','dispatch','counter','shiftbook','remit','stockroom','daymark','gatehouse','pulsegrid'],
  '企業官網': ['strataworks','lenslab','loopmill','arcspan','roastery','aerfield','hushform','portlane','margin'],
  'SaaS': ['dealroom','slotty','ledgerly','polyglot','flowkit','relay','signal','sunday','foldform'],
  '生活風格': ['tea-day','stillwood','clayroom','pedal','sonata','tavola','wild-coast','forma','paper-isle'],
  '影像主視覺': ['brine','aurora','parfum','drift','orbital','mist-lodge','sunzip','night-wave'],
  '插畫與海報': ['kite','parade','soundcheck','sprout','moonmail','exhibition','folio','studio','market-cart'],
  '工作介面': ['noteboard','diffdesk','habitbox','cartograph','inbox','file-desk','assistant','filters','team-setup']
}
const recent = Object.values(groups).flatMap(ids=>ids.slice(0,5))
const linkTo = id => new URL(id + '/index.html', url).href

test('featured sites are searchable by task in Chinese and English',async()=>{
  for (const [id,zh,en] of [
    ['beacon','伺服器監控 CPU 用量','server fleet host metrics'],
    ['hostline','主機排序 勾選伺服器','server table pin servers'],
    ['rackbay','機架監控 設備溫度','rack monitoring inspect hardware'],
    ['meshview','跨區監控 區域主機','server topology regional servers'],
    ['greenbar','GPU 監控 暫停接單','GPU server drain queue'],
    ['cove','登入 顯示密碼','username and password show password'],
    ['keyring','通行密鑰 取消驗證','passwordless cancel passkey'],
    ['daypost','驗證碼登入 重新寄送','email otp resend code'],
    ['portal','工作區登入 企業登入','tenant login single sign-on'],
    ['hearth','切換帳號 PIN 登入','profile picker profile login'],
    ['chroma','調色台 儲存色調','color grading save grade'],
    ['subtext','字幕時碼 雙語字幕','caption timing subtitle editor'],
    ['aircut','播客剪輯 訪談排序','podcast edit reorder segments'],
    ['lumos','燈控台 燈光預設','stage lights stage cue'],
    ['renderbay','渲染佇列 渲染進度','render queue render progress'],
    ['claims','簽核後台 退回補件','expense approval return expense'],
    ['dispatch','配送調度 分派車輛','delivery dispatch assign driver'],
    ['counter','門市收銀 現金收款','cash register cash payment'],
    ['shiftbook','員工排班 班表','staff schedule work shift'],
    ['remit','對帳後台 合併收款','reconcile accounts match invoices'],
    ['strataworks','工程輪播 工程實績','construction carousel civil projects'],
    ['lenslab','光學官網 模組選型','exploded optics lens selector'],
    ['loopmill','再生材料官網 板材樣品','material swatches sample kit'],
    ['arcspan','工程藍圖 建築剖面','blueprint layers bridge detail'],
    ['roastery','咖啡批發 門市試算','coffee blend coffee volume'],
    ['dealroom','銷售漏斗 客戶跟進','sales funnel crm notes'],
    ['slotty','跨時區 跨國會議','timezone planner meeting scheduler'],
    ['ledgerly','MRR 營收變化','subscription analytics mrr breakdown'],
    ['polyglot','多語系網站 翻譯變數','switch locale translation placeholders'],
    ['flowkit','節點編輯器 分流測試','workflow builder workflow test'],
    ['tea-day','茶單 沖泡','tea list brew timer'],
    ['stillwood','木色 家具清單','wood finish furniture list'],
    ['clayroom','陶藝課 捏陶預約','glaze color pottery class'],
    ['pedal','單車路線 單車配速','cycle route cycling pace'],
    ['sonata','音樂會節目單 音樂廳選座','concert program seat map'],
    ['brine','潮汐表 衝浪課','surf tide surf lesson'],
    ['aurora','極光攝影 模擬曝光','aurora night exposure preview'],
    ['parfum','香調 緞帶','fragrance notes gift wrapping'],
    ['drift','跑鞋結構 鞋碼','shoe hotspots shoe size'],
    ['orbital','耳機試聽 合成音','headphone demo tone editor'],
    ['kite','風箏節 戶外節目表','festival conflict festival planner'],
    ['parade','插畫散步 集章','port walk stamp rally'],
    ['soundcheck','樂團陣容 舞台時鐘','music lineup stage clock'],
    ['sprout','植物圖鑑 種子紙袋','plant guide seed pouch'],
    ['moonmail','郵票設計 集郵冊','stamp design stamp album'],
    ['noteboard','便利貼 腦力激盪','sticky note idea board'],
    ['diffdesk','雙欄校稿 校稿註記','copy diff paragraph comment'],
    ['habitbox','習慣打卡 習慣週曆','habit check habit calendar'],
    ['cartograph','地圖選點 景點排序','map marker reorder stops'],
    ['inbox','郵件搜尋 郵件規則','mail search inbox rules'],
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
  for(const [text,id] of [
    ['管理好幾台 server 可以看到server 的狀況','beacon'],['監控server','beacon'],['server status','beacon'],
    ['伺服器比較','hostline'],['機櫃巡檢','rackbay'],['跨區延遲','meshview'],['GPU監控','greenbar'],
    ['登入頁面風格','cove'],['log in','cove'],['通行密鑰','keyring'],['OTP 登入','daypost'],
    ['SSO 登入','portal'],['PIN 登入','hearth'],['導演台','cuecast'],['影片剪片','cutline'],['分鏡','takebook'],['混音台','mixroom'],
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

test('source gallery, both READMEs and both preview sizes match the same 81 examples',async t=>{
  const open=await browserFor(t)
  const page=await open()
  await page.goto(url)
  const $=selector=>page.locator(selector)
  const catalog=JSON.parse(await readFile('skills/designweave/assets/cases.json','utf8'))
  const languages=['README.md','README.zh-TW.md']
  const guides=await Promise.all(languages.map(file=>readFile(file,'utf8')))
  for(const [index,guide] of guides.entries()){
    assert.ok(guide.includes(']('+languages[1-index]+')'))
  }
  const commands=guide=>guide.match(/^```sh\n[\s\S]*?^```/gm)
  assert.ok(commands(guides[0])?.length)
  assert.deepEqual(commands(guides[0]),commands(guides[1]))
  const ids=await $('article').evaluateAll(cards=>cards.map(el=>el.dataset.case))
  assert.equal(ids.length,81)
  assert.deepEqual(ids,Object.values(groups).flat())
  assert.deepEqual(ids.toSorted(),catalog.entries.map(e=>e.id).toSorted())
  assert.equal(await $('article .swatches circle').count(),ids.length*3)
  for (const id of ids) {
    const item=$('article[data-case="'+id+'"]')
    assert.equal(await item.locator('.open').getAttribute('href'),id+'/index.html')
    for(const guide of guides)assert.ok(guide.includes('](examples/'+id+'/index.html)'))
    for(const [mode,w] of [['desktop',1440],['mobile',390]]) {
      const src='previews/'+id+'-'+mode+'.webp'
      const img=item.locator('.'+mode)
      assert.equal(await img.getAttribute('src'),src)
      for(const guide of guides)assert.ok(guide.includes('](examples/'+src+')'))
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
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('html,header,article,.tools,.controls,.groups,.devices,.open')]
        .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName))
      assert.deepEqual(overflow,[],width+' '+mode)
    }
  }
  await $('[data-group="生活風格"]').click()
  assert.equal(await $('article:visible').count(),9)
  await $('[data-group="影像主視覺"]').click()
  assert.equal(await $('article:visible').count(),8)
  const first=$('article[data-case=mist-lodge] .shot')
  await first.focus()
  await page.keyboard.press('Enter')
  assert.ok(await $('dialog').isVisible())
  await page.keyboard.press('ArrowLeft')
  assert.equal(await $('#visit').evaluate(a=>a.href),linkTo('orbital'))
  await $('#toggle').click()
  assert.match(await $('#picture').getAttribute('src'),/orbital-mobile.webp$/)
  await page.keyboard.press('ArrowRight')
  await $('#next').click()
  assert.match(await $('#picture').getAttribute('src'),/sunzip-mobile.webp$/)
  await $('#previous').click()
  await page.keyboard.press('Escape')
  await first.locator('.mobile').waitFor({state:'visible'})
  await page.waitForFunction(()=>document.activeElement.matches('article[data-case="mist-lodge"] .shot'))
  await page.reload()
  assert.equal(await $('article:visible').count(),8)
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

test('mobile gallery remembers all ten series, compares within the filter and recognizes previous links',async t=>{
  const open=await browserFor(t)
  const page=await open({viewport:{width:320,height:740}})
  const cases=()=>page.locator('article:visible').evaluateAll(cards=>cards.map(c=>c.dataset.case))
  await page.goto(url+'#device=mobile&group='+encodeURIComponent('本期新作'))
  assert.deepEqual(await cases(),groups['生活風格'])
  await page.locator('article:visible .shot').first().click()
  await page.goto(url+'#device=mobile&group='+encodeURIComponent('後臺管理'))
  await page.locator('dialog').waitFor({state:'hidden'})
  assert.deepEqual(await cases(),groups['後台管理'])
  for(const [group,expected] of Object.entries(groups)){
    await page.locator('[data-group="'+group+'"]').click()
    await page.reload()
    assert.deepEqual(await cases(),expected)
    assert.equal(await page.locator('article .mobile:visible').count(),expected.length)
    await page.locator('article:visible .shot').first().click()
    await page.keyboard.press('ArrowLeft')
    assert.equal(await page.locator('#visit').evaluate(a=>a.href),linkTo(expected.at(-1)))
    await page.keyboard.press('Escape')
    await page.locator('#recent').check()
    assert.deepEqual(await cases(),expected.slice(0,5))
    await page.locator('#recent').uncheck()
  }
})

test('search, new works and group share a URL without leaking unrelated matches',async t=>{
  const open=await browserFor(t)
  const page=await open({viewport:{width:390,height:844}})
  const $=selector=>page.locator(selector)
  const cases=()=>$('article:visible').evaluateAll(cards=>cards.map(c=>c.dataset.case))
  await page.goto(url+'#new=1')
  assert.deepEqual(await cases(),recent)
  for(const [query,expected] of [['監控server',groups['伺服器監控']],['主機監控',groups['伺服器監控']],['SERVER',groups['伺服器監控']],
    ['login',groups['登入頁面']],['SSO',['portal']],['OTP',['daypost']],['GPU',['greenbar']],
    ['PIN 登入',['hearth']],['機櫃',['rackbay']],['後臺管理',groups['後台管理'].slice(0,5)]]){
    await $('#query').fill(query)
    assert.deepEqual(await cases(),expected,query)
  }
  await page.goto(url+'#group=server&device=mobile')
  await $('body[data-device=mobile]').waitFor()
  assert.deepEqual(await cases(),groups['伺服器監控'])
  await page.goto(url+'#group=login&device=mobile')
  await $('[data-case=cove]').waitFor()
  assert.deepEqual(await cases(),groups['登入頁面'])
  await $('#recent').check()
  await $('#query').fill(' SSO 登入 ')
  await page.reload()
  assert.ok(await $('#recent').isChecked())
  assert.equal(await $('#query').inputValue(),'SSO 登入')
  assert.equal(await $('[data-group="登入頁面"]').getAttribute('aria-pressed'),'true')
  assert.equal(await $('[data-mode=mobile]').getAttribute('aria-pressed'),'true')
  assert.deepEqual(await cases(),['portal'])
  await $('article:visible .shot').click()
  assert.equal(await $('#index').textContent(),'1 / 1')
  assert.ok(await $('#next').isDisabled() && await $('#previous').isDisabled())
  await page.keyboard.press('ArrowRight')
  assert.equal(await $('#visit').evaluate(a=>a.href),linkTo('portal'))
  await page.keyboard.press('Escape')
  await $('#query').fill('GPU')
  assert.ok(await $('#none').isVisible())
  await $('#reset').click()
  assert.ok(await $('#query').evaluate(el=>el===document.activeElement))
  assert.equal(await $('#match').textContent(),'共 81 個案例')
  assert.deepEqual(await cases(),Object.values(groups).flat())
  assert.equal(await $('[data-mode=mobile]').getAttribute('aria-pressed'),'true')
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
