import {join,resolve} from 'node:path'
import {mkdtemp,realpath} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {directory,fresh,readBytes,writeNew,stat} from './spec-io.mjs'
import {digest,ensure,json,sha} from './spec-model.mjs'
import {defaults,driver,separate,starter} from './qa-plan.mjs'
import {withPage} from './qa-browser.mjs'
import {readTree,fence,implementation} from './auto-source.mjs'
import {dispose,render,serve} from './auto-build.mjs'
import {mapSite} from './sr-map.mjs'
import {affected} from './redesign-inventory.mjs'
import {optimizationAccess,routeOptimization} from './op-intent.mjs'
import {interactiveFrame} from './op-states.mjs'

const widths=new Map([[320,800],[390,844],[768,1024],[1024,768],[1440,900]])
export function environments(tree){
  const sizes=new Map(widths),gaps=[]
  const styles=[...tree.sources].filter(([k])=>/\.(?:css|html?)$/.test(k)).map(([,v])=>v.toString()).join('\n')
  for(const [raw,value,unit] of styles.matchAll(/(?:min-|max-)?width\s*:\s*(\d+(?:\.\d+)?)(px|em|rem)\b(?=[^{}]*\)\s*[^{}]*\{)/gi)){
    const n=Math.round(Number(value)*(unit.toLowerCase()==='px'?1:16))
    if(n<250||n>3000)continue
    for(const w of [n-1,n,n+1])if(!sizes.has(w)){
      if(sizes.size<16)sizes.set(w,900)
      else gaps.push('breakpoint-limit:'+raw)
    }
  }
  const adaptive=[...tree.sources].some(([file,bytes])=>/\.(?:css|html?|[cm]?[jt]sx?)$/i.test(file)&&
    /prefers-color-scheme/i.test(bytes.toString()))
  const themes=adaptive?['light','dark']:['light']
  return {sizes:[...sizes].sort(([x],[y])=>x-y),themes,gaps}
}
export function pointFor(c,size,theme){
  const route=c.path+(c.fragment?'#'+c.fragment:'')
  return {id:digest([route,size,theme]).slice(0,20),route,case:c.id,size,theme,input:'pointer',stress:'normal'}
}
export function discoveryPlan(ctx){
  const {tree,original,environment,service}=ctx
  const paths=[...new Set([...tree.scan.routes,...ctx.map.routes].map(r=>r.path))]
  const cases=paths.map((route,i)=>{
    const [path,fragment]=route.split('#')
    return {id:'route'+(i+1),path,...fragment?{fragment}:{},ready:'body',see:['body'],steps:[['visible','body']]}
  })
  const plan=starter({...service?{origin:service.origin}:{files:[...original.assets.keys()]},
    cases,sizes:environment.sizes,timeoutMs:3200},original.build)
  ensure(cases.length*environment.sizes.length*environment.themes.length<=160,'Discovery budget exceeded. Scope a smaller site.')
  plan.themes=environment.themes
  plan.data='synthetic'
  return plan
}
export async function collect(ctx,view=ctx.original,origin=ctx.service?.origin,phase='measure'){
  const tokens=ctx.optimization?.tokens??[...new Set((ctx.rules?.notes||[]).flatMap(n=>n.text.match(/--[A-Za-z][\w-]*/g)||[]))].slice(0,32)
  ctx.tokens=tokens
  const focus=ctx.optimization?.focus??!!ctx.rules?.notes.some(r=>/outline|focus|焦點|外框/i.test(r.text))
  const plan=ctx.discovery,frames=[],browser=await driver(ctx.driverRoot).chromium.launch()
  try{
    for(const c of plan.check.cases)for(const size of plan.check.sizes)for(const theme of plan.themes){
      await ctx.access.check(phase)
      ensure(Date.now()<ctx.deadline,'Observation deadline reached')
      const point=pointFor(c,size,theme)
      const {result,gaps,loaded}=await withPage({plan,point,assets:view.assets,origin,browser},({page})=>interactiveFrame(page,focus,tokens))
      frames.push({...result,point,loaded,gaps:[...result.gaps,...gaps]})
    }
    return frames
  }finally{await browser.close()}
}
export function summarize(ctx,frames){
  const {map,tree}=ctx
  const missing=[...map.unknown.map(f=>[f.file,f.reason].filter(Boolean).join(' · ')),...ctx.environment.gaps]
  const roles=new Set(),controls=[],effects=new Set()
  for(const frame of frames){
    rolesFor(frame,roles)
    missing.push(...frame.gaps.map(g=>frame.point.route+' · '+g))
    for(const item of frame.controls){
      controls.push({point:frame.point.id,route:frame.point.route,...item})
      if(!item.href)continue
      const dest=new URL(item.href)
      const target=decodeURIComponent(dest.pathname.slice(1))+dest.hash
      if(dest.origin!==(ctx.service?.origin||'http://127.0.0.1:12345')||dest.search||!ctx.discovery.routes.includes(target))
        missing.push('unverified-link:'+item.key)
    }
  }
  for(const f of tree.scan.files)for(const kind of f.sources)effects.add(kind)
  if([...effects].some(e=>!['localStorage','sessionStorage'].includes(e)))missing.push('external-data-contract')
  for(const page of ctx.rules.pages)if(!ctx.discovery.routes.includes(page))missing.push('declared-page-required:'+page)
  for(const name of ctx.rules.roles)if(!roles.has(name))missing.push('unverified-role:'+name)
  if(roles.size>1)missing.push('separate-role-replay-required')
  const consumers=tree.editable.map(file=>({file,routes:affected(tree.scan.files,[file]).flatMap(f=>f.routes)}))
  const tests=map.files.filter(f=>/(\.test\.|\.spec\.|(?:^|\/)(tests?|__tests__)\/)/i.test(f.file)).map(f=>f.file)
  const tasks=ctx.rules.tasks
  if((tests.length||tasks.length)&&typeof ctx.checks!=='function')missing.push('project-checks-required')
  return {site:tree.id,map:map.identity,routes:ctx.discovery.routes,consumers,roles:[...roles],effects:[...effects],tests,tasks,
    points:frames.map(f=>f.point),appearance:frames.map(f=>({point:f.point.id,...f.surface})),controls,missing:[...new Set(missing)]}
}
function rolesFor(frame,roles){for(const r of frame.roles)roles.add(r)}
// Treat declared pages and roles as constraints only. Never open a path or run a command from prose.
export function declaredScope(notes){
  const roles=new Set(),pages=new Set()
  for(const {text} of notes)for(const raw of text.split(/\r?\n/)){
    const line=raw.replace(/[\x60*]/g,'').replace(/^\s*(?:#+|[-+])?\s*/,'').trim()
    const matches=line.match(/^(?:required\s+)?(?:roles?|角色|必要角色|需驗證角色)\s*[:：]\s*(.+)$/i)
    if(matches)for(const role of matches[1].split(/[,，、/|]/).map(s=>s.trim()).filter(Boolean))roles.add(role)
    if(!/(?:^|\s)(?:required|must|verify|shared|includes?|consumers?|routes?|pages?)\b|共用|必須|應包含|需驗證|需同時|必要|路由|頁面清單/i.test(line))continue
    if(/(?:https?:\/\/|optional|example|deprecated|excluded|does not|舉例|例如|示例|舊版|非必要|已移除|不包含)/i.test(line))continue
    for(const match of line.matchAll(/(?:^|[\s(（,，、:：])(?:\.?\/)?([a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.html?(?:#[\w-]+)?)(?![\w/-])/ig))
      pages.add(match[1])
  }
  return {roles:[...roles],pages:[...pages]}
}
async function localRules(root,tree){
  const notes=[]
  for(const path of tree.scan.rules){
    const body=await readBytes(join(root,path),2*1024*1024)
    ensure(sha(body)===tree.rules[path],'Project instructions changed')
    notes.push({path,text:body.toString()})
  }
  const {roles,pages}=declaredScope(notes)
  const pkg=join(root,'package.json')
  const scripts=await stat(pkg)&&JSON.parse((await readBytes(pkg)).toString()).scripts
  const tasks=['test','check','typecheck','build'].filter(k=>scripts?.[k])
  return {notes,roles,tasks,pages}
}
// A diagnostic receipt only. It never provides write or restore authority.
function requestRecord(access,options){
  const budget={...defaults,...options.budget}
  const ceilings={seconds:86400,screens:5000,rounds:3,modelCalls:100}
  for(const [key,n] of Object.entries(budget))
    ensure(Object.hasOwn(ceilings,key)&&Number.isSafeInteger(n)&&n>=(key==='modelCalls'?0:1)&&n<=ceilings[key],'Invalid optimization budget')
  const dynamic=options.budget?.screens===undefined
  if(dynamic)budget.screens=ceilings.screens
  return Object.freeze({schemaVersion:1,id:access.id,claim:access.claim,site:digest([access.id,access.root]),
    mode:access.intent.route,relative:access.intent.site||'.',data:options.synthetic===true?'synthetic':'unconfirmed',
    dynamic,limits:Object.freeze(budget)})
}
export async function openOptimization(options){
  const access=await optimizationAccess(options),root=access.root
  const request=requestRecord(access,options)
  const destination=resolve(options.work||tmpdir())
  if(options.work)separate(root,destination)
  else separate(root,join(destination,'designweave-optimization'))
  const work=options.work?await fresh(destination):await mkdtemp(join(destination,'designweave-op-'))
  separate(root,work)
  await writeNew(work,{'request.json':json(request)})
  options.onWorkspace?.(work)
  const started=Date.now()
  return {access,request,root,work,started,servers:[],qa:join(work,'qa'),red:join(work,'redesign'),
    deadline:started+1000*request.limits.seconds,checks:options.checks}
}
export async function discover(ctx,options){
  const {root,work}=ctx
  ctx.map=await mapSite(root,options)
  await writeNew(work,{'map.json':json(ctx.map)})
  const synthetic=ctx.request.data==='synthetic'
  if(!synthetic||!options.driverRoot||!ctx.map.tools)return {routes:ctx.map.routes.map(r=>r.path),controls:[],
    missing:[...ctx.map.unknown.map(u=>u.reason),...(!synthetic?['confirm-synthetic-data']:[]),...(!options.driverRoot?['trusted-driver-required']:[])]}
  ctx.driverRoot=await realpath(await directory(options.driverRoot))
  separate(root,ctx.driverRoot)
  ctx.tree=await readTree(root)
  ctx.rules=await localRules(root,ctx.tree)
  ctx.runtime=await implementation()
  ctx.environment=environments(ctx.tree)
  ctx.toolchain=resolve(options.toolchain||ctx.driverRoot)
  if(ctx.tree.compiled)separate(root,ctx.toolchain)
  ctx.original=await render(ctx,ctx.tree.sources)
  ctx.service=await serve(ctx,ctx.original)
  ctx.discovery=discoveryPlan(ctx)
  ctx.frames=await collect(ctx)
  await fence(ctx)
  const inventory=summarize(ctx,ctx.frames)
  await writeNew(work,{'inventory.json':json(inventory)})
  return inventory
}
export async function inspectSite(options){
  const intent=routeOptimization(options.request,options.source)
  if(!intent.inspect)return {status:'not-started',route:intent.route,files:[]}
  const ctx=await openOptimization(options)
  try{
    const inventory=await discover(ctx,options)
    return {status:'observed',mode:intent.route,work:ctx.work,files:[],...inventory}
  }catch(error){return {status:'unchanged',work:ctx.work,files:[],missing:[error.message]}}
  finally{ctx.access.close();await dispose(ctx)}
}
