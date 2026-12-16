import {extname} from 'node:path'
import {step,validate} from './check.mjs'
import {ensure,sha} from './spec-model.mjs'
import {layoutFacts,layoutResults,focusResults} from './qa-layout.mjs'

const types={'.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript',
  '.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml',
  '.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.avif':'image/avif'}
export async function withPage(env,action){
  const {browser,plan,point,assets}=env
  const {check}=plan,c=check.cases.find(c=>c.id===point.case),task=plan.tasks.find(t=>t.id===c.id)
  const origin=env.origin||check.origin||'http://127.0.0.1:12345'
  if(env.origin){ensure(check.origin,'Only override a compiled origin');validate({...check,origin})}
  const timeout=check.timeoutMs||3500
  const [width,height]=point.size
  const context=await browser.newContext({viewport:{width,height},hasTouch:point.input==='touch',deviceScaleFactor:plan.pixelRatio||1,
    colorScheme:point.theme,locale:plan.locale||'zh-TW',timezoneId:'UTC',serviceWorkers:'block',acceptDownloads:false,reducedMotion:'reduce'})
  const gaps=new Set(),loaded=new Map()
  try{
    await context.routeWebSocket('**/*',ws=>{gaps.add('websocket');ws.close()})
    await context.route('**/*',async r=>{
      const req=r.request(),url=new URL(req.url())
      let response
      try{
        ensure(url.origin===origin&&!url.username&&!url.password&&['GET','HEAD'].includes(req.method()),'blocked')
        const path=decodeURIComponent(url.pathname)
        const file=check.origin?plan.build[path]:path.slice(1)
        const body=assets.get(file)
        ensure(body,'Unlisted asset')
        if(check.origin){
          response=await r.fetch({maxRedirects:0,timeout})
          ensure(response.status()===200,'Unavailable asset')
          if(req.method()==='GET')ensure(body.equals(await response.body()),'Build mismatch')
          loaded.set(path,sha(body))
          return await r.fulfill({response})
        }
        loaded.set(path,sha(body))
        return await r.fulfill({body,contentType:types[extname(file).toLowerCase()]||'application/octet-stream'})
      }catch{
        gaps.add('blocked-or-mismatched-'+req.resourceType())
        await r.abort().catch(()=>{})
      }finally{await response?.dispose().catch(()=>{})}
    })
    const page=await context.newPage()
    page.setDefaultTimeout(timeout)
    page.on('pageerror',()=>gaps.add('script-error'))
    page.on('popup',p=>{gaps.add('popup');p.close().catch(()=>{})})
    page.on('download',d=>{gaps.add('download');d.cancel().catch(()=>{})})
    page.on('requestfailed',r=>gaps.add('missing-'+r.resourceType()))
    if(plan.time)await page.clock.setFixedTime(new Date(plan.time))
    const events=new Map(Object.keys(c.events||{}).map(k=>[k,[]]))
    if(events.size){
      await page.exposeFunction('__qaRecord',(name,data)=>events.get(name)?.push(data))
      await page.addInitScript(names=>{
        for(const name of names)document.addEventListener(name,e=>window.__qaRecord(name,e.detail))
      },[...events.keys()])
    }
    const url=new URL(c.path==='/'?origin:origin+'/'+c.path)
    if(c.query)url.search=new URLSearchParams(c.query).toString()
    if(c.fragment)url.hash=c.fragment
    ensure(url.origin===origin,'Unexpected target')
    const response=await page.goto(url.href)
    ensure(response?.ok(),'Missing page')
    const ready=async selector=>{
      if(selector)await page.locator(selector).waitFor({state:'visible'})
      await page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))})
      if(await page.evaluate(()=>[...document.images].some(e=>e.currentSrc&&e.complete&&!e.naturalWidth)||
        [...document.querySelectorAll('link[rel=stylesheet]')].some(e=>!e.disabled&&!e.sheet&&(!e.media||matchMedia(e.media).matches))))
        gaps.add('missing-asset')
    }
    await ready(c.ready)
    if(task.as)await page.locator(task.as).waitFor({state:'visible'})
    if(point.stress==='spacing')await page.addStyleTag({content:'*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}'})
    if(point.stress==='zoom')await page.evaluate(()=>{
      const all=[document.documentElement,...document.querySelectorAll('body,body *')]
      const sizes=all.map(e=>parseFloat(getComputedStyle(e).fontSize))
      all.forEach((e,i)=>e.style?.setProperty('font-size',sizes[i]*2+'px','important'))
    })
    const result=await action({page,c,task,events,timeout,ready,gaps,loaded})
    return {result,gaps:[...gaps],loaded:Object.fromEntries(loaded)}
  }finally{await context.close()}
}
export async function advance(ctx,after){
  for(const instruction of ctx.c.steps.slice(0,after))await step(ctx.page,instruction,ctx.timeout)
}
export async function inspectLayout(page,plan){
  const facts=await page.evaluate(layoutFacts,{exceptions:plan.design?.exceptions,masks:plan.masks})
  const results=layoutResults(facts,plan.design)
  return {...results,facts}
}
export async function inspectPoint(env,collect){
  return withPage(env,async ctx=>{
    const {page}=ctx,{point,plan}=env
    try{await advance(ctx,point.stage.after)}
    catch{ctx.gaps.add('incomplete-step')}
    await ctx.ready(point.stage.ready)
    const record=await inspectLayout(page,plan)
    if(collect)await collect(record,ctx)
    record.rows.push(...await focusResults(page,record.facts.items,plan.design))
    return record
  })
}
