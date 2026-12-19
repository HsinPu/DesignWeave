// Developer-only renderer. The caller supplies validated, trusted original examples.
import { compactCapture } from './capture-png.mjs'
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { observe, step, validate } from '../skills/designweave/scripts/check.mjs'

const chunks=[]
for await (const chunk of process.stdin) chunks.push(chunk)
const input=JSON.parse(Buffer.concat(chunks).toString('utf8'))
const sizes = [[390,844],[1440,900],[320,768],[768,1024]]
const mime = {'.css':'text/css','.js':'text/javascript','.html':'text/html','.webp':'image/webp'}
const origin = 'https://cases.designweave.test'
const sha = data => createHash('sha256').update(data).digest('hex')
const browser = await chromium.launch({args:['--disable-gpu','--num-raster-threads=1','--force-color-profile=srgb','--disable-lcd-text']})

async function exercise(example, test, assets, shots, [width,height], capture) {
  const context = await browser.newContext({viewport:{width,height}, locale:'zh-TW',timezoneId:'Asia/Taipei',
    deviceScaleFactor:1, reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block',acceptDownloads:false})
  const errors=[]
  try {
    await context.routeWebSocket('**/*',socket=>{errors.push('socket');return socket.close()})
    await context.route('**/*',route=>{
      const request=route.request(), u=new URL(request.url()), key=u.pathname.slice(1)
      if(u.origin!==origin || request.method()!=='GET' || !assets.has(key)){
        errors.push('unexpected request')
        return route.abort()
      }
      const type=mime[extname(key)]
      return route.fulfill({body:assets.get(key),contentType:type.startsWith('text/')?type+'; charset=utf-8':type})
    })
    const page=await context.newPage()
    page.setDefaultTimeout(5000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('requestfailed',()=>errors.push('unavailable resource'))
    context.on('page',()=>errors.push('unexpected popup'))
    const url=new URL(test.path,origin)
    if(test.query)url.search=new URLSearchParams(test.query).toString()
    await page.goto(url.href)
    if (input.sites) {
      const native = await page.locator('html').getAttribute('data-site')
      if (native !== example.id || await page.locator('[data-work-link]').count()!==1 ||
        await page.locator('dw-next [data-open-work]').count()!==1) throw Error('Missing site task '+example.id)
    }
    if (example.files.includes('hero.webp')) {
      const hero = page.locator('img[src="hero.webp"]')
      await hero.waitFor({state:'visible'})
      await hero.evaluate(img=>img.decode())
    }
    await page.evaluate(()=>document.fonts.ready)
    for (const selector of test.see) {
      await step(page,['visible',selector],5000)
      // Apply the public plan's first-viewport contract at its two declared sizes.
      if (capture) {
        const {why}=await observe(page.locator(selector))
        if (why.length) throw Error('Invalid first-screen target '+selector+': '+why.join(', '))
      }
    }
    const states=example.states.filter(s=>s.test===test.id)
    for(let i=0;i<=test.steps.length;i++){
      if(i)await step(page,test.steps[i-1],5000)
      const state=states.find(s=>s.step===i)
      if(!state && i!==test.steps.length)continue
      if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))
        throw Error('horizontal overflow at '+i)
      if(!capture || !state)continue
      const name=state.id+'/'+width+'x'+height+'.png'
      // Fix pointer position. Do not modify the page to conceal visual defects.
      await page.mouse.move(0,0)
      await page.evaluate(async()=>{
        await document.fonts.ready
        await Promise.all([...document.images].filter(i=>i.offsetWidth).map(i=>i.decode()))
        for (const el of document.querySelectorAll('.plate')) {
          if (!el.offsetWidth) continue
          const url=getComputedStyle(el,'::before').backgroundImage.match(/^url\("(.+)"\)$/)?.[1]
          if (!url) throw Error('Missing artwork for '+el.className)
          const image=new Image()
          image.src=url
          await image.decode()
        }
      })
      // Modal evidence shows the real viewport. The rest of the site belongs in the full start shot.
      const fullPage=!(await page.locator('dialog[open]').count())
      const raw=await page.screenshot({animations:'disabled',caret:'hide',fullPage,timeout:12000})
      const data=input.sites?compactCapture(raw):raw
      const dir=join(input.folder,'previews',example.id)
      await mkdir(join(dir,state.id),{recursive:true})
      await writeFile(join(dir,name),data,{flag:'wx'})
      shots[name]=sha(data)
    }
    if(errors.length)throw Error(errors.join(', '))
  } catch(e) {
    throw Error([example.id,test.id,width,e.message].join(' / '),{cause:e})
  } finally {await context.close()}
}
try {
  for(const {example,plan,digest} of input.cases){
    validate(plan)
    const assets=new Map()
    for(const file of plan.files){
      const source=!input.sites && file==='examples/site.js'?'library/extended/navigation.js':file
      assets.set(file,await readFile(source))
    }
    const images={}
    for(const [index,size] of sizes.entries()){
      for(const test of plan.cases)await exercise(example,test,assets,images,size,index<2)
    }
    const info={id:example.id,version:example.version,source:digest,
      environment:{browser:browser.version(),platform:process.platform,locale:'zh-TW',scale:1},
      checks:plan.cases.map(c=>({test:c.id,steps:c.steps.length})),sizes,images}
    await writeFile(join(input.folder,example.id+'.json'),JSON.stringify(info,null,2)+'\n',{flag:'wx'})
    console.log(example.id,info.checks.length*sizes.length,'flows',Object.keys(images).length,'screens')
  }
} finally { await browser.close() }
