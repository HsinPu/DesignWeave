import {extname} from 'node:path'
import {ensure,digest,sha} from './spec-model.mjs'
import {driver} from './qa-plan.mjs'
import {render,buildId} from './auto-build.mjs'
import {local} from './redesign-core.mjs'

const origin='http://127.0.0.1:18131'
const types={'.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8','.js':'text/javascript',
  '.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2'}
const csp="default-src 'self'; connect-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; worker-src 'none'; frame-src 'self'; form-action 'self'; base-uri 'none'"
export const launchSR=root=>driver(root).chromium.launch({args:['--disable-partial-raster','--disable-background-networking']})
export async function snapshot(tree,options,sources=tree.sources){
  const view=await render({tree,work:options.work,toolchain:options.toolchain},sources)
  const entries=view.build?Object.entries(view.build).map(([url,f])=>[url.slice(1),view.assets.get(f)]):[...view.assets]
  const manifest=Object.fromEntries(entries.map(([k,v])=>[k,sha(v)]))
  return {assets:new Map(entries),manifest,id:digest({manifest,build:buildId(view)})}
}
export function routeURL(path){
  ensure(typeof path==='string'&&path.length<=500&&!/[\u0000-\u001f\\]/.test(path),'Unsafe route')
  local(path.split(/[?#]/,1)[0])
  const url=new URL('/'+path,origin)
  ensure(url.origin===origin&&!url.username&&!url.password,'Unsupported origin')
  return url.href
}
export const fromURL=href=>{
  const u=new URL(href)
  ensure(u.origin===origin,'Unexpected navigation')
  return decodeURIComponent(u.pathname.slice(1))+u.search+u.hash
}
export async function settle(page){
  await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  })
}
// All requests end in fulfill or abort. No filesystem origin, request forwarding or project server.
export async function isolate(browser,view,point,act){
  const {path,width=1440,height=900,theme='light',mocks=[],timeout=2600}=point
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<=480,deviceScaleFactor:1,
    offline:true,locale:'zh-TW',reducedMotion:'reduce',colorScheme:theme,timezoneId:'UTC',
    acceptDownloads:false,serviceWorkers:'block',permissions:[]})
  const gaps=new Set(),loaded=new Map(),calls=[],seen=new Set()
  try{
    await context.routeWebSocket('**/*',ws=>{gaps.add('websocket');ws.close()})
    await context.route('**/*',async r=>{
      const req=r.request()
      try{
        const u=new URL(req.url())
        ensure(u.origin===origin&&!u.username&&!u.password,'external-request')
        const file=decodeURIComponent(u.pathname.slice(1))||'index.html'
        const body=view.assets.get(file)
        if(body&&['HEAD','GET'].includes(req.method())){
          const ext=extname(file).toLowerCase()
          ensure(types[ext]&&sha(body)===view.manifest[file],'invalid-asset')
          loaded.set(file,view.manifest[file])
          return await r.fulfill({body,contentType:types[ext],headers:{'content-security-policy':csp,
            'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}})
        }
        const expected=mocks[calls.length],url=u.pathname+u.search
        const request={method:req.method(),url:sha(url),body:sha(req.postDataBuffer()||Buffer.alloc(0))}
        calls.push(request)
        ensure(expected&&req.method()===expected.method&&url===expected.url&&
          request.body===sha(expected.body||'')&&!body,'unexpected-request')
        if(expected.delay)await new Promise(done=>setTimeout(done,expected.delay))
        if(expected.abort){seen.add(req);return await r.abort('timedout')}
        return await r.fulfill({status:expected.status||200,json:expected.response??{}})
      }catch(err){
        gaps.add(['external-request','invalid-asset','unexpected-request'].includes(err.message)?err.message:'blocked-request')
        await r.abort().catch(()=>{})
      }
    })
    const page=await context.newPage()
    context.on('page',p=>{gaps.add('popup');p.close().catch(()=>{})})
    page.setDefaultTimeout(timeout)
    page.on('pageerror',()=>gaps.add('script-error'))
    page.on('download',d=>{gaps.add('download');d.cancel().catch(()=>{})})
    page.on('dialog',d=>{gaps.add('dialog');d.dismiss().catch(()=>{})})
    page.on('requestfailed',req=>{if(!seen.has(req))gaps.add('missing-'+req.resourceType())})
    page.on('console',msg=>{if(/content security policy|violates the following/i.test(msg.text()))gaps.add('content-policy')})
    await page.clock.setFixedTime(new Date('2025-05-14T10:00:00.000Z'))
    const opening=performance.now()
    const response=await page.goto(routeURL(path),{waitUntil:'load'})
    ensure(response?.ok(),'Entry not loaded')
    await settle(page)
    point.timing?.('load',performance.now()-opening)
    const result=await act(page,{gaps,loaded,calls})
    await settle(page)
    if(calls.length!==mocks.length)gaps.add('incomplete-requests')
    if(await page.evaluate(()=>[...document.images].some(e=>e.complete&&e.currentSrc&&!e.naturalWidth)))gaps.add('missing-image')
    return {result,loaded:Object.fromEntries(loaded),calls,gaps:[...gaps].sort()}
  }finally{await context.close()}
}

// Executed in the isolated page. Return bounded, descriptive data, never commands, tokens, cookies or passwords.
function readSurface(){
  const elementsFor=[],rows=[],titles=[],texts=[],landmarks=[],markers=[],states=[],panels=[],gaps=[]
  let elements=0
  const norm=s=>s?.replace(/\s+/g,' ').trim()||''
  const label=e=>norm(e.getAttribute('aria-label')||e.labels?.[0]?.innerText||e.innerText||e.getAttribute('alt')||e.getAttribute('title')||e.getAttribute('placeholder')).slice(0,160)
  const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'
  const key=e=>['data-key','data-id','data-uid','data-row-id','data-sku','data-testid','id'].map(a=>e.getAttribute(a)).find(x=>x&&x.length<90&&!x.startsWith('dw-sr-'))
  const rect=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(n=>Math.round(n))}
  const rowSelector='tr,li,article,section,[role=row],[data-id],[data-key],[data-row-id],[data-sku]'
  const locator=e=>{
    if(e.id&&!e.id.startsWith('dw-sr-')&&/^[A-Za-z][\w-]{0,80}$/.test(e.id))return '#'+e.id
    const path=[]
    for(let n=e;n&&path.length<12;n=n.parentElement||n.getRootNode().host){
      const parent=n.parentNode
      if(n.id&&/^[A-Za-z][\w-]{0,80}$/.test(n.id)){path.unshift('#'+n.id);break}
      path.unshift(n.localName+':nth-child('+([...parent.children].indexOf(n)+1)+')')
    }
    return path.join(' ')
  }
  function walk(root){
    for(const e of root.children){
      if(++elements>5000){gaps.push('element-limit');return}
      if(e.matches('script,style,template,noscript,head,[data-dw-sr-ui]'))continue
      const tag=e.localName,role=e.getAttribute('role')
      if(visible(e)){
        if(e.matches('h1,h2,h3,[role=heading]'))titles.push(label(e))
        if(e.matches('nav,main,header,footer,aside,article,section,table,[role=main],[role=navigation],[role=dialog]')){
          const heading=e.querySelector('h1,h2,h3,[role=heading]')
          landmarks.push({tag:role||tag,id:key(e),title:heading?label(heading):'',box:rect(e)})
        }
        if(e.matches('[data-page],[role=tabpanel],dialog,[aria-live],output,details'))states.push([tag,key(e),e.open??null,label(e)])
        if(e.matches('[data-dw-sr-panel]'))panels.push([e.getAttribute('data-dw-sr-panel'),rect(e)])
        if(e.matches('[data-id],[data-key],[data-row-id],[data-sku],[data-testid]'))markers.push([tag,key(e),norm(e.innerText)])
        if(e.matches('canvas,object,embed,video,audio,[contenteditable=true],input[type=password],input[type=file]'))gaps.push('unverified-control')
        if(e.matches('a[href],button,select,input:not([type=hidden]),textarea,summary,[role=button],[role=tab],[role=switch],[role=link]')){
          const group=e.parentElement?.closest(rowSelector)
          const hint=group&&[...group.querySelectorAll('h2,h3,th,td,strong,span,[data-id]')].find(n=>visible(n)&&!n.closest('button,a'))
          const id=key(e),row=group&&(key(group)||norm(hint?.innerText).slice(0,100))
          const href=e.getAttribute('href')
          const name=label(e)
          const info={tag,role:role||'',type:e.type||'',id,row,name,disabled:!!e.disabled||e.getAttribute('aria-disabled')==='true',
            state:['aria-selected','aria-pressed','aria-checked','aria-expanded','aria-current','aria-invalid'].map(k=>e.getAttribute(k)),
            checked:e.checked??null,href:href||null,field:e.getAttribute('name')||null}
          const form=e.form
          if(form)info.form=[form.getAttribute('method'),form.getAttribute('action')]
          elementsFor.push(e)
          rows.push({...info,selector:locator(e),box:rect(e),value:/^(input|textarea|select)$/.test(tag)&&!['password','file'].includes(e.type)?e.value:null})
        }
        for(const c of e.childNodes)if(c.nodeType===3&&norm(c.nodeValue))texts.push(norm(c.nodeValue))
      }
      if(e.shadowRoot)walk(e.shadowRoot)
      if(!e.matches('[hidden], [aria-hidden=true]')||visible(e))walk(e)
    }
  }
  walk(document)
  if(rows.length>120||texts.length>2000)gaps.push('surface-limit')
  const main=document.querySelector('main,[role=main]')||document.body
  const s=getComputedStyle(main)
  const zones=[...main.children].slice(0,90).map(e=>{
    const name=e.matches('h1,h2,h3,h4')?e:e.querySelector('h1,h2,h3,h4,legend,caption')
    const keys=elementsFor.flatMap((c,i)=>c===e||e.contains(c)?[i]:[])
    return {tag:e.localName,id:e.id||null,role:e.getAttribute('role'),visible:visible(e),keys,
      heading:name?label(name):norm(e.getAttribute('aria-label')).slice(0,100),
      detail:e.matches('output,[aria-live],dialog,[role=status]')||!!e.querySelector('output,[aria-live],dialog,[role=status]'),
      list:e.matches('table,ol,ul,[role=list]')||!!e.querySelector('table,ol,ul,[role=list]'),
      refs:[...e.querySelectorAll('[aria-controls]'),e].map(c=>c.getAttribute('aria-controls')).filter(Boolean)}
  })
  const after=main.nextElementSibling
  const lastGap=after&&visible(after)&&s.display==='block'&&s.marginBottom==='0px'&&getComputedStyle(after).marginTop==='0px'?
    after.getBoundingClientRect().top-main.getBoundingClientRect().bottom:0
  const boundary={endSpace:lastGap>0&&lastGap<=96?lastGap:0,count:document.querySelectorAll('main,[role=main]').length,tag:main.localName,
    id:main.id||null,visible:visible(main),zones,links:rows.filter(c=>c.href?.startsWith('#')).map(c=>c.href)}
  return {boundary,titles:titles.slice(0,90),controls:rows.slice(0,120),texts:texts.slice(0,2000),markers,landmarks,states,gaps:[...new Set(gaps)],panels,
    style:{font:s.fontFamily.slice(0,90),size:s.fontSize,color:s.color,background:s.backgroundColor,box:rect(main)},
    width:innerWidth,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),height:document.documentElement.scrollHeight,
    lang:document.documentElement.lang,shadow:!!document.querySelector(':defined')&&[...document.querySelectorAll('*')].some(e=>e.shadowRoot)}
}
const sorted=a=>a.map(i=>digest(i)).sort()
export async function observePage(page){
  const frames=page.frames()
  const results=[]
  ensure(frames.length<=8,'Frame budget exceeded')
  for(const [i,frame] of frames.entries()){
    const path=fromURL(frame.url())
    const data=await frame.evaluate(readSurface)
    const {texts,markers,controls,states,...rest}=data
    ensure(Buffer.byteLength(JSON.stringify(data))<=512*1024,'Surface budget exceeded')
    const normalized=controls.map(({value,...c})=>({...c,valueHash:value===null?null:sha(value)}))
    const proof=digest({path,controls:sorted(normalized.map(({selector,box,...item})=>item)),texts:sorted(texts),
      markers:sorted(markers),states:sorted(states),titles:sorted(data.titles)})
    results.push({...rest,proof,path,controls:normalized,states:states.map(s=>s.slice(0,3)),frame:i,
      example:texts.slice(0,32).map(t=>t.slice(0,70)),textHash:digest(sorted(texts))})
  }
  return {...results[0],frames:results.slice(1),proof:digest(results.map(s=>s.proof)),gaps:results.flatMap(s=>s.gaps)}
}
