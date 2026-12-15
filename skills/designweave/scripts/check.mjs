import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve, isAbsolute, extname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

const hash = input => createHash('sha256').update(input).digest('hex')
const text = x => typeof x==='string' && x.trim().length>0
const name = x => text(x) && /^[a-z][a-z0-9_-]{0,60}$/.test(x)
const localPath = x => text(x) && x.split('/').every(s=>s && s!=='.' && s!=='..' && !/[\\:%?#]/.test(s))
function check(ok,message) { if (!ok) throw Error(message) }
function fields(obj, allowed) {
  check(obj && typeof obj==='object' && !Array.isArray(obj),'Expected object')
  for (const key of Object.keys(obj)) check(allowed.includes(key),'Unknown field: '+key)
}

export function validate(plan) {
  fields(plan,['files','origin','sizes','cases','timeoutMs'])
  check(Boolean(plan.files)!==Boolean(plan.origin),'Choose files OR origin')
  if (plan.origin) {
    const u = new URL(plan.origin)
    check(plan.origin===u.origin && u.protocol==='http:' && ['127.0.0.1','[::1]'].includes(u.hostname),
      'Use an exact HTTP loopback origin without a trailing slash')
  } else {
    check(Array.isArray(plan.files) && plan.files.length && plan.files.every(localPath),'Invalid files')
  }
  if (plan.timeoutMs!==undefined) check(Number.isInteger(plan.timeoutMs)&&plan.timeoutMs>=100&&plan.timeoutMs<=30000,'Invalid timeoutMs')
  check(Array.isArray(plan.sizes)&&plan.sizes.length&&plan.sizes.every(s=>Array.isArray(s)&&s.length===2&&
    s.every(n=>Number.isInteger(n)&&n>=160&&n<=4096)),'Expected [width,height] sizes')
  check(new Set(plan.sizes.map(String)).size===plan.sizes.length,'Duplicate size')
  check(Array.isArray(plan.cases)&&plan.cases.length,'No cases')
  const names = new Set()
  for (const c of plan.cases) {
    fields(c,['id','path','query','fragment','protect','protectWidths','ready','see','steps','events'])
    if(c.fragment!==undefined)check(text(c.fragment)&&!c.fragment.startsWith('#')&&!/[\x00-\x1f]/.test(c.fragment),'Invalid fragment')
    check(name(c.id)&&!names.has(c.id),'Invalid or duplicate case id')
    names.add(c.id)
    check((plan.origin && c.path==='/') || (localPath(c.path) &&
      (!plan.files||plan.files.includes(c.path))), 'Invalid fixture path')
    if(c.query!==undefined){
      check(c.query && typeof c.query==='object' && !Array.isArray(c.query) &&
        Object.entries(c.query).every(([key,value])=>name(key)&&typeof value==='string'),'Invalid query parameters')
    }
    check(c.protect===undefined||typeof c.protect==='boolean','Invalid protect flag')
    if (c.protectWidths!==undefined) check(!c.protect && Array.isArray(c.protectWidths) &&
      c.protectWidths.length && c.protectWidths.every(w=>plan.sizes.some(size=>size[0]===w)),
      'protectWidths must reference plan widths and cannot be combined with protect:true')
    if (c.ready!==undefined) check(text(c.ready),'Invalid ready selector')
    check(Array.isArray(c.see)&&c.see.length>0&&c.see.every(text),'List at least one visible selector')
    check(Array.isArray(c.steps)&&c.steps.length,'Missing steps')
    for (const step of c.steps) {
      check(Array.isArray(step),'Expected array step')
      const [op,selector,value,expected]=step
      const lengths={click:2,tabTo:2,press:3,fill:3,select:3,visible:2,hidden:2,
        text:3,value:3,attribute:4,count:3,checked:3}
      check(typeof op==='string'&&Object.hasOwn(lengths,op)&&step.length===lengths[op]&&text(selector),'Invalid step '+op)
      if (op==='count') check(Number.isInteger(value)&&value>=0,'Invalid count')
      else if (op==='checked') check(typeof value==='boolean','Expected boolean')
      else if (step.length>=3) check(typeof value==='string','Expected string for '+op)
      if (step.length===4) check(typeof expected==='string','Invalid expected attribute')
    }
    if (c.events!==undefined) {
      fields(c.events,Object.keys(c.events))
      for (const [event, details] of Object.entries(c.events)) {
        check(/^[\w:-]+$/.test(event)&&Array.isArray(details),'Invalid event details')
      }
    }
    check(c.steps.some(([op])=>['text','value','attribute','checked','count','visible','hidden'].includes(op))
      || Object.keys(c.events||{}).length,'No outcome assertion for '+c.id)
  }
}

async function readFiles(plan,root) {
  const map=new Map()
  const base=await realpath(root)
  for(const file of plan.files||[]) {
    const path=await realpath(resolve(base,file))
    const rel=relative(base,path)
    check(!rel.startsWith('..') && !isAbsolute(rel),'Fixture leaves project')
    map.set('/'+file,await readFile(path))
  }
  return map
}

export async function observe(locator) {
  return locator.evaluate(el=>{
    const r=el.getBoundingClientRect()
    const style=getComputedStyle(el)
    const why=[]
    if (r.width<=0||r.height<=0||r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5) why.push('bounds')
    if (style.visibility!=='visible'||!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) why.push('hidden')
    if (!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))) why.push('obscured')
    if (el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1) why.push('clipped')
    return {box:[r.x,r.y,r.width,r.height],why}
  })
}

export async function step(page, [op,selector,value,expected], timeout) {
  const loc=page.locator(selector)
  if (op==='click') return loc.click()
  if (op==='fill') return loc.fill(value)
  if (op==='select') return loc.selectOption(value)
  if (op==='tabTo') {
    for (let i=0;i<60;i++) {
      await page.keyboard.press('Tab')
      if (await loc.evaluate(e=>document.activeElement===e)) {
        const visible=await loc.evaluate(e=>{
          const s=getComputedStyle(e)
          return e.matches(':focus-visible') && ((s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0&&
            s.outlineColor!=='rgba(0, 0, 0, 0)') || s.boxShadow!=='none')
        })
        check(visible,'No outline or shadow on keyboard focus. Inspect custom indicators manually.')
        check(!(await observe(loc)).why.length,'Focused control is obscured or clipped')
        return
      }
    }
    throw Error('Not reached within 60 Tab steps')
  }
  if (op==='press') {
    check(await loc.evaluate(e=>document.activeElement===e),'Key target does not have focus')
    return page.keyboard.press(value)
  }
  if (op==='visible'||op==='hidden') return loc.waitFor({state:op})
  const until=Date.now()+timeout
  let actual
  const wanted=op==='attribute'?expected:value
  do {
    if (op==='count') actual=await loc.count()
    else if (op==='text') actual=await loc.isVisible() ? (await loc.innerText()).trim() : undefined
    else if (op==='value') actual=await loc.inputValue()
    else if (op==='attribute') actual=await loc.getAttribute(value)
    else actual=await loc.isChecked()
    if (actual===wanted) return
    await new Promise(resolve=>setTimeout(resolve,35))
  } while (Date.now()<until)
  throw Error('Outcome did not match: '+op)
}

// Decode only our generated screenshots on an isolated blank page. Retain both
// hashes. Subtle edge rasterization changes must not hide geometric changes.
export async function comparePixels(browser, a, b) {
  if (a.equals(b)) return {changed:0,maximum:0,allowed:0,equal:true}
  const page=await browser.newPage()
  try {
    return await page.evaluate(async parts=>{
      async function pixels(data) {
        const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
        const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
        const canvas=new OffscreenCanvas(bitmap.width,bitmap.height)
        const ctx=canvas.getContext('2d')
        ctx.drawImage(bitmap,0,0)
        return {w:bitmap.width,h:bitmap.height,rgba:ctx.getImageData(0,0,bitmap.width,bitmap.height).data}
      }
      const [left,right]=await Promise.all(parts.map(pixels))
      if (left.w!==right.w||left.h!==right.h) return {equal:false,dimensionMismatch:true}
      let changed=0,maximum=0
      for(let i=0;i<left.rgba.length;i+=4) {
        let delta=0
        for(let j=i;j<i+4;j++) delta=Math.max(delta,Math.abs(left.rgba[j]-right.rgba[j]))
        if(delta) changed++
        maximum=Math.max(maximum,delta)
      }
      const allowed=Math.min(64,Math.floor(left.w*left.h*0.0001))
      return {changed,maximum,allowed,equal:maximum<=6 && changed<=allowed}
    },[a.toString('base64'),b.toString('base64')])
  } finally { await page.close() }
}

async function scenario(browser,plan,c,[width,height],files,dir,base,baseline,repeat=false) {
  const key=c.id+'-'+width+'x'+height
  const record={key,protected:!!c.protect||!!c.protectWidths?.includes(width),issues:[],observed:[],completed:0}
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'zh-TW',
    timezoneId:'Asia/Taipei',acceptDownloads:false,serviceWorkers:'block',reducedMotion:'reduce'})
  const origin=plan.origin || 'https://designweave.test'
  const timeout=plan.timeoutMs||3500
  const fail=(reason,selector)=>record.issues.push({reason,selector})
  try {
    await context.routeWebSocket('**/*',socket=>socket.close())
    await context.route('**/*',async route=>{
      const url=new URL(route.request().url())
      if (url.origin!==origin || !['GET','HEAD'].includes(route.request().method())) return route.abort()
      if (plan.origin) {
        // A browser may follow a redirect before its next route interception.
        // Fetch one hop only. Never forward the request or a 3xx response.
        let response
        try {
          response=await route.fetch({maxRedirects:0,timeout})
          if(response.status()>=300 && response.status()<400) return await route.abort()
          return await route.fulfill({response})
        } catch {
          await route.abort().catch(()=>{})
          return
        } finally {await response?.dispose().catch(()=>{})}
      }
      let file
      try {file=decodeURIComponent(url.pathname)} catch {return route.abort()}
      if(!files.has(file)) return route.abort()
      const type={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
        '.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2',
        '.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]
      return route.fulfill({body:files.get(file),contentType:type||'application/octet-stream'})
    })
    const page=await context.newPage()
    page.setDefaultTimeout(timeout)
    page.on('pageerror',()=>fail('page-error'))
    const missing=new Set()
    const resource=request=>{
      const kind=request.resourceType()
      if (['document','script','stylesheet','image','font'].includes(kind)) missing.add(kind)
    }
    // A page can still show the expected words when all its styles are missing.
    // Keep resource types only. URLs may contain query parameters or local paths.
    page.on('requestfailed',resource)
    page.on('response',response=>{
      if(response.status()>=400)resource(response.request())
    })
    async function checkAssets(){
      const issues=await page.evaluate(()=>{
        const out=[]
        if([...document.querySelectorAll('link[rel~="stylesheet"]')].some(el=>
          !el.disabled && !el.relList.contains('alternate') && (!el.media||matchMedia(el.media).matches) && !el.sheet))
          out.push('stylesheet')
        if([...document.images].some(el=>el.currentSrc && el.complete && el.naturalWidth===0))
          out.push('image')
        return out
      })
      for(const kind of issues)missing.add(kind)
    }
    const events=new Map(Object.keys(c.events||{}).map(e=>[e,[]]))
    if (events.size) {
      await page.exposeFunction('__dwEvent',(name,detail)=>{events.get(name)?.push(detail)})
      await page.addInitScript(names=>{
        for (const type of names) document.addEventListener(type,e=>window.__dwEvent(type,e.detail))
      },[...events.keys()])
    }
    const target=new URL(c.path==='/'?origin:origin+'/'+c.path)
    if(c.query)target.search=new URLSearchParams(c.query).toString()
    if(c.fragment)target.hash=c.fragment
    check(target.origin===origin,'Unexpected page origin')
    const response=await page.goto(target.href,{waitUntil:'load'})
    check(response?.ok(),'Page did not load')
    if (c.ready) await page.locator(c.ready).waitFor({state:'visible'})
    await page.evaluate(()=>document.fonts.ready)
    // Inventory probes load a trusted local entry and only observe it. Never dispatch steps.
    if(!dir){
      await checkAssets()
      record.pages=await page.locator('[data-page]').evaluateAll(nodes=>nodes
        .filter(n=>n.getClientRects().length).map(n=>n.getAttribute('data-page'))
        .filter(id=>/^[\w-]{1,60}$/.test(id)).slice(0,100))
      record.controls=await page.locator('button:visible,input:visible,select:visible,textarea:visible').count()
      for(const selector of c.see)if(!await page.locator(selector).isVisible())fail('not-visible',selector)
      record.status=missing.size?'unverified':record.issues.length?'failed':'passed'
      return record
    }
    if (await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) fail('horizontal-overflow')
    for (const selector of c.see) {
      const loc=page.locator(selector)
      if (await loc.count()!==1) { fail('missing-or-ambiguous',selector);continue }
      const observation=await observe(loc)
      for(const why of observation.why) fail(why,selector)
      record.observed.push({selector,box:observation.box})
    }
    const capture=async suffix=>hash(await page.screenshot({path:join(dir,key+'-'+suffix+'.png'),animations:'disabled'}))
    await checkAssets()
    record.before=await capture('before')
    for (const instruction of c.steps) {
      try {
        await step(page,instruction,timeout)
        record.completed++
      } catch (err) {
        fail('step-'+(record.completed+1)+'-'+instruction[0],instruction[1])
        record.detail=err.name==='TimeoutError'?'timeout':err.message.split('\n')[0].slice(0,150)
        break
      }
    }
    record.after=await capture('after')
    await checkAssets()
    for (const [event,expected] of Object.entries(c.events||{})) {
      if (!isDeepStrictEqual(events.get(event),expected)) fail('event-mismatch',event)
    }
    if ((record.protected||repeat) && base) {
      const prior=base.cases.find(r=>r.key===key)
      if (!prior || prior.status!=='passed' || prior.protected!==record.protected) fail('missing-valid-reference')
      else {
        if (!isDeepStrictEqual(prior.observed,record.observed)) fail('protected-layout')
        record.pixels={}
        for (const phase of ['before','after']) {
          const filename=key+'-'+phase+'.png'
          const prev=await readFile(join(baseline,filename))
          check(hash(prev)===prior[phase],'Damaged baseline image')
          if (prior[phase]===record[phase]) continue
          const diff=await comparePixels(browser,prev,await readFile(join(dir,filename)))
          record.pixels[phase]=diff
          if (!diff.equal) fail('protected-image',phase)
        }
      }
    }
    if(missing.size) {
      record.missingResources=[...missing].sort()
      record.detail='Unavailable rendering resources: '+record.missingResources.join(', ')
      record.status='unverified'
    } else record.status=record.issues.length?'failed':'passed'
  } catch (e) {
    record.status='unverified'
    record.detail=e.message.split('\n')[0].slice(0,150)
  } finally { await context.close() }
  return record
}

export async function probe(plan,root=process.cwd()){
  validate(plan)
  const files=await readFiles(plan,root)
  const {chromium}=createRequire(resolve(root,'package.json'))('playwright')
  const browser=await chromium.launch({headless:true})
  try{
    const rows=[]
    for(const c of plan.cases)for(const size of plan.sizes){
      const data=await scenario(browser,plan,{...c,events:undefined},size,files)
      rows.push({id:c.id,size,status:data.status,pages:data.pages||[],controls:data.controls??null})
    }
    return {browser:browser.version(),platform:process.platform,rows}
  }finally{await browser.close()}
}

export async function run(plan,{root=process.cwd(),out,baseline,mode='verify',launch={},driverRoot=root,origin,repeat=false}={}) {
  validate(plan)
  if(repeat)check(mode==='verify'&&baseline&&!origin,'Repeat needs the same original site')
  // An isolated build may serve the same plan on another loopback port.
  if(origin!==undefined){
    check(plan.origin&&origin&&mode==='verify'&&baseline,'Preview origin needs a loopback reference')
    validate({...plan,origin})
  }
  check(mode==='capture'||mode==='verify','Invalid mode')
  check(mode!=='capture'||!baseline,'Do not replace an existing reference')
  check(mode!=='verify'||!plan.cases.some(c=>c.protect||c.protectWidths)||baseline,'Protected cases require a baseline')
  const digest=hash(JSON.stringify(plan))
  const base=baseline ? JSON.parse(await readFile(join(baseline,'report.json'),'utf8')):null
  if(base) check(base.plan===digest && base.mode==='capture','Plan or capture mismatch')
  check(text(out),'Missing evidence directory')
  await mkdir(dirname(resolve(out)),{recursive:true})
  await mkdir(out) // exclusive: never overwrite an earlier run
  const report={version:1,mode,plan:digest,status:'unverified',cases:[],platform:process.platform}
  let browser
  try {
    const files=await readFiles(plan,root)
    report.files=Object.fromEntries([...files].map(([p,data])=>[p,hash(data)]))
    const require=createRequire(resolve(driverRoot,'package.json'))
    const {chromium}=require('playwright')
    browser=await chromium.launch({headless:true,...launch})
    report.browser=browser.version()
    if (base) check(base.platform===report.platform&&base.browser===report.browser,'Capture environment mismatch')
    const effective=origin?{...plan,origin}:plan
    if(origin)report.previewOrigin=origin
    for(const c of plan.cases) for(const size of plan.sizes)
      report.cases.push(await scenario(browser,effective,c,size,files,out,base,baseline,repeat))
    report.status=report.cases.some(c=>c.status==='unverified') ? 'unverified'
      : report.cases.some(c=>c.status==='failed') ? 'failed' : 'passed'
  } catch(e) {
    report.detail=e.message.split('\n')[0].slice(0,180)
  } finally {
    await browser?.close()
    await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  }
  return report
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [mode,input,out,baseline,...other]=process.argv.slice(2)
  try {
    check(mode&&input&&out&&!other.length,'Usage: node check.mjs capture|verify plan.json new-folder [capture-folder]')
    const plan=JSON.parse((await readFile(input,'utf8')).replace(/^\uFEFF/,''))
    const report=await run(plan,{out,mode,baseline})
    for (const c of report.cases) console.log(c.key,c.status,c.issues.map(i=>i.reason).join(', '),c.detail||'')
    console.log(report.status,report.detail||'',join(out,'report.json'))
    process.exitCode={passed:0,failed:1,unverified:2}[report.status]
  } catch(e) {
    console.error('unverified:',e.message)
    process.exitCode=2
  }
}
