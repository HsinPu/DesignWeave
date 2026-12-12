// Audit a generated comparison, including every source and result image, by local file URL.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const root=pathToFileURL(resolve(process.argv[2],'index.html')).href
const browser=await chromium.launch()
try{
  const page=await browser.newPage({offline:true,locale:'zh-TW'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,150))})
  page.setDefaultTimeout(3000)
  await page.goto(root)
  const $=s=>page.locator(s)
  assert.equal(await $('.panel').count(),3,errors.join('\n'))
  await $('#next').focus()
  await page.keyboard.press('Enter')
  await page.waitForURL(root+'#T02')
  await page.goBack()
  await page.waitForFunction(()=>document.querySelector('#seq').textContent.includes('T01'))
  for(const width of [320,390,480,481,730,731,768,960,961,1024,1280,1440]){
    await page.setViewportSize({width,height:900})
    await page.evaluate(()=>document.querySelector('#tasks').open=true)
    const over=await page.evaluate(()=>[...document.querySelectorAll('body,header,main,nav,.panel,article,button,.report')]
      .filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName))
    assert.deepEqual(over,[],width+'px '+over.join(','))
  }
  const data=await page.evaluate(()=>JSON.parse(document.querySelector('#data').textContent))
  await $('nav [data-link=T04]').click()
  await $('[data-repeat="2"]').click()
  await $('[data-state="end"]').click()
  await page.waitForURL(root+'#T04/2/1440/end')
  await $('.skip').focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'brief')
  assert.equal(new URL(page.url()).hash,'#T04/2/1440/end')
  await $('details:not(#tasks) summary').first().click()
  assert.match(await $('.info details').first().innerText(),/保護頁/)
  let total=0,absent=0
  for(let i=1;i<=12;i++)for(const rep of [1,2])for(const size of [390,1440])for(const state of ['initial','end']){
    const id='T'+String(i).padStart(2,'0')
    const key=[id,rep,size,state].join('/')
    await page.goto(root+'#'+key)
    const rendered=data.screens.filter(r=>r.task===id&&r.repeat===rep)
    const leaf=size+(state==='end'?'-end':'')+'.png'
    const expected=rendered.filter(r=>r.files.includes(leaf)).map(r=>r.id+'-'+leaf).sort()
    await page.waitForFunction(expected=>JSON.stringify([...document.images].map(img=>img.src.split('/').pop()).sort())===
      JSON.stringify(expected),expected)
    total+=await page.evaluate(async()=>{
      await Promise.all([...document.images].map(img=>img.decode()))
      return document.images.length
    })
    absent+=await $('.absent').count()
    assert.equal(await $('nav [aria-current]').getAttribute('data-link'),id)
  }
  assert.equal(total,data.screens.reduce((sum,r)=>sum+r.files.length,0))
  assert.equal(total+absent,288)
  assert.deepEqual(errors,[])
  console.log('Verified 96 views,',total,'images,',absent,'explained gaps, 12 widths, keyboard, navigation and offline operation.')
}finally{await browser.close()}
