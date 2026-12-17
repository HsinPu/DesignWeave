// Runs in a fresh, isolated browser page. No CSS or text from the site is interpreted as a command.
export function measureGroups(mapping=[]){
  const visible=e=>e instanceof HTMLElement&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible'
  const name=e=>(e.innerText||'').trim()
  const address=e=>{
    if(/^[a-zA-Z][a-zA-Z0-9_-]{0,62}$/.test(e.id)&&document.querySelectorAll('#'+e.id).length===1)return '#'+e.id
    if(!e.parentElement)return 'html'
    if(!/^[a-z][a-z0-9-]*$/.test(e.localName))return ''
    return address(e.parentElement)+' > '+e.localName+':nth-child('+([...e.parentElement.children].indexOf(e)+1)+')'
  }
  const groups=[],issues=[]
  const original=[scrollX,scrollY]
  const capture=(flow,parent,slots,manual=false)=>{
    const nodes=Object.values(slots)
    if(new Set(nodes).size!==nodes.length||nodes.some(e=>!e||!visible(e)||e.parentElement!==parent||!name(e)||name(e).length>180)){
      issues.push(flow)
      return
    }
    if([parent,...nodes].some(el=>el.id&&document.querySelectorAll('#'+CSS.escape(el.id)).length!==1)){
      issues.push(flow);return
    }
    const scope=address(parent)
    if(!scope||scope.length>250||document.querySelectorAll(scope).length!==1){issues.push(flow);return}
    parent.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'})
    const metric=e=>{
      const b=e.getBoundingClientRect(),css=getComputedStyle(e)
      const rect=[b.x,b.y,b.width,b.height].map(n=>Math.round(n))
      const points=[[.5,.5],[.08,.22],[.92,.78]]
      const clear=points.every(([x,y])=>e.contains(document.elementFromPoint(b.x+x*b.width,b.y+y*b.height)))
      let opaque=true
      for(let n=e;n;n=n.parentElement)if(Number(getComputedStyle(n).opacity)<.95)opaque=false
      const readable=opaque&&parseFloat(css.fontSize)>=14&&b.width>0&&b.height>0&&b.top>=-.5&&b.bottom<=innerHeight+.5&&
        b.left>=-.5&&b.right<=innerWidth+.5&&e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1&&clear
      return {selector:address(e),name:name(e),rect,readable,
        style:[css.display,css.fontSize,css.lineHeight,css.fontWeight,css.textAlign]}
    }
    const s=getComputedStyle(parent)
    const keys=[parent,...nodes].map(el=>[...el.attributes]
      .filter(a=>/^data-(id|key|owner|record|unit|device|asset|branch|job|thread|event|model|invoice)$/.test(a.name))
      .map(a=>[a.name,a.value]).sort())
    groups.push({flow,scope,keys,manual,table:parent.localName==='tr',items:Object.fromEntries(
      Object.entries(slots).map(([k,v])=>[k,metric(v)])),layout:[s.display,s.columnGap,s.rowGap,s.alignItems,s.paddingBlock]})
  }
  for(const {flow,scope,bind} of mapping){
    const entries=document.querySelectorAll(scope)
    const get=s=>document.querySelectorAll(s).length===1?document.querySelector(s):null
    if(entries.length!==1){issues.push(flow);continue}
    capture(flow,entries[0],Object.fromEntries(Object.entries(bind).map(([k,s])=>[k,get(s)])),true)
  }
  const rows=[...document.querySelectorAll('main :is(section,article,li,tr,div),[role=main] :is(section,article,li,tr,div)')].slice(0,240)
  for(const row of rows){
    if(!visible(row)||row.children.length<3||row.children.length>12||groups.some(g=>g.scope===address(row)))continue
    const fields=[...row.children].filter(e=>visible(e)&&name(e)&&
      (!e.children.length||e.matches('button,td,th,time')||!e.querySelector('button,section,article,div,p,li')))
    const one=(re,list=fields)=>{
      const found=list.filter(e=>re.test(name(e)))
      return found.length===1?found[0]:null
    }
    const recordKey=one(/^(?:[a-z]{1,9}[-#]\d+|(?:單號|單據|invoice|claim)\s*[#-]?\d+)$/i)
    const amount=one(/^(?:nt\$|twd|usd|\$|¥|€)\s*[\d,]+(?:\.\d\d)?$|^[\d,]+\s*元$/i)
    const status=one(/^(待審(?:核)?|待複核|已退回|已核准|待付款|pending|approved|returned|in review)$/i)
    if(recordKey&&amount&&status)capture('admin-01',row,{recordKey,amount,status})
    const lane=one(/^(待處理|待辦|開發中|進行中|待驗收|已完成|封存|backlog|in progress|to do|review|done|archived)$/i)
    const rank=one(/^(?:第\s*\d+\s*(?:項|位)|(?:順序|位置|rank|position)\s*[:#]?\s*\d+)$/i)
    if(recordKey&&lane&&rank)capture('work-02',row,{workKey:recordKey,lane,rank})
    const mediaKey=one(/^(?:M|媒體|素材|media|source)\s*[-#]\s*\d+$/i)
    const sourceFrame=one(/^(?:來源|source)(?:幀| frame)?\s*[:：]?\s*\d+\s*(?:幀|f)?$/i)
    const timelineFrame=one(/^(?:成片|timeline|program)(?:幀| frame)?\s*[:：]?\s*\d+\s*(?:幀|f)?$/i)
    if(mediaKey&&sourceFrame&&timelineFrame)capture('cut-01',row,{mediaKey,sourceFrame,timelineFrame})
    const button=fields.filter(e=>e.matches('button:not(:disabled)'))
    const device=one(/^(?:(?:顯示卡|裝置|卡號|device|gpu|cuda)\s*[-#:]?\s*[a-z0-9-]+|g\d+)$/i)
    const sample=one(/\d(?:\.\d+)?\s*(?:gib|mib|gb|mb)\b/i)
    const time=one(/\b\d\d?:\d\d(?:\b|:)/)
    if(device&&sample&&time)capture('ops-02',row,{device,sample,time})
    const activeModel=one(/^(?:服務中|運行中|實際模型|active model|serving)\s*[:：]?\s*[\w.-]+$/i)
    const requestedModel=one(/^(?:候選(?:模型)?|選取模型|requested|selected model)\s*[:：]?\s*[\w.-]+$/i)
    const loadError=one(/(?:載入失敗|顯存不足|failed to load|load failed|out of memory)/i)
    const sendTarget=one(/^(?:送出|發送|send)(?:訊息| message)?$/i,button)
    if(activeModel&&requestedModel&&loadError&&sendTarget)capture('ai-02',row,{activeModel,sendTarget,requestedModel,loadError})
    const action=one(/^(?:確認(?:告警|事件)?|接手|認領|acknowledge|ack)$/i,button)
    const health=one(/\d\s*°[CF]|過熱|嚴重|異常|critical|warning/i)
    const eventKey=one(/^(?:(?:事件|告警|INC|EVT|警報)\s*[-#:]?\s*\d+|[a-z]{1,8}[-#]\d+)$/i,fields.filter(e=>e!==device))
    if(eventKey&&action&&health)capture('ops-03',row,{eventKey,action,health})
  }
  window.scrollTo({left:original[0],top:original[1],behavior:'instant'})
  return {groups,issues}
}

import {fields,requireValue,words,sha} from './flagship-data.mjs'
import {ensure,digest} from './spec-model.mjs'
import {recommend,directory} from './flagships.mjs'

export function settings(options,routes){
  const f=options.flagships??{}
  fields(f,'','skip disabled projectRule targets')
  for(const k of ['skip','disabled','projectRule'])if(k in f)ensure(typeof f[k]==='boolean','Invalid reference preference')
  const mapping=structuredClone(f.targets??[])
  ensure(Array.isArray(mapping)&&mapping.length<=24,'Too many reference targets')
  const selected=new Set()
  for(const t of mapping){
    fields(t,'flow route scope bind')
    ensure(routes.includes(t.route)&&/^(ops|work|admin|cut|ai)-0[1-5]$/.test(t.flow),'Unknown target')
    ensure(!selected.has(t.route+' '+t.scope),'Duplicate reference target')
    selected.add(t.route+' '+t.scope)
    ensure(t.bind&&Object.getPrototypeOf(t.bind)===Object.prototype,'Invalid role map')
    words(Object.keys(t.bind),12,/^[a-z][a-zA-Z0-9]{0,38}$/)
    words([t.scope,...Object.values(t.bind)],13,/^#[a-zA-Z][\w-]{0,62}$/)
  }
  ensure(!(mapping.length&&(f.skip||f.disabled||f.projectRule)),'Conflicting reference preferences')
  return {skip:!!(f.skip||f.disabled||f.projectRule),skipLegacy:!!(f.skip||f.projectRule),mapping}
}
export const routeOf=c=>c.path+(c.fragment?'#'+c.fragment:'')
const usable=(ctx,r)=>{
  const c=ctx.plan.check.cases.find(x=>x.id===r.case)
  return !(c.protect||c.protectWidths?.includes(r.size[0]))
}
const keys=g=>({...Object.fromEntries(Object.entries(g.items).map(([k,x])=>[k,[x.selector,sha(x.name)]])),
  ...g.keys?.some(row=>row.length)?{_identity:digest(g.keys)}:{}})
const box=g=>Object.values(g.items).map(x=>x.rect)
function record(g){
  const rects=box(g)
  const height=Math.max(...rects.map(r=>r[1]+r[3]))-Math.min(...rects.map(r=>r[1]))
  // The order of role keys is independent of visual row order. Measure whitespace between occupied bands.
  const ordered=[...rects].sort((a,b)=>a[1]-b[1])
  let edge=ordered[0][1],gap=0
  for(const [,y,,h] of ordered){
    gap=Math.max(gap,y-edge)
    edge=Math.max(edge,y+h)
  }
  const clear=Object.values(g.items).every(i=>i.readable)
  const overlap=rects.some(([x,y,w,h],i)=>rects.slice(i+1).some(([l,t,a,b])=>
    Math.min(x+w,l+a)-Math.max(x,l)>2&&Math.min(y+h,t+b)-Math.max(y,t)>2))
  const aligned=g.flow!=='admin-01'||['right','end'].includes(g.items.amount?.style[4])
  return {height,gap,clear,overlap,aligned,passed:aligned&&clear&&!overlap&&height<=168&&gap<=32,
    compact:height<=104,geometry:rects,style:digest([g.layout,Object.values(g.items).map(x=>x.style)])}
}
const locate=(row,target)=>row.probes.groups.filter(g=>g.scope===target.scope&&g.flow===target.flow)
export function evidence(plan,rows){
  if(!plan)return null
  const list=[]
  for(const t of plan.targets){
    const row=rows[t.i],hits=locate(row,t)
    if(hits.length!==1||digest(keys(hits[0]))!==t.identity||row.case!==t.case||
        row.size[0]!==t.width||row.probes.issues.includes(t.flow))return {invalid:true}
    const after=record(hits[0])
    const changed=digest(after.geometry)!==digest(t.before.geometry)&&after.style!==t.before.style
    const improved=!t.before.passed&&after.passed&&changed
    list.push({check:t.check,after,improved,extra:improved&&after.compact})
  }
  return {list,invalid:false}
}
export function assessDomain(ctx,rows){
  const result=evidence(ctx.flagship,rows)
  if(!result)return {extra:0,gaps:[]}
  const gaps=[]
  if(!result.invalid)for(const [i,r] of result.list.entries()){
    const t=ctx.flagship.targets[i]
    if(!r.after.passed||!t.before.passed&&!r.improved)gaps.push({i:t.i,key:t.check})
  }
  return {result,gaps,extra:result.list?.filter(x=>x.extra).length||0}
}
export async function currentCatalog(plan){
  if(!plan)return
  const db=await directory()
  ensure(db.index.version===plan.catalog,'Reference version changed')
  for(const use of plan.use){
    const site=await db.product(use.site)
    ensure(site.version===use.revision&&site.patterns.some(p=>p.flow===use.flow&&p.id===use.id),'Reference withdrawn')
  }
}
export async function adoption(ctx,options,repeat){
  const {mapping,skip}=ctx.guidance
  if(skip)return null
  const targets=[]
  const available=new Map()
  for(const [i,r] of ctx.observed.entries()){
    if(!usable(ctx,r))continue
    const c=ctx.plan.check.cases.find(x=>x.id===r.case)
    const route=routeOf(c)
    const requested=mapping.filter(t=>t.route===route)
    const list=r.probes.groups
    for(const t of requested)ensure(list.some(g=>g.manual&&g.flow===t.flow&&g.scope===t.scope),
      'Missing or ambiguous project binding')
    if(list.length)ensure(!r.probes.issues.length&&list.length<=24,'Ambiguous domain values')
    for(const g of list){
      const bindings=Object.keys(g.items)
      ensure(list.filter(o=>o.scope===g.scope).length===1,'Overlapping domain groups require a host decision')
      const source=ctx.tree.pages.find(p=>p.file===c.path)
      const files=ctx.tree.editable.filter(f=>source.file===f||source.dependencies.includes(f))
      const modules=[source.file,...source.dependencies].filter(f=>/\.(?:html?|[jt]sx?)$/.test(f))
      const proof=modules.find(f=>{
        const src=ctx.tree.sources.get(f)?.toString()||''
        return Object.values(g.items).every(x=>src.includes(x.name)||x.selector.startsWith('#')&&
          /^[#][\w-]+$/.test(x.selector)&&src.includes(x.selector.slice(1)))
      })
      if(!proof||files.length!==1){
        ensure(!g.manual,'Unverified reference source')
        continue
      }
      const target={i,route,case:r.case,width:r.size[0],scope:g.scope,flow:g.flow,bind:bindings,
        identity:digest(keys(g)),table:g.table,source:proof,file:files[0],manual:g.manual,
        slots:Object.fromEntries(bindings.map(k=>[k,g.items[k].selector])),before:record(g)}
      targets.push(target)
      available.set(g.flow,(available.get(g.flow)||false)||g.manual)
    }
  }
  if(!targets.length){ensure(!mapping.length,'No usable target');return null}
  const flows=Array.from(available.keys()).sort((a,b)=>Number(available.get(b))-Number(available.get(a)))
  const selection=await recommend({mode:'auto',request:options.request,source:options.source,devices:['mobile','desktop'],
    needs:flows.map((flow,i)=>({id:'N'+(i+1),text:flow,flow,origin:available.get(flow)?'user':'inventory',optional:!available.get(flow)}))})
  ensure(!selection.blocked,'Required reference is unavailable')
  const kept=[]
  for(const t of targets){
    const r=selection.use.find(p=>p.flow===t.flow)
    if(!r){ensure(!t.manual,'Required design not selected');continue}
    requireValue(r.requires.length===t.bind.length&&r.requires.every(k=>t.bind.includes(k)),'role mapping')
    kept.push({...t,need:r.needs[0],pattern:r.pattern,check:'AC-'+(kept.length+1)})
  }
  if(!kept.length)return null
  const confirmation=await repeat()
  for(const t of kept){
    const hits=locate(confirmation[t.i],t)
    ensure(hits.length===1&&digest(keys(hits[0]))===t.identity&&digest(record(hits[0]))===digest(t.before),
      'Domain readings are unstable')
  }
  const plan={...selection,targets:kept}
  plan.initial=evidence(plan,ctx.observed)
  ensure(!plan.initial.invalid,'Missing domain measurement')
  return plan
}

export function scopedRules(ctx,id,file){
  if(!ctx.flagship)return ''
  const groups=ctx.flagship.targets.filter(t=>t.file===file)
  const wide=ctx.plan.check.cases.some(c=>c.protectWidths)
  const rules=new Set()
  for(const t of groups){
    const {scope,slots,flow}=t
    const rule=ctx.flagship.use?.find(r=>r.flow===flow)
    const label=slots[rule?.relation.from]||Object.values(slots)[0]
    const reading=slots.sample||slots.health||slots.amount||slots[rule?.relation.to]||Object.values(slots)[1]
    const layout=id==='A'?'flex;flex-wrap:wrap;align-items:center;justify-content:flex-start;gap:8px 16px':
      id==='B'?'grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,118px),1fr));align-items:center;gap:12px 16px':
        'flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:8px'
    const items=Object.values(slots).join(', ')
    const content=t.table?`${scope} > :is(td,th) {padding:${{A:'10px 8px',B:'16px 12px',C:'12px 6px'}[id]};vertical-align:middle}`:
      `${scope} {display:${layout};align-content:start;align-self:start;padding-block:${{A:12,B:16,C:18}[id]}px;min-block-size:0;height:auto}
${items} {margin-block:0;max-inline-size:100%;overflow-wrap:anywhere}
${scope} > button {min-block-size:48px;min-inline-size:48px}`
    rules.add(`/* DesignWeave ${flow} */
${content}
${label} {font-weight:700;line-height:1.45}
${reading} {font-variant-numeric:tabular-nums;font-weight:600;line-height:1.5;${flow==='admin-01'?'text-align:end':''}}
/* End DesignWeave ${flow} */`)
  }
  return rules.size?'\n@media screen'+(wide?' and (max-width: 1919px)':'')+' {\n'+[...rules].join('\n')+'\n}\n':''
}
