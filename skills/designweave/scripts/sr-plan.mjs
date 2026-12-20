import {posix} from 'node:path'
import {digest,ensure,json,fields} from './spec-model.mjs'
import {writeNew} from './spec-io.mjs'
import {local,fold} from './redesign-core.mjs'
import {beginStudy,study,closeStudy,ask,widths} from './sr-study.mjs'
import {locateRegions} from './sr-regions.mjs'
import {matchSite} from './sr-match.mjs'
import {verifyCatalog} from './sr-catalog.mjs'

const unique=a=>[...new Set(a)]
const idOf=({id,...data})=>digest(data)
const priority=['list','work','tools','edit','result','read','links']
const fileNames=t=>{
  const folder=posix.dirname(t.file)
  const stem='dw-sr-'+t.id.slice(2)
  const suffix=t.file.endsWith('.tsx')?'.tsx':'.jsx'
  return (t.kind==='html'?[stem+'.css',stem+'.js']:['DwSrWorkspace'+t.id.slice(2)+suffix])
    .map(f=>local(posix.join(folder,f)))
}
function linksFor(t,matches,record){
  const refs=[]
  for(const p of matches.picks)for(const item of p.targets){
    if(!t.paths.includes(item.path))continue
    const ref=matches.short.read.find(r=>r.id===p.id&&r.flow===p.flow)
    ensure(ref&&digest(ref)===p.evidence&&ref.version===p.version,'Unreviewed reference')
    const task=record.tasks.find(a=>'task-'+a.id===item.need)
    const region=task&&t.groups.find(g=>task.steps.some(([op,sel])=>
      ['click','fill','select','press','tabTo'].includes(op)&&g.actions.includes(sel)))
    // A reference must bind to a specific source control, not only to the product's keywords.
    if(task&&(!region||!Object.keys(item.bindings).length||!task.counter))continue
    const edge=matches.groups.find(x=>x.id===item.need)?.cells.find(c=>c.id===p.id)
    ensure(edge&&!edge.excluded&&edge.flow===ref.flow&&edge.low>=70&&edge.proof.every(s=>item.proof.includes(s)),'Invalid decision witness')
    refs.push({id:p.id,flow:p.flow,version:p.version,reference:p.evidence,need:item.need,axis:edge.axis,path:item.path,
      source:{file:t.file,symbol:t.owner,anchor:t.anchor,region:region?.id},task:task?.id,role:task?.role,
      fields:item.bindings,proof:item.proof,layout:edge.layout,method:ref.method,keep:ref.protect,
      recover:ref.recover,check:ref.check,mobile:ref.mobile})
  }
  return refs
}
function defaultFocus(t){
  return t.links.find(e=>e.axis==='operation')?.source.region||
    [...t.groups].sort((a,b)=>priority.indexOf(a.type)-priority.indexOf(b.type)||b.actions.length-a.actions.length)[0].id
}
function configure(t,hint){
  const fallback=defaultFocus(t)
  if(hint){
    fields(hint,'target focus related evidence intent','region choice')
    ensure(t.groups.some(g=>g.id===hint.focus)&&Array.isArray(hint.evidence)&&hint.evidence.includes(t.anchor)&&
      hint.evidence.some(id=>t.samples.includes(id))&&hint.evidence.every(id=>[t.anchor,...t.samples].includes(id)),
      'Unknown or ungrounded region choice')
    ensure(['read','compare','resume'].includes(hint.intent),'Unbounded structure strategy')
    if(hint.intent==='resume')ensure(t.groups.find(g=>g.id===hint.focus).actions.length,'No control to resume')
  }
  const focus=hint?.focus||fallback
  const chosen=t.groups.find(g=>g.id===focus)
  if(hint?.related!==undefined)ensure(hint.related!==focus&&t.groups.some(g=>g.id===hint.related)&&
    (!chosen.related.length||chosen.related.includes(hint.related)),'Conflicting task destination')
  const follow=t.groups.find(g=>g.id===hint?.related)||t.groups.find(g=>chosen.related.includes(g.id))||
    t.groups.find(g=>g.type==='result'&&g.id!==focus)||t.groups.find(g=>g.id!==focus&&g.actions.length)||
    t.groups.find(g=>g.id!==focus)
  const design=t.links.find(r=>r.axis==='design')
  const layout=design?.layout
  const evidence=t.links.find(e=>e.axis==='operation'&&e.source.region===focus)
  const density=layout?.above>=12?'compact':'normal'
  const side=layout?.navigation==='right'?'right':'left'
  const shape={side,density,minTarget:Math.min(56,Math.max(44,layout?.accessibleTarget||44)),
    phone:layout?.phone??null,design:design?.need??null,operation:evidence?.need??null}
  const intent=hint?.intent||(evidence?'resume':chosen.type==='read'?'read':'compare')
  return {...t,focus,follow:follow.id,intent,shape,add:fileNames(t),reason:hint?'grounded assistant priority':
    evidence?'confirmed action with recoverable identity':'observed page hierarchy'}
}
function option(t,id){
  const {focus,follow,groups}=t
  const original=groups.map(g=>g.id)
  const first=unique([focus,follow,...original])
  const definition={
    A:{pattern:'outline',menu:original,order:original,frame:'inline index and named regions',returnTo:'index'},
    B:{pattern:'split',menu:first,order:original,frame:'workspace rail and paired panels',returnTo:'last control'},
    C:{pattern:'sequence',menu:first,order:first,frame:'task first with next and previous links',returnTo:'previous step'}
  }[id]
  const {pattern,menu,order,frame,returnTo}=definition
  return {id:t.id,pattern,menu,order,focus,follow,shape:t.shape,frame,returnTo,
    hierarchy:{root:t.anchor,owner:t.owner,keepLead:!!t.lead,children:order.map(g=>({region:g,
      members:groups.find(a=>a.id===g).parts.map(p=>p.hash)}))},
    transition:[['index','choose',focus],[focus,'open related',follow],[follow,'return',returnTo]],
    preconditions:[t.hash,t.main.hash,...groups.map(g=>g.hash)],effect:'named task regions, local focus and return',
    routes:t.paths,uses:t.impact.files,tests:t.tests,files:[t.file,...t.add]}
}
export function validateBlueprint(plan){
  ensure(plan.schema===1&&plan.id===idOf(plan),'Blueprint changed')
  if(!plan.proposals.length){ensure(plan.status!=='planned','Missing proposals');return}
  ensure(plan.proposals.length===3&&plan.targets.length&&plan.status==='planned','Incomplete comparison')
  const signatures=new Set()
  for(const [i,p] of plan.proposals.entries()){
    const code='ABC'[i]
    ensure(p.id===code&&p.targets.length===plan.targets.length,'Missing variant target')
    for(const [j,t] of plan.targets.entries()){
      ensure(t.groups.length>=2&&digest(p.targets[j])===digest(option(t,code)),'Unapproved hierarchy or state transition')
    }
    signatures.add(digest(p.targets.map(t=>[t.frame,t.returnTo,t.order])))
  }
  ensure(signatures.size===3,'Cosmetic-only variants')
}
function obligations(ctx,targets){
  const {study:record,tree,options}=ctx
  const paths=record.paths.map(path=>{
    const target=targets.find(t=>t.paths.includes(path))
    const observations=record.samples.filter(s=>s.point.path===path)
    return {path,change:target?.id??null,protect:target?'outside main':'whole page',
      evidence:observations.map(s=>s.id),controls:observations.map(s=>s.data.controls.length),
      original:observations.map(s=>s.data.proof),actions:observations.map(s=>s.automatic.map(a=>a.id))}
  })
  const tasks=record.tasks.map(t=>({id:t.id,role:t.role,path:t.path,branch:t.branch,contract:digest(t),proof:t.proof,
    confirmations:record.proofs.filter(p=>p.task===t.id).map(p=>p.id),sources:t.sources}))
  const uses=unique(targets.flatMap(t=>t.impact.files))
  const dark=[...tree.sources].some(([path,source])=>/\.(?:html?|css|[cm]?[jt]sx?)$/.test(path)&&
    /prefers-color-scheme/i.test(source.toString()))
  const themes=options.themes??(dark?['light','dark']:['light'])
  if(dark)ensure(Array.isArray(themes)&&themes.includes('dark'),'The site requires a dark scheme replay')
  ensure(Array.isArray(themes)&&themes.includes('light')&&themes.length===new Set(themes).size&&
    themes.every(t=>['light','dark'].includes(t)),'Unsupported theme list')
  return {paths,tasks,uses,roles:unique(tasks.map(t=>t.role)),graph:tree.graph.identity,widths,themes,
    coverage:{routes:paths.length,branches:tasks.length,consumers:uses.length,points:paths.length*widths.length*themes.length},
    original:record.id,fixtures:digest(options.entryMocks||{}),decisions:ctx.matches.id,assets:ctx.view.id,
    goals:targets.map(t=>({target:t.id,primary:t.focus,related:t.follow,groupCount:t.groups.length,
      metric:'distinct directly navigable task groups',baseline:t.baseline,required:t.groups.length,keyboardReturn:true,
      guard:'preserve all original outcomes, data identities, loaded resources and protected areas'}))}
}
export async function blueprint(ctx){
  const {study:record,tree,matches,work,options}=ctx
  ensure(tree.id===record.source&&matches.record===record.id&&record.id===idOf(record)&&matches.id===idOf(matches),
    'Unbound baseline or case comparison')
  await verifyCatalog({...options,skip:matches.policy.skip},matches.catalog)
  const found=ctx.regions??locateRegions(tree,record,options.protectedPaths)
  const blocked=[...record.blocked,...found.blocked]
  if(matches.policy.keep||options.policy?.readOnly)blocked.push({reason:'Preserve structure by instruction'})
  if(tree.graph.files.some(f=>f.facts.some(e=>e.kind==='effects'&&e.name!=='form'))&&
    !record.tasks.some(t=>t.mocks?.length))blocked.push({reason:'Unproved service contract'})
  const pool=found.targets.map(t=>({...t,links:linksFor(t,matches,record),
    tests:record.tasks.filter(a=>t.paths.includes(a.path)).map(a=>a.id)}))
  let hints=[]
  if(options.assist&&!blocked.length&&pool.length){
    const advice=await ask(ctx,'plan',{targets:pool.map(t=>({id:t.id,anchor:t.anchor,samples:t.samples,paths:t.paths,
      regions:t.groups.map(g=>({id:g.id,type:g.type,label:g.label,actions:g.actions,related:g.related})),
      matched:t.links.map(l=>({need:l.need,region:l.source.region})),recommended:defaultFocus(t)}))})
    fields(advice,'schema stage source graph priorities','plan response')
    hints=advice.priorities
    ensure(Array.isArray(hints)&&hints.length===new Set(hints.map(h=>h.target)).size&&
      hints.every(h=>pool.some(t=>t.id===h.target)),'Invalid target priority')
  }
  const targets=pool.map(t=>configure(t,hints.find(h=>h.target===t.id)))
  const changes=targets.flatMap(t=>[
    ...t.add.map(file=>({file,kind:'new',before:null,inverse:'remove verified creation'})),
    {file:t.file,kind:'edit',before:t.hash,inverse:'restore original bytes'}
  ])
  const existing=new Set([...tree.sources.keys(),...Object.keys(tree.rules)].map(fold))
  if(new Set(changes.map(c=>fold(c.file))).size!==changes.length||changes.some(c=>c.kind==='new'&&existing.has(fold(c.file))))
    blocked.push({reason:'Conflicting output path'})
  const status=blocked.length?'blocked':!targets.length?'retained':'planned'
  const proposals=status==='planned'?['A','B','C'].map(id=>({id,targets:targets.map(t=>option(t,id))})):[]
  const result={schema:1,status,scope:ctx.scope,record:record.id,catalog:matches.catalog,links:matches.id,
    obligations:obligations(ctx,targets),targets,retained:found.retained,blocked,changes,
    batches:changes.length?[changes.map(x=>x.file)]:[],proposals}
  result.id=digest(result)
  validateBlueprint(result)
  await writeNew(work,{'blueprint.json':json(result)})
  return ctx.plan=result
}
export async function prepareBlueprint(ctx){
  await study(ctx)
  // Fix the change and protection boundary before consulting any reference.
  ctx.regions=locateRegions(ctx.tree,ctx.study,ctx.options.protectedPaths)
  await matchSite(ctx)
  return blueprint(ctx)
}
export async function planSite(options){
  let ctx
  try{
    ctx=await beginStudy(options)
    const plan=await prepareBlueprint(ctx)
    return {status:plan.status,work:ctx.work,files:[],blueprint:plan.id,blocked:plan.blocked,retained:plan.retained,
      proposed:plan.proposals.map(p=>({id:p.id,changes:p.targets.map(t=>[t.pattern,t.files])})),usage:ctx.usage}
  }finally{await closeStudy(ctx)}
}
