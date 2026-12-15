// Replay approved originals or preview copies under the same browser conditions.
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {step} from '../../skills/designweave/scripts/check.mjs'

export const json=async file=>JSON.parse(await readFile(file,'utf8'))
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const devices=[[1440,900],[390,844]]
export const contextOptions={locale:'zh-TW',timezoneId:'Asia/Taipei',deviceScaleFactor:1,
  reducedMotion:'reduce',colorScheme:'light',offline:true,serviceWorkers:'block',acceptDownloads:false}
export const environment=browser=>({chromium:browser.version(),platform:process.platform,locale:'zh-TW',
  timezone:'Asia/Taipei',scale:1,reducedMotion:true,devices})
export const settle=page=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))

export async function pool(items,jobs,run){
  assert.ok(Number.isInteger(jobs)&&jobs>=1&&jobs<=6,'Use 1–6 workers')
  const queue=items.map((item,i)=>[item,i]),results=[]
  let error
  async function worker(){
    while(!error&&queue.length){
      const [item,i]=queue.shift()
      try{results[i]=await run(item,i)}catch(e){error??=e}
    }
  }
  await Promise.all(Array.from({length:jobs},worker))
  if(error)throw error
  return results
}

export async function openPage(browser,width,height,callback,{acceptDownloads=false}={}){
  const ctx=await browser.newContext({...contextOptions,acceptDownloads,viewport:{width,height}})
  const page=await ctx.newPage()
  page.setDefaultTimeout(12000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message.slice(0,180)))
  page.on('requestfailed',r=>errors.push('Missing '+r.url().split('/').pop()))
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push('Unexpected network request')})
  try{
    const result=await callback(page)
    assert.deepEqual(errors,[])
    return result
  }finally{await ctx.close()}
}

export async function walk({browser,id,width,height,file='examples/'+id+'/index.html',before,inspect,after}){
  const site=await json('library/cases/'+id+'/case.json'),plan=await json('examples/'+id+'/check.json')
  const base=pathToFileURL(resolve(file))
  const load=async(page,url)=>{
    await page.goto(url.href)
    await page.evaluate(()=>document.fonts.ready)
    await page.mouse.move(0,0)
  }
  async function visit(page,kind,key){
    await page.mouse.move(0,0)
    await settle(page)
    const current=await page.locator('[data-page]:visible').getAttribute('data-page')
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.view),current)
    if(kind==='route')assert.equal(current,key,id+' direct route '+key)
    const record={kind,key,view:current,width,id}
    await inspect(page,record)
    return current
  }
  const routes=await openPage(browser,width,height,async page=>{
    await load(page,base)
    const names=await page.locator('[data-page]').evaluateAll(nodes=>nodes.map(el=>el.dataset.page))
    assert.ok(names.includes('home')&&names.length===new Set(names).size)
    for(const name of names){
      const url=new URL(base)
      url.hash=name
      await page.goto('about:blank')
      await load(page,url)
      await visit(page,'route',name)
    }
    return names
  })
  const states={}
  await openPage(browser,width,height,async page=>{
    for(const test of plan.cases){
      const url=new URL(base)
      if(test.query)url.search=new URLSearchParams(test.query).toString()
      await load(page,url)
      for(const sel of test.see)await step(page,['visible',sel],12000)
      const checks=site.states.filter(s=>s.test===test.id)
      if(before)await before(page,test)
      for(let i=0;i<=test.steps.length;i++){
        if(i)await step(page,test.steps[i-1],12000)
        for(const s of checks.filter(s=>s.step===i)){
          if(s.assert)await step(page,s.assert,12000)
          assert.ok(!Object.hasOwn(states,s.id))
          states[s.id]=await visit(page,'state',s.id)
          assert.ok(routes.includes(states[s.id]),id+' '+s.id)
          if(after)await after(page,test,s)
        }
      }
    }
  })
  assert.deepEqual(Object.keys(states).sort(),site.states.map(s=>s.id).sort())
  return {routes,states:Object.fromEntries(site.states.map(s=>[s.id,states[s.id]]))}
}
