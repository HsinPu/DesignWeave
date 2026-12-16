import {createRequire} from 'node:module'
import {join,relative,isAbsolute,resolve} from 'node:path'
import {validate} from './check.mjs'
import {digest,ensure,fields,sha,text} from './spec-model.mjs'
import {directory,readBytes,readJSON} from './spec-io.mjs'
import {one,many,words,source,fold,identity,local} from './redesign-core.mjs'
import {inventory,affected} from './redesign-inventory.mjs'
import {policy,profiles,rules,rulesVersion} from './qa-rules.mjs'

const list=(v,name,max=60)=>many(v,name,{key:e=>e.id,max})
const numeric=(n,min,max,key)=>ensure(Number.isFinite(n)&&n>=min&&n<=max,'Invalid '+key)
const integer=(n,min,max,key)=>{numeric(n,min,max,key);ensure(Number.isInteger(n),'Expected integer '+key)}
const optional=(array,label,allowed)=>many(array,label).forEach(v=>one(v,allowed,label))
const array=(a,name,max=100)=>many(a,name,{min:0,max,key:fold})
const selectors=(a,label)=>words(a,label,{max:80})
const states=['normal','zoom','spacing']
const route=c=>c.path+(c.fragment?'#'+c.fragment:'')
export const defaults={rounds:3,seconds:1800,screens:240,modelCalls:12}
export function separate(project,out){
  for(const [a,b] of [[project,out],[out,project]]){
    const r=relative(resolve(a),resolve(b))
    ensure(isAbsolute(r)||/^\.\.(?:[/\\]|$)/.test(r),'Use a separate evidence directory outside the site')
  }
}
export function starter(check,build){
  validate(check)
  return {schemaVersion:1,rulesVersion,mode:'audit',profiles:['general'],roles:['visitor'],
    routes:[...new Set(check.cases.map(route))],data:'confirm',check,...(build?{build}:{}),
    tasks:check.cases.map(c=>({id:c.id,role:'visitor',seed:'fixture',goal:c.id}))}
}
function design(d){
  fields(d,'gap lineHeight fonts components graphics locked exceptions sampleBackground','design')
  if(d.sampleBackground!==undefined)ensure(typeof d.sampleBackground==='boolean','Invalid background sampling flag')
  if(d.gap!==undefined)numeric(d.gap,0,128,'gap')
  if(d.lineHeight!==undefined)numeric(d.lineHeight,1,4,'lineHeight')
  if(d.fonts!==undefined)selectors(d.fonts,'fonts')
  if(d.locked!==undefined)selectors(d.locked,'locked selectors')
  if(d.graphics!==undefined)for(const g of list(d.graphics,'graphics')){
    fields(g,'id selector property','graphic')
    identity(g.id);text(g.selector,'graphic selector')
    one(g.property,['backgroundColor','borderTopColor','color','fill','stroke'],'graphic property')
  }
  if(d.components!==undefined)for(const g of list(d.components,'components')){
    fields(g,'id selector properties','component')
    identity(g.id);text(g.selector,'component selector')
    optional(g.properties,'properties',['borderRadius','borderTopWidth','borderTopStyle','boxShadow','fontSize','fontWeight',
      'lineHeight','color','backgroundColor','height','width','padding','gap','order','textAlign','fontVariantNumeric'])
  }
  if(d.exceptions!==undefined)for(const x of list(d.exceptions,'exceptions')){
    fields(x,'id rule selector reason reference','exception')
    identity(x.id);one(x.rule,['TAP-01','COL-01','COM-01','A11Y-01','TYP-01','LAY-01'],'exception rule')
    for(const k of ['selector','reason','reference'])text(x[k],k,300)
  }
}
function task(t,c,plan){
  fields(t,'id role as goal seed stages target feedback review spec source omit','task')
  one(t.role,plan.roles,'task role')
  text(t.goal,'task goal',300);text(t.seed,'data seed',100)
  if(t.as!==undefined)text(t.as,'role indicator',300)
  if(t.spec!==undefined)for(const k of words(t.spec,'spec links'))ensure(/^(FLOW|UI|FR|AC)-[A-Za-z0-9_-]{1,70}$/.test(k),'Invalid SP-07 id')
  if(t.source!==undefined){
    fields(t.source,'file line','location');source(t.source.file)
    integer(t.source.line,1,10000000,'line')
  }
  const n=c.steps.length
  if(t.stages!==undefined)for(const s of list(t.stages,'stages',10)){
    fields(s,'id after ready','stage');identity(s.id)
    ensure(!['before','after'].includes(s.id),'Reserved stage')
    integer(s.after,0,n,'stage index');text(s.ready,'stage readiness')
  }
  if(t.target!==undefined){
    const a=t.target
    fields(a,'group label name role at keys','target')
    for(const k of ['group','label','name'])text(a[k],k,300)
    one(a.role,['button','link','checkbox','radio','tab','menuitem','switch','option'],'target role')
    integer(a.at,1,n,'target step')
    ensure(c.steps[a.at-1][0]==='click','Replace a click step')
    if(a.keys!==undefined)one(a.keys,['Enter','Space'],'activation key')
    ensure(c.steps.slice(a.at).some(([op])=>['value','attribute','checked','text'].includes(op))||
      Object.keys(c.events||{}).length,'Assert the actual result of the selected action')
  }
  if(t.feedback!==undefined){
    fields(t.feedback,'selector text','feedback');text(t.feedback.selector,'feedback selector');text(t.feedback.text,'feedback text')
  }
  if(t.review!==undefined){
    fields(t.review,'question selector expected guidance','review')
    if(t.review.guidance!==undefined)text(t.review.guidance,'guidance',500)
    for(const k of ['question','selector','expected'])text(t.review[k],k,400)
  }
  if(t.omit!==undefined)for(const x of many(t.omit,'omissions',{key:x=>x.rule})){
    fields(x,'rule reason reference','omission')
    one(x.rule,['LAY-01','TYP-01','COL-01','TAP-01','A11Y-01','RWD-01'],'omission')
    text(x.reason,'omission reason');text(x.reference,'approval reference')
  }
}
export function validatePlan(p){
  fields(p,'schemaVersion rulesVersion mode roles profiles routes exclusions data check tasks writable design themes inputs stress locale pixelRatio time minimum budget build masks','QA plan')
  ensure(p.schemaVersion===1&&p.rulesVersion===rulesVersion,'Unsupported QA schema or rules version')
  const auth=policy(p.mode)
  ensure(auth.inspect,'No site QA for this mode')
  optional(p.profiles,'profiles',['general',...Object.keys(profiles)])
  words(p.roles,'roles',{max:30});words(p.routes,'routes')
  for(const route of p.routes){
    const [path,fragment,...extra]=route.split('#')
    if(path!=='/')local(path)
    ensure(!extra.length&&(fragment===undefined||fragment.trim().length),'Invalid route fragment')
  }
  one(p.data,['confirm','synthetic','masked'],'data')
  if(p.masks!==undefined)selectors(p.masks,'masks')
  ensure((p.data==='masked')===!!p.masks,'Provide masks only for masked data')
  if(p.writable!==undefined){
    array(p.writable,'writable').forEach(source)
    ensure(auth.write||!p.writable.length,'Read-only mode cannot list writable sources')
  }
  if(p.design!==undefined)design(p.design)
  if(p.themes!==undefined)optional(p.themes,'themes',['light','dark'])
  if(p.inputs!==undefined)optional(p.inputs,'inputs',['pointer','touch'])
  if(p.stress!==undefined){optional(p.stress,'stress',states);ensure(p.stress.includes('normal'),'Include normal rendering')}
  if(p.locale!==undefined)ensure(typeof p.locale==='string'&&Intl.getCanonicalLocales(p.locale).length===1,'Invalid locale')
  if(p.pixelRatio!==undefined)numeric(p.pixelRatio,1,3,'pixelRatio')
  if(p.time!==undefined)ensure(typeof p.time==='string'&&new Date(p.time).toISOString()===p.time,'Use an ISO instant')
  if(p.minimum!==undefined)numeric(p.minimum,0,100,'minimum')
  if(p.budget!==undefined){
    fields(p.budget,Object.keys(defaults).join(' '),'budget')
    for(const [k,n] of Object.entries(p.budget))integer(n,k==='modelCalls'?0:1,{rounds:3,seconds:86400,screens:5000,modelCalls:100}[k],k)
  }
  const check=p.check
  validate(check)
  many(check.sizes,'sizes',{key:String,max:16})
  if(check.files){
    many(check.files,'assets',{key:fold,max:500})
    ensure(p.build===undefined,'Static files do not need build mapping')
  }else{
    ensure(p.build&&Object.getPrototypeOf(p.build)===Object.prototype,'Map compiled URLs to local build files')
    for(const key of many(Object.keys(p.build),'build paths',{max:500})){
      ensure(key.startsWith('/'),'Use a local URL path')
      if(key!=='/')local(key.slice(1))
      local(p.build[key])
    }
  }
  if(p.exclusions!==undefined)for(const e of many(p.exclusions,'excluded routes',{key:e=>e.path})){
    fields(e,'path reason reference','route exclusion')
    text(e.path,'excluded route');text(e.reason,'reason');text(e.reference,'reference')
    ensure(!p.routes.includes(e.path),'Cannot exclude an in-scope route')
  }
  list(p.tasks,'tasks',100)
  ensure(p.tasks.length===check.cases.length,'Assign every case once')
  for(const c of check.cases){
    if(c.path!=='/')local(c.path)
    if(check.origin)ensure(Object.hasOwn(p.build,c.path==='/'?'/':'/'+c.path),'Missing build entry')
    ensure(p.routes.includes(route(c)),'Undeclared route')
    ensure(c.steps.length<=100&&c.see.length<=80,'Too many steps or selectors')
    if(c.protectWidths)many(c.protectWidths,'protected widths')
    const t=p.tasks.find(t=>t.id===c.id)
    ensure(t,'Missing task '+c.id)
    task(t,c,p)
  }
  return p
}
export const readPlan=async file=>validatePlan(await readJSON(file))
export function matrix(plan){
  validatePlan(plan)
  const points=[]
  for(const c of plan.check.cases){
    const t=plan.tasks.find(t=>t.id===c.id)
    const phases=[{id:'before',after:0},...t.stages||[],{id:'after',after:c.steps.length}]
    for(const size of plan.check.sizes)for(const theme of plan.themes||['light'])
      for(const input of plan.inputs||['pointer'])for(const stress of plan.stress||['normal']){
        const key=c.id+'-'+size.join('x')
        const row={case:c.id,route:route(c),query:c.query||{},role:t.role,seed:t.seed,size,theme,input,stress}
        const session=digest(row).slice(0,24)
        for(const stage of phases){
          const id=digest({...row,stage}).slice(0,24)
          const checks=['COL-01','LAY-01','TAP-01','TYP-01','RWD-01','A11Y-01']
          if(plan.design?.gap!==undefined)checks.push('GAP-01')
          if(plan.design?.graphics)checks.push('COL-02')
          if(plan.design?.components)checks.push('COM-01')
          if(stage.id==='before'){
            if(t.review!==undefined)checks.push('VIS-01')
            if(t.target)checks.push('TXT-01')
          }
          if(stage.id==='after'){
            checks.push('REG-01')
            if(c.protect||c.protectWidths?.includes(size[0]))checks.push('REG-02')
            if(t.feedback||t.target)checks.push('INT-01')
          }
          points.push({...row,id,key,session,stage,checks})
          ensure(points.length<=2000,'QA matrix is too large')
        }
      }
  }
  ensure(new Set(points.map(p=>p.id)).size===points.length,'Duplicate test point')
  const priority=[...new Set(plan.profiles.flatMap(p=>profiles[p]?.split(' ')||[]))]
  return {id:digest(plan),priority,points,cells:points.reduce((n,p)=>n+p.checks.length,0)}
}
export function gaps(plan,scan){
  const cases=plan.check.cases,tasks=plan.tasks
  const missing=[]
  for(const r of plan.routes)if(!cases.some(c=>route(c)===r))missing.push({kind:'route',value:r})
  for(const r of plan.roles)if(!tasks.some(t=>t.role===r))missing.push({kind:'role',value:r})
  if(plan.roles.length>1)for(const t of tasks)if(!t.as)missing.push({kind:'role-proof',value:t.id})
  if(plan.data==='confirm')missing.push({kind:'data',value:'Confirm isolated synthetic fixtures or specify masks'})
  const extra=scan.routes.filter(r=>!plan.routes.includes(r.path)&&!plan.exclusions?.some(e=>e.path===r.path))
  const consumers=affected(scan.files,plan.writable||[]).map(f=>f.file)
  return {missing,unassigned:extra,unknown:scan.unknown,consumers}
}
export async function snapshot(plan,root){
  const assets=new Map(),hashes={}
  let size=0
  await directory(root)
  for(const f of new Set([...(plan.check.files||Object.values(plan.build)),...plan.writable||[]])){
    const bytes=await readBytes(join(root,local(f)),24*1024*1024)
    size+=bytes.length
    ensure(size<=128*1024*1024,'QA fixture exceeds 128 MiB')
    hashes[f]=sha(bytes)
    assets.set(f,bytes)
  }
  return {hashes,id:digest(hashes),assets}
}
export const driver=root=>createRequire(resolve(root,'package.json'))('playwright')
export async function capabilities(plan,root,driverRoot=root){
  const m=matrix(plan),scan=await inventory(root),coverage=gaps(plan,scan)
  const result={schemaVersion:1,scope:policy(plan.mode),plan:m.id,priority:m.priority,coverage,
    cells:m.cells,points:m.points,limits:{...defaults,...plan.budget},platform:process.platform,node:process.version,
    browser:null,source:null}
  try{result.source=(await snapshot(plan,root)).id}catch{coverage.missing.push({kind:'source',value:'Unavailable, oversized or linked file'})}
  let browser
  try{
    browser=await driver(driverRoot).chromium.launch()
    result.browser=browser.version()
  }catch{coverage.missing.push({kind:'browser',value:'Playwright / Chromium unavailable'})}
  finally{await browser?.close()}
  result.status=coverage.missing.length?'unverified':'ready'
  return result
}

// Draft only. Do not launch pages or infer transactions from application code.
export async function draft(entry,root){
  ensure(/\.html?$/i.test(local(entry)),'Choose a static HTML entry')
  const scan=await inventory(root)
  const files=new Set(),queue=[entry]
  const {posix}=await import('node:path')
  while(queue.length){
    const name=queue.shift()
    if(files.has(name))continue
    const bytes=await readBytes(join(root,local(name)),24*1024*1024)
    files.add(name)
    ensure(files.size<=500,'Limit the fixture file list')
    if(!/\.(html?|css|[cm]?js)$/i.test(name))continue
    const source=bytes.toString('utf8')
    for(const path of scan.files.find(f=>f.file===name)?.dependencies||[])if(!/\.html?$/i.test(path))queue.push(path)
    for(const [,ref] of source.matchAll(/(?:\b(?:src|href)\s*=\s*["']|url\(\s*["']?)([^"'()\s?#]+)/ig)){
      if(!/\.(?:[cm]?js|css|svg|png|jpe?g|woff2?|avif|webp)$/i.test(ref)||/^(?:[a-z]+:|\/\/)/i.test(ref))continue
      const asset=ref.startsWith('/')?ref.slice(1):posix.join(posix.dirname(name),ref)
      local(asset)
      queue.push(asset)
    }
  }
  const html=(await readBytes(join(root,entry),24*1024*1024)).toString('utf8')
  const selector=(html.match(/<h1\b/gi)||[]).length===1?'h1':'body > :visible >> nth=0'
  const p=starter({files:[...files],sizes:[[390,844],[768,1024],[1440,900]],
    cases:[{id:'initial',path:entry,see:[selector],steps:[['visible',selector]]}]})
  p.tasks[0].goal='核對初始畫面。需另加操作及結果斷言。'
  return validatePlan(p)
}
