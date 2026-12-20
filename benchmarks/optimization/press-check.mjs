import {strict as assert} from 'node:assert'
import {join} from 'node:path'
import {readFile,readdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

// Simulate the two ways an offline browser can deny site storage. The
// visitor must still be able to confirm a choice, cancel and use the guide.
async function checkStorage(browser,folder,errors){
  for(const blocked of ['access','write']){
    const page=await browser.newPage({offline:true,viewport:{width:320,height:780},hasTouch:true})
    page.setDefaultTimeout(4200)
    try{
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('remote-request')})
      await page.addInitScript(reason=>{
        const denied=()=>{throw new DOMException('Storage unavailable','SecurityError')}
        if(reason==='access')Object.defineProperty(window,'localStorage',{get:denied})
        else Storage.prototype.setItem=denied
      },blocked)
      await page.goto(pathToFileURL(join(folder,'index.html')).href)
      const slot=id=>page.locator('[data-id='+id+']')
      await slot('afternoon').tap()
      await page.locator('#confirm').tap()
      assert.equal(await page.locator('dialog[open]').count(),0)
      assert.match(await page.locator('#notice').innerText(),/14:00.*僅本頁/)
      assert.equal(await slot('afternoon').getAttribute('aria-pressed'),'true')
      await slot('morning').tap()
      await page.keyboard.press('Escape')
      assert.equal(await slot('morning').getAttribute('aria-pressed'),'false')
      await page.getByRole('link').click()
      await page.getByRole('link').click()
      assert.equal(await page.locator('[aria-pressed="true"]').count(),0)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }finally{await page.close()}
  }
}

// Independent, public check of what a visitor can actually do on the offline sample.
export async function checkPress(root,copy){
  if(copy){
    for(const file of ['index.html','visit.html','booking.js'])
      assert.deepEqual(await readFile(join(root,file)),await readFile(join(copy,file)),file)
    const css=dir=>readFile(join(dir,'press.css'),'utf8')
    assert.equal(await css(copy),(await css(root)).replace('.times{gap:2px}', '.times{gap:12px}')
      .replace('.hint{color:#a2a098}', '.hint{color:#3e5064}'))
    assert.deepEqual((await readdir(copy)).sort(),(await readdir(root)).filter(k=>k!=='DESIGN.md').sort())
  }
  const browser=await chromium.launch(),errors=[],checks=[]
  try{
    for(const folder of [root,copy].filter(Boolean))await checkStorage(browser,folder,errors)
    for(const folder of [root,copy].filter(Boolean))for(const width of [320,390,768,1024,1440]){
      const phone=width<500
      const p=await browser.newPage({offline:true,viewport:{width,height:900},hasTouch:phone})
      try{
        p.setDefaultTimeout(4500)
        p.on('pageerror',e=>errors.push(e.message))
        p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('remote-request')})
        await p.goto(pathToFileURL(join(folder,'index.html')).href)
        const first=p.locator('[data-id=morning]'),last=p.locator('[data-id=afternoon]')
        const chosen=()=>p.evaluate(()=>localStorage.getItem('alley-press:session'))
        const facts=await p.evaluate(()=>{
          const [a,b]=Array.from(document.querySelectorAll('.times button'),el=>el.getBoundingClientRect())
          return {gap:b.x-a.right,color:getComputedStyle(document.querySelector('.hint')).color,
            overflow:document.documentElement.scrollWidth>innerWidth}
        })
        assert.deepEqual(facts,{gap:folder===root?2:12,color:folder===root?'rgb(162, 160, 152)':'rgb(62, 80, 100)',overflow:false})
        await p.keyboard.press('Tab')
        await p.keyboard.press('Tab')
        assert.ok(await first.evaluate(e=>e===document.activeElement))
        await p.keyboard.press('Enter')
        await p.keyboard.press('Escape')
        assert.equal(await chosen(),null)
        assert.ok(await first.evaluate(e=>e===document.activeElement))
        if(phone)await last.tap()
        else await last.click()
        await p.getByRole('button',{name:'確認',exact:true}).click()
        assert.equal(await chosen(),'afternoon')
        assert.equal(await first.getAttribute('aria-pressed'),'false')
        assert.equal(await last.getAttribute('aria-pressed'),'true')
        await p.reload()
        assert.match(await p.locator('#notice').textContent(),/14:00/)
        await first.click()
        await p.getByRole('button',{name:'取消',exact:true}).click()
        assert.equal(await chosen(),'afternoon')
        await p.getByRole('link').click()
        assert.equal(await p.locator('h1').textContent(),'課前須知')
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await p.getByRole('link').click()
        assert.match(await p.locator('#notice').textContent(),/14:00/)
        await first.click()
        await p.locator('#confirm').click()
        assert.equal(await chosen(),'morning')
        assert.equal(await last.getAttribute('aria-pressed'),'false')
        checks.push({width,...facts})
      }finally{await p.close()}
    }
  }finally{await browser.close()}
  assert.deepEqual(errors,[])
  return checks
}
