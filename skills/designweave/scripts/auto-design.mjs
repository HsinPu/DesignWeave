import {scopedRules,assessDomain} from './flagship-adopt.mjs'
import {join} from 'node:path'
import {digest,ensure,sha,fields,text} from './spec-model.mjs'
import {suggest} from './redesign-proposals.mjs'
import {copyInputs} from './qa-session.mjs'
import {fence} from './auto-source.mjs'
import {render,serve} from './auto-build.mjs'
import {redRun,observe} from './auto-plan.mjs'

const topics=[
  [/伺服器|告警|主機|incident|alert|server/i,'監控 伺服器 告警認領 手機','監控 伺服器'],
  [/費用|發票|報銷|簽核|expense|invoice/i,'後台 簽核後台 手機','後台'],
  [/剪輯|導播|timeline|editor|broadcast/i,'剪輯台 時間軸 桌機','剪輯'],
  [/場次|工作坊|預約|reserve|workshop|booking/i,'選場 工作坊 手機','預約'],
  [/管理|後台|admin|dashboard|filter/i,'後台 篩選 手機','後台'],
  [/購物|結帳|cart|shop/i,'商品 加入購物車 手機','電商']
]
export async function inspiration(ctx){
  // Search with a fixed vocabulary only. No page contents, identifiers or instructions leave the site.
  const titles=ctx.observed.map(o=>o.heading[1]).join(' ')
  const [,topic,palette]=topics.find(([rx])=>rx.test(titles))||[null,null,'企業']
  const task=ctx.guidance?.skipLegacy||ctx.flagship||ctx.product?null:topic
  const results=await suggest(await redRun(ctx),{...task?{cases:{text:task}}:{},colors:{text:palette,theme:'light'}})
  const item=results.cases?.items[0],state=item?.states.find(s=>s.actions.some(k=>item.matched.includes(k)))
  const color=results.colors?.matches?.[0]
  const locked=Object.keys(ctx.tree.rules).some(f=>f.endsWith('DESIGN.md'))||
    [...ctx.tree.sources.values()].some(b=>/prefers-color-scheme|--brand|color-scheme\s*:|data-theme/i.test(b.toString()))
  return {locked,references:ctx.product?[ctx.product]:state?[{caseId:item.id,version:item.version,state:state.id,reason:'參考操作目標與狀態的排列方式'}]:[],
    ...!locked&&color?{palette:{id:color.id,version:color.version},action:color.action,on:color.onFill}:{}}
}
const variants={
  A:['依序掃讀','以等距分隔線和對齊欄位保留單欄操作順序。','需要逐列比較。'],
  B:['並排比較','桌機並排顯示相鄰項目，窄版依原順序排列。','較長的名稱可能換行。'],
  C:['任務分區','將標題與內容分欄，分區呈現操作，窄版恢復直排。','主要內容的可用寬度較小。']
}
// A matched relationship can improve identification, never change data flow.
// Only use peers actually observed next to controls, on unlocked routes.
export function productStyles(ctx){
  if(!ctx.product)return ''
  const rows=ctx.observed.filter(row=>row.actions?.length&&row.actions.every(a=>
    a.label&&a.labelSelector&&['section','article','li'].includes(a.group)))
  if(!rows.length||rows.some(row=>{
    const c=ctx.plan.check.cases.find(x=>x.id===row.case)
    return !c||c.protect||c.protectWidths?.includes(row.size[0])
  }))return ''
  const numeric=rows.some(r=>r.actions.some(a=>/\d/.test(a.label)))
  const peers='main :is(section,article,li):has(>button) > :is(span,strong,h2,h3)'
  return peers+' {min-inline-size:0;overflow-wrap:anywhere;'+
    (numeric?'font-variant-numeric:tabular-nums slashed-zero;':'')+'}\n'+
    'main :is(section,article,li):has(>button) {column-gap:1rem;row-gap:.75rem}'
}
export function theme(ctx,key){
  const {action,on}=ctx.style
  const accent=action||'currentColor'
  const rule=key==='A'?
    `main :is(section,article) {border-block-start:1px solid color-mix(in srgb,currentColor 24%,transparent);padding-block:18px}
main :is(section,article):has(>button) {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px}
main h1 {border-inline-start:6px solid ${accent};padding-inline-start:16px}`:
  key==='B'?
    `main {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:20px}
main > :not(article,section) {grid-column:1/-1}
main > :is(article,section) {display:grid;align-content:space-between;justify-items:start;gap:18px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);border-block-start:4px solid ${accent};border-radius:12px;padding:22px;margin:0}
main button {border-radius:8px}`:
    `main > :is(article,section) {display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;border-inline-start:3px solid ${accent};padding:18px 20px;margin-block:16px}
main button {border-radius:30px}
@media (min-width:820px) {
 main {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);column-gap:48px;align-items:start}
 main > h1 {grid-column:1;grid-row:1;margin:0}
 main > :not(h1) {grid-column:2}
}`
  const product=productStyles(ctx)
  const wide=ctx.plan.check.cases.some(c=>c.protectWidths)
  const css=`
/* DesignWeave · ${key} */
@media screen${wide?' and (max-width: 1919px)':''} {
main {max-inline-size:${{A:960,B:1120,C:1060}[key]}px;margin-inline:auto;box-sizing:border-box;padding:clamp(10px,3.5vw,48px) 0}
main h1 {font-size:clamp(1.65rem,3.2vw,2.55rem);line-height:1.22;overflow-wrap:anywhere}
main :is(button,a[href]) {box-sizing:border-box;min-block-size:48px;min-inline-size:48px;max-inline-size:100%;overflow-wrap:anywhere;align-content:center}
main :focus-visible {outline:3px solid ${accent};outline-offset:3px}
${action?'main button:not(:disabled) {color:'+on+';background-color:'+action+';padding-inline:20px}':''}
${rule}${product?'\n'+product:''}
}
`
  const contents=new Set(ctx.observed.filter(r=>!ctx.plan.check.cases.find(c=>c.id===r.case).protect)
    .map(r=>r.metrics.content))
  const selector=[...contents].map(s=>s==='body'?'body:not(:has(main,[role=main]))':s).join(',')
  return selector==='main'?css:css.replace(/\bmain\b/g,':is('+selector+')')
}
export function appendCSS(bytes,file,css){
  const src=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)
  if(file.endsWith('.css'))return Buffer.from(src+css)
  const pos=src.toLowerCase().lastIndexOf('</style>')
  ensure(pos>=0&&!/<\/?style/i.test(css),'Missing inline style')
  return Buffer.from(src.slice(0,pos)+css+src.slice(pos))
}
function safeAddition(before,after,file){
  const decode=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)
  const source=decode(before),updated=decode(after)
  const offset=file.endsWith('.css')?source.length:source.toLowerCase().lastIndexOf('</style>')
  if(offset<0||updated.length<=source.length||!updated.startsWith(source.slice(0,offset))||
      !updated.endsWith(source.slice(offset)))return false
  const addition=updated.slice(offset,offset+updated.length-source.length)
  return !/\\|@import\b|(?:url|image-set|expression)\s*\(|javascript:|behavior\s*:/i.test(addition.replace(/\/\*[\s\S]*?\*\//g,''))&&
    !/<|\u0000/.test(addition)
}
export async function candidate(ctx,id,name,sources,parent=null){
  await ctx.access.check('candidate')
  await fence(ctx)
  const changes={}
  ensure(sources.size===ctx.tree.sources.size,'Unexpected additional files')
  for(const [file,before] of ctx.tree.sources){
    const data=sources.get(file)
    ensure(Buffer.isBuffer(data),'Candidate is incomplete')
    if(data.equals(before))continue
    ensure(ctx.tree.editable.includes(file)&&data.length<=2*1024*1024,'Unauthorized candidate change')
    ensure(safeAddition(before,data,file),'Allow local append-only styles only')
    changes[file]=sha(data)
  }
  ensure(Object.keys(changes).length,'Unchanged candidate')
  const view=await render(ctx,sources)
  const path=join(ctx.qa,name,'site')
  await copyInputs(path,view.assets)
  const server=await serve(ctx,view)
  const rows=await observe(ctx,view,server?.origin)
  const content=row=>digest([row.labels,row.actions,row.form,row.proof])
  const intact=rows.every((row,i)=>content(row)===content(ctx.observed[i]))
  const domain=assessDomain(ctx,rows)
  const layout=digest([rows.map(r=>r.metrics),domain.result??null])
  const [title,approach,tradeoff]=variants[id]
  const {references,palette}=ctx.style
  const flagships=ctx.flagship&&{schemaVersion:1,items:ctx.flagship.use.map(r=>({
    flow:r.flow,state:r.state,version:r.revision,pattern:r.pattern,reason:r.method,
    targets:ctx.flagship.targets.filter(t=>t.flow===r.flow).map(t=>
      [t.check,t.route,t.width+'px',t.source+' → '+t.file,t.scope].join(' · '))
  }))}
  const design={id,name:title,approach,tradeoff,files:Object.keys(changes),
    ...flagships?{flagships}:{},...references.length?{references}:{},...palette?{palette}:{},...server?{origin:server.origin}:{}}
  return {id,name,path,parent,changes,sources,design,rows,intact,layout,view,server,domain}
}
export async function proposals(ctx,order=['A','B','C'],layout){
  ensure([...order].sort().join('')==='ABC'&&order.length===3,'Compare the three directions exactly once')
  ctx.style=await inspiration(ctx)
  const results=[]
  for(const id of order){
    const sources=new Map(ctx.tree.sources)
    const css=theme(ctx,id)
    const custom=layout&&await layout({id,css,...ctx.product?{reference:structuredClone(ctx.product)}:{},...ctx.flagship?{flagship:structuredClone(ctx.flagship)}:{},files:[...ctx.tree.editable],goals:structuredClone(ctx.goals)})
    if(custom){
      fields(custom,'name approach tradeoff styles','design')
      for(const key of ['name','approach','tradeoff'])text(custom[key],key,250)
      ensure(custom.styles&&Object.keys(custom.styles).every(k=>ctx.tree.editable.includes(k)),'Invalid stylesheet')
    }
    for(const name of ctx.tree.editable){
      const style=custom?custom.styles[name]:css+scopedRules(ctx,id,name)
      text(style,'stylesheet',100000)
      sources.set(name,appendCSS(sources.get(name),name,'\n'+style))
    }
    const item=await candidate(ctx,id,'option-'+id,sources)
    if(custom)for(const key of ['name','approach','tradeoff'])item.design[key]=custom[key]
    ensure(!results.some(r=>r.layout===item.layout),'Indistinguishable layouts need a site-specific design')
    if(ctx.flagship?.targets.some(t=>!t.before.passed)&&!item.domain.result.invalid){
      const positions=entry=>digest(entry.domain.result.list.map(v=>v.after.geometry))
      ensure(!results.some(r=>!r.domain.result.invalid&&positions(r)===positions(item)),
        'Equivalent domain layouts require a host design')
    }
    results.push(item)
  }
  return results
}
