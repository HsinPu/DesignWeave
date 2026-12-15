import {digest,ensure,fields,text} from './spec-model.mjs'
import {identity,many,one} from './redesign-core.mjs'
import {keyFor} from './redesign-contract.mjs'
import {affected} from './redesign-inventory.mjs'

export function scheduleFor(ctx,d){
  const pending=new Set(ctx.option.design.files)
  const jobs=new Set(ctx.flows.map(f=>f.id))
  const batches=d.batches??[{id:'pilot',title:'試點改版',files:[...pending],flows:[...jobs],depends:[]}]
  const keys=new Set()
  for(const b of many(batches,'batches',{max:60,key:b=>identity(b.id).toLowerCase()})){
    fields(b,'id title files flows depends','batch')
    text(b.title,'batch title',140)
    ensure(b.id.length<=36,'Batch ID too long')
    for(const file of many(b.files,'batch files'))ensure(pending.delete(file),'Unselected or repeated file '+file)
    for(const job of many(b.flows,'batch flows'))ensure(jobs.delete(job),'Unknown or repeated flow '+job)
    ensure(b.flows.some(id=>!ctx.flows.find(f=>f.id===id).exclude),'Batch needs an applicable outcome')
    for(const id of many(b.depends,'dependencies',{min:0}))ensure(keys.has(id),'Unknown, circular or later dependency '+id)
    keys.add(b.id)
  }
  ensure(!pending.size&&!jobs.size,'Assign all changes and flows exactly once')
  const skipped=many(d.exceptions??[],'route exceptions',{min:0,max:200,key:r=>r.route})
  for(const r of skipped){
    fields(r,'route reason','exception')
    text(r.reason,'reason',400)
    ensure(ctx.inventory.routes.some(v=>v.path===r.route)&&!ctx.flows.some(f=>f.route===r.route),'Unknown or covered route')
  }
  const scope=one(d.scope??'partial',['partial','site'],'coverage')
  const routes=ctx.inventory.routes.map(r=>{
    const ids=ctx.flows.filter(f=>f.route===r.path).map(f=>f.id)
    const assigned=batches.filter(b=>b.flows.some(f=>ids.includes(f))).map(b=>b.id)
    const reason=skipped.find(x=>x.route===r.path)?.reason
    ensure(scope!=='site'||assigned.length||reason,'Route needs a batch or documented exception: '+r.path)
    return {route:r.path,kind:r.kind,batches:assigned,reason:reason??null}
  })
  const impact=batches.map(b=>({id:b.id,callers:affected(ctx.inventory.files,b.files).map(f=>f.file)}))
  return {batches,coverage:{scope,routes,impact,unknown:ctx.inventory.unknown.length}}
}
export function nextBlock(ctx,state,batch,op){
  if(op==='undo'){
    const dependent=ctx.batches.find(b=>state.active.has(b.id)&&b.depends.includes(batch.id))
    return dependent?'Undo dependent batch '+dependent.id+' first':null
  }
  const missing=batch.depends.find(id=>!state.active.has(id))
  if(missing)return 'Apply dependency '+missing+' first'
  if(!state.active.size)return null
  if(!state.validation||state.validation.status!=='passed')return 'Verify the current changes before expanding'
  const pending=manualKeys(ctx,state).filter(k=>state.reviews.get(k)?.status!=='passed')
  return pending.length?'Review current outcomes before expanding: '+pending.join(', '):null
}
export function manualKeys(ctx,state){
  const active=ctx.batches.filter(b=>state.active.has(b.id)).flatMap(b=>b.flows)
  return ctx.flows.filter(f=>active.includes(f.id)&&!f.exclude&&(f.manual||ctx.selection.decision.visual))
    .flatMap(f=>ctx.plan.sizes.map(size=>keyFor(f.id,size)))
}
export function reviewRows(ctx,state,input){
  fields(input,'schemaVersion verification rows','review')
  ensure(input.schemaVersion===1&&state.validation&&input.verification===state.validation.id,
    'Review must refer to the latest verification')
  const keys=manualKeys(ctx,state)
  for(const r of many(input.rows,'review rows',{key:r=>r.key,max:1000})){
    fields(r,'key status method evidence','review row')
    ensure(keys.includes(r.key),'Not a requested review: '+r.key)
    one(r.status,['passed','failed','unverified'],'review status')
    text(r.method,'review method',400)
    text(r.evidence,'evidence summary',600)
  }
  return input.rows
}
export function sameSet(a,b){return digest([...a].sort())===digest([...b].sort())}
