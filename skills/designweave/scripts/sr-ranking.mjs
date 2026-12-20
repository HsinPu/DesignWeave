import {ensure,digest,fields} from './spec-model.mjs'
import {textBudget} from './cases.mjs'

const weights=[30,25,20,15,10]
const fold=s=>s.normalize('NFKC').toLowerCase().replaceAll('後臺','後台')
const tokens=s=>' '+fold(s).replace(/[^a-z0-9]+/g,' ').trim()+' '
const field=s=>fold(s.replace(/^data-/i,'')).replace(/[-_]/g,'')
const size=x=>Buffer.byteLength(JSON.stringify(x)+'\n')
const uniq=a=>[...new Set(a)]
const terms=raw=>{
  const whole=fold(raw),words=tokens(raw)
  return list=>uniq(list.filter(k=>/^[a-z0-9 -]+$/i.test(k)?words.includes(tokens(k)):whole.includes(fold(k))))
}
const compatible=(a,b)=>a===b?1:Math.abs(a-b)<=Math.max(3,Math.round(b*.45)) ? .5 : 0
export function interval(factors){
  ensure(factors.length===5&&factors.every(x=>[0,.5,1,null].includes(x)),'Invalid fit factors')
  const sum=fallback=>factors.reduce((n,x,i)=>n+(x??fallback)*weights[i],0)
  return {factors,low:sum(0),high:sum(1)}
}
const exclude=(entry,flow,policy,hit)=>{
  if((policy.exclude||[]).includes(entry.id)||(policy.excludeActions||[]).some(a=>[flow.id,flow.action].includes(a)))return 'forbidden'
  if((policy.devices||['desktop','mobile']).some(d=>!flow.devices.includes(d)))return 'device'
  if(hit(flow.excludes).length)return 'incompatible operation'
  if(policy.readOnly)return 'read only'
}
const keyMap=(need,f)=>{
  const mapped={},missing=[]
  let translated=false
  for(const k of f.keys){
    const hits=need.slots.filter(x=>field(x)===field(k))
    if(hits.length===1)mapped[k]=hits[0]
    else if(need.aliases?.[k]&&need.slots.includes(need.aliases[k])){mapped[k]=need.aliases[k];translated=true}
    else missing.push(k)
  }
  if(new Set(Object.values(mapped)).size!==Object.keys(mapped).length)missing.push('ambiguous identity')
  return {mapped,missing,translated}
}
function evidence(entry,f,need,policy,hit){
  const subject=hit([...entry.subjects,...entry.terms])
  const topic=hit(entry.topics)
  const action=hit([...f.verbs,f.operator]),other=hit(f.signals)
  const pair=(left,right)=>left.some(x=>right.some(y=>!fold(x).includes(fold(y))&&!fold(y).includes(fold(x))))
  const keys=keyMap(need,f)
  const strong=pair(subject,action),wide=pair([...subject,...topic],[...action,...other])
  const aligned=strong||wide||(!keys.missing.length&&action.length>0)
  let skip=exclude(entry,f,policy,hit)
  const reasons={subject,topic,action,other,...keys}
  if(!skip&&!need.verified)skip='unconfirmed task'
  if(!skip&&(!need.role||!f.roles.includes(need.role)))skip='role mismatch'
  if(!skip&&need.state&&!f.states.includes(need.state))skip='state mismatch'
  if(!skip&&keys.missing.length)skip='unbound fields'
  if(!skip&&!aligned)skip='no independent object and action'
  if(!skip&&(!need.counter||!need.transition))skip='no operation counterexample'
  const op=interval([aligned?1:subject.length||topic.length ? .5 : 0,keys.missing.length?0:keys.translated ? .5 : 1,
    action.length&&need.transition?1:other.length&&need.transition ? .5 : 0,need.recovery?1:need.counter ? .5 : null,
    need.counter&&need.secondary?1:need.counter ? .5 : 0])
  const match=strong?3:aligned?2:subject.length||topic.length?1:0
  return {flow:f.id,match,operation:{...op,flow:f.id,excluded:skip||null},evidence:reasons}
}
function layoutFit(need,sample,choice,entry,excluded){
  const metrics=sample.home?entry.home:entry.flows.find(f=>f.id===choice.flow).measure
  const nav=metrics.desktop.navigation
  const similar=nav===sample.navigation||sample.kind===entry.kind||sample.rows&&metrics.desktop.rows
  const structure=choice.match>=2?(similar||choice.match===3?1:0.5):choice.match&&similar?0.5:0
  const density=sample.density===metrics.desktop.above?1:compatible(sample.density,metrics.desktop.above)
  const fit=sample.fields===!!metrics.desktop.fields&&sample.rows===!!metrics.desktop.rows
  const sharedControl=(sample.rows&&metrics.desktop.rows>0)||(sample.fields&&metrics.desktop.fields>0)
  const ordering=choice.match>=2&&fit&&density?1:density||fit||sharedControl?0.5:0
  const phone=sample.phone===undefined?null:sample.phone>0&&metrics.mobile.above>0?
    compatible(sample.phone,metrics.mobile.above)?1:.5:.5
  const palette=sample.tone===metrics.desktop.tone?1:.5
  const focus=!sample.accessible?0:metrics.mobile.target>=40&&metrics.desktop.target>=32?1:.5
  const rating=interval([structure,ordering,phone,palette,focus])
  const reason=excluded||(!choice.match?'unrelated purpose':null)
  return {...rating,flow:choice.flow,excluded:reason,layout:{navigation:nav,above:metrics.desktop.above,phone:metrics.mobile.above,
    basis:sample.home?'home':metrics.view,tone:metrics.desktop.tone,accessibleTarget:metrics.mobile.target}}
}
function cell(entry,need,policy,axis){
  const hit=terms(need.query)
  const evaluations=entry.flows.map(f=>evidence(entry,f,need,policy,hit))
  evaluations.sort((a,b)=>axis==='operation'?
    Number(!!a.operation.excluded)-Number(!!b.operation.excluded)||b.operation.low-a.operation.low||b.match-a.match:
    b.match-a.match||b.evidence.action.length-a.evidence.action.length)
  const viable=e=>!['forbidden','device','incompatible operation'].includes(e.operation.excluded)
  const choice=axis==='design'?evaluations.find(viable)||evaluations[0]:evaluations[0]
  const barred=!evaluations.some(viable)
  if(axis==='operation'&&!choice.operation.excluded&&evaluations.slice(1).some(e=>!e.operation.excluded&&
    e.operation.high>choice.operation.low-8))choice.operation.excluded='ambiguous workflow'
  const value=axis==='design'?layoutFit(need,need.sample,choice,entry,barred?'forbidden':null):choice.operation
  return {id:entry.id,version:entry.version,axis,need:need.id,proof:need.witness,...value,evidence:choice.evidence,
    ...(evaluations.length>1?{alternatives:evaluations.slice(1).map(a=>a.operation)}:{})}
}
function sortRows(a,b){return b.low-a.low||b.high-a.high||a.id.localeCompare(b.id,'en')}
export function chooseFit(rows){
  const ranked=rows.filter(r=>!r.excluded).sort(sortRows)
  const best=ranked[0]
  const maxOther=Math.max(0,...ranked.slice(1).map(r=>r.high))
  const reason=!best?'excluded':best.low<70?'weak':best.low-maxOther<8?'overlap':null
  return {winner:reason?null:best.id,reason,margin:best?best.low-maxOther:null,
    top:ranked.slice(0,5).map(({id,flow,low,high})=>({id,flow,low,high}))}
}
export function compareAll(catalog,demands,policy={}){
  fields(policy,'exclude excludeActions readOnly devices','comparison policy')
  for(const k of ['exclude','excludeActions','devices'])if(k in policy)
    ensure(Array.isArray(policy[k])&&policy[k].every(s=>typeof s==='string'&&s.length<90),'Invalid comparison policy')
  ensure(catalog.status==='ready'&&catalog.entries.length===86&&new Set(catalog.entries.map(e=>e.id)).size===86,'Missing product')
  ensure(demands.length&&demands.length<=180&&new Set(demands.map(n=>n.id)).size===demands.length,'Unique needs required')
  const groups=demands.map(need=>{
    ensure(['design','operation'].includes(need.axis)&&need.witness.length,'Missing evidence')
    const cells=catalog.entries.map(e=>cell(e,need,policy,need.axis))
    const group={id:need.id,axis:need.axis,path:need.path,template:need.template??need.path,cells,choice:chooseFit(cells)}
    if(need.protected){
      group.protected=true
      group.localChoice=group.choice
      group.choice={winner:null,reason:'protected',top:[],margin:null}
    }
    return group
  })
  const design=groups.filter(g=>g.axis==='design'&&!g.protected)
  if(design.length>1){
    const site=sharedDesign(design)
    for(const g of design){
      g.localChoice=g.choice
      g.choice=site.choice
    }
    design[0].site=site
  }
  return groups
}
// Average distinct page types, never allow duplicated URLs or an easy home page to compensate for a weak type.
export function sharedDesign(design){
  const templates=uniq(design.map(g=>g.template))
  const average=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
  const rows=design[0].cells.map(({id},i)=>{
    const samples=design.map(g=>g.cells[i])
    ensure(samples.every(x=>x.id===id),'Inconsistent design matrices')
    const avg=key=>average(templates.map(t=>average(samples.flatMap((x,j)=>design[j].template===t?[x[key]]:[]))))
    const min=Math.min(...samples.map(x=>x.low))
    const excluded=samples.some(x=>x.excluded)?'incompatible page':Math.min(...samples.map(x=>x.high))<70?'weak page':null
    return {id,low:avg('low'),high:avg('high'),min,excluded}
  })
  let choice=chooseFit(rows)
  if(choice.winner&&rows.find(r=>r.id===choice.winner).min<70)choice={...choice,winner:null,reason:'weak page'}
  return {templates,rows,choice}
}
function detail(r,catalog){
  const product=catalog.entries.find(x=>x.id===r.id)
  const f=product.flows.find(f=>f.id===r.flow)
  return {id:r.id,version:r.version,source:product.source,title:product.title,flow:f.id,style:product.style,
    layout:f.measure,action:f.action,role:f.roles,slots:f.keys,method:f.method,protect:f.protect,
    recover:f.recover,mobile:f.mobile,check:f.check,avoid:f.avoid,depends:f.depends}
}
function priority(groups,id,unmet){
  const rows=groups.filter(g=>id&&g.choice.winner===id&&unmet.has(g.id))
  const scores=rows.map(g=>g.choice.top[0].low)
  return {id,count:rows.length,minimum:Math.min(100,...scores),mean:scores.reduce((s,v)=>s+v,0)/(rows.length||1)}
}
export function shortlist(catalog,groups,{spent=0,seen=[]}={}){
  ensure(Number.isInteger(spent)&&spent>=0&&spent<=textBudget&&Array.isArray(seen)&&seen.length<=5&&
    new Set(seen).size===seen.length&&seen.every(id=>catalog.entries.some(e=>e.id===id)),'Invalid comparison budget')
  const design=groups.filter(g=>g.axis==='design'),ops=groups.filter(g=>g.axis==='operation')
  const leaders=uniq(groups.map(g=>g.choice.winner).filter(Boolean)),unmet=new Set(groups.map(g=>g.id))
  const order=[],tied=new Set()
  for(const subset of [design,ops]){
    while(order.length<5){
      const ranks=leaders.filter(id=>!order.includes(id)&&!tied.has(id)).map(id=>priority(subset,id,unmet))
        .filter(v=>v.count).sort((a,b)=>b.count-a.count||b.minimum-a.minimum||b.mean-a.mean)
      const first=ranks[0]
      if(!first)break
      const equal=ranks.filter(r=>r.count===first.count&&r.minimum===first.minimum&&r.mean===first.mean)
      if(equal.length>5-order.length){equal.forEach(r=>tied.add(r.id));continue}
      for(const item of equal){
        order.push(item.id)
        for(const g of groups)if(g.choice.winner===item.id)unmet.delete(g.id)
      }
    }
  }
  const runners=groups.flatMap(g=>g.choice.top).filter(x=>x.low>=70).sort(sortRows)
  const ids=uniq([...order,...runners.filter(x=>!tied.has(x.id)).map(x=>x.id)])
  const read=[],seenIds=new Set(seen)
  let total=Math.min(textBudget,spent+size({references:[]}))
  for(const id of ids){
    if(!seenIds.has(id)&&seenIds.size>=5)continue
    const rows=groups.flatMap(g=>g.cells.filter(c=>c.id===id&&!c.excluded&&c.low>=70&&g.choice.top.some(t=>t.id===id)))
      .sort((a,b)=>Number(b.axis==='operation')-Number(a.axis==='operation')||sortRows(a,b))
    const uniqueFlows=new Map(rows.map(row=>[row.flow,row]))
    for(const r of uniqueFlows.values()){
      const record=detail(r,catalog)
      const cost=size(record)+size({id:r.id,flow:r.flow})
      if(total+cost>textBudget)continue
      total+=cost;read.push(record);seenIds.add(id)
    }
  }
  return {read,ids:uniq(read.map(r=>r.id)),spent:total,limit:textBudget,tied:[...tied]}
}
export function adopt(groups,short,catalog,discard=[]){
  const available=short.read.filter(x=>!discard.includes(x.id))
  const picks=[],omitted=[],taken=new Set(),used=new Set()
  const tasks=groups.filter(g=>g.axis==='operation'),needs=new Set(tasks.map(g=>g.id))
  const byId=new Map(uniq(groups.map(g=>g.choice.winner)).map(id=>[id,priority(tasks,id,needs)]))
  const rank=id=>byId.get(id)
  const sorted=[...groups].sort((a,b)=>{
    const x=rank(a.choice.winner),y=rank(b.choice.winner)
    return Number(b.axis==='design')-Number(a.axis==='design')||y.count-x.count||y.minimum-x.minimum||y.mean-x.mean||
      (b.choice.top[0]?.low||0)-(a.choice.top[0]?.low||0)
  })
  for(const g of sorted){
    const id=g.choice.winner,row=g.cells.find(r=>r.id===id)
    const ref=available.find(r=>r.id===id&&r.flow===row?.flow)
    let reason=g.choice.reason
    if(!reason&&!ref)reason=discard.includes(id)?'rejected in review':'unread'
    const f=ref&&catalog.entries.find(x=>x.id===id).flows.find(x=>x.id===ref.flow)
    const already=ref&&picks.find(p=>p.id===id&&p.flow===ref.flow)
    if(!reason&&!already&&picks.length>=3)reason='adoption limit'
    if(!reason&&g.axis==='design'&&picks.some(p=>p.axes.includes('design')&&p.id!==id))reason='inconsistent layout'
    if(!reason&&g.axis==='operation'&&!already?.axes.includes('operation')){
      if(f.depends.some(k=>!taken.has(k)))reason='dependency'
      if(f.conflicts.some(k=>used.has(k)))reason='conflict'
      if(!reason){taken.add(f.revision);f.conflicts.forEach(k=>used.add(k))}
    }
    if(reason){omitted.push({need:g.id,reason});continue}
    const item=already??{id,flow:f.id,version:ref.version,axes:[],targets:[],evidence:digest(ref)}
    if(!item.axes.includes(g.axis))item.axes.push(g.axis)
    item.targets.push({need:g.id,path:g.path,bindings:g.axis==='operation'?row.evidence.mapped:{},proof:row.proof})
    if(!already)picks.push(item)
  }
  return {picks,omitted}
}
