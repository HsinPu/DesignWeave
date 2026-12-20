import {join} from 'node:path'
import {ensure,digest,json,fields,text,sha} from './spec-model.mjs'
import {readBytes,writeNew} from './spec-io.mjs'
import {structuralCatalog} from './sr-catalog.mjs'
import {compareAll,shortlist,adopt} from './sr-ranking.mjs'
import {beginStudy,study,closeStudy,ask} from './sr-study.mjs'

export async function constraints(tree,options={}){
  const rules=[]
  for(const [name,expected] of Object.entries(tree.rules)){
    if(!/(?:^|\/)(?:AGENTS|DESIGN)\.md$/i.test(name))continue
    const bytes=await readBytes(join(tree.root,name),8*1024*1024)
    ensure(sha(bytes)===expected,'Project rule changed')
    rules.push(bytes.toString())
  }
  const source=rules.join('\n')
  const skip=/(?:禁止|不准|不要|不可|不得|勿|不允許)(?:使用|查詢|查找|查|參考|引用)?(?:外部|任何|設計)?(?:案例|範例)|(?:do not|never|no)\s+(?:(?:use|look up|consult|read|reference)\s+)?(?:external\s+)?(?:examples?|case[s ]|references?)/i.test(source)
  const keep=/(?:禁止|不可|不得|不准)(?:改寫|修改|寫入|重構|更動)|僅(?:准|允許|可)(?:修改|調整)?(?:樣式|CSS)|只改(?:樣式|CSS)|\b(?:read.only|css.only|no edits|do not (?:modify|edit|change|rewrite|refactor))\b/i.test(source)
  return {skip:skip||!!options.projectRule||!!options.skip,keep:keep||!!options.keep,documents:rules.length}
}
function appearance(desktop,mobile){
  const density=s=>s.controls.filter(c=>c.box[1]<900&&c.box[1]+c.box[3]>0).length
  const nav=desktop.landmarks.find(x=>['navigation','nav'].includes(x.tag))?.box
  const light=(desktop.style.color.match(/\d+/g)||[]).slice(0,3).map(Number).reduce((a,b)=>a+b,0)>430
  return {home:desktop.path==='index.html',density:density(desktop),phone:mobile?density(mobile):undefined,
    navigation:!nav?'none':nav[2]>nav[3]?'row':nav[0]<desktop.width/2?'left':'right',
    tone:light?'dark':'light',rows:desktop.controls.some(c=>c.row),fields:desktop.controls.some(c=>c.field),
    accessible:desktop.controls.every(c=>c.name||c.disabled)}
}
const all=a=>[...new Set(a)]
export function needsFor(record,graph,interpretations=[]){
  const needs=[]
  for(const path of record.paths){
    const views=record.samples.filter(s=>s.point.path===path)
    const desk=views.find(r=>r.point.width===1440)?.data,mobile=views.find(r=>r.point.width===390)?.data
    ensure(desk&&mobile,'Need desktop and mobile evidence')
    const tasks=record.tasks.filter(t=>t.path===path)
    const witness=views.map(r=>r.id)
    const text=[...desk.titles,...desk.frames.flatMap(f=>f.titles),...desk.controls.map(c=>c.name),
      ...desk.example,...mobile.titles].join(' ').slice(0,6000)
    const sample=appearance(desk,mobile)
    const examples=tasks.map(t=>t.goal).join(' ')
    needs.push({id:'layout-'+witness[0],axis:'design',path,query:(examples+' '+text).trim(),sample,
      template:digest([sample,desk.landmarks.map(l=>l.tag),desk.controls.map(c=>[c.tag,c.role,c.type]),all(tasks.map(t=>t.role)).sort()]),
      slots:[],witness})
    const actions=tasks.length?tasks:[{id:'observed-'+witness[0],goal:text}]
    for(const t of actions){
      const proof=record.proofs.filter(p=>p.task===t.id)
      const verified=proof.length===2&&new Set(proof.map(p=>p.width)).size===2&&proof.every(p=>p.proof.status==='confirmed')
      const proven=proof.flatMap(p=>p.proof.positive.trace)
      const sourceFields=all(graph.files.filter(f=>f.facts.some(item=>t.sources?.includes(item.id))).flatMap(f=>f.fields||[]))
      const slots=(t.fields||[]).filter(k=>sourceFields.includes(k))
      const counter=verified&&proof.every(p=>p.proof.negative?.rejected)
      const meta={id:'task-'+t.id,path,axis:'operation',role:t.role,slots,verified,counter,
        query:[t.goal,t.branch||'',...desk.titles,...desk.controls.map(c=>c.name)].join(' ').slice(0,4500),
        transition:counter&&proven.some(s=>['click','press','select','fill'].includes(s.op)),
        recovery:verified&&proven.some(s=>s.op==='back'||s.op==='reload')||false,
        secondary:verified&&t.proof.length>=2,witness:[...witness,...proof.map(p=>p.id),...t.sources||[]]}
      needs.push(meta)
    }
  }
  ensure(Array.isArray(interpretations)&&interpretations.length<=needs.length,'Invalid clarification')
  const seen=new Set()
  for(const hint of interpretations){
    fields(hint,'id evidence explanation aliases','clarification')
    const n=needs.find(n=>n.id===hint.id)
    ensure(n&&!seen.has(hint.id)&&Array.isArray(hint.evidence)&&hint.evidence.length>=2&&
      hint.evidence.every(id=>n.witness.includes(id))&&new Set(hint.evidence).size>=2,'Unverified clarification')
    seen.add(hint.id)
    textCheck(hint.explanation)
    ensure(!hint.aliases||n.axis==='operation'&&n.verified&&typeof hint.aliases==='object'&&!Array.isArray(hint.aliases)&&
      Object.entries(hint.aliases).every(([k,v])=>/^[a-z][a-zA-Z0-9]{0,38}$/.test(k)&&n.slots.includes(v)),'Unbound alias')
    n.aliases=hint.aliases
    n.query+=' '+hint.explanation
  }
  return needs
}
function textCheck(s){
  text(s,'explanation',160)
  ensure(!/[@\\/:]|https?|bearer|api[ -]?key|password|secret|token|密碼|金鑰/i.test(s),'Remove private or unrelated terms')
}
export async function matchSite(ctx){
  const {options,tree,study:record}=ctx
  const policy=await constraints(tree,options)
  const catalog=await structuralCatalog({...options,skip:policy.skip})
  const needs=needsFor(record,tree.graph)
  const summary={schema:1,source:tree.id,record:record.id,policy,catalog:catalog.id,status:catalog.status}
  if(catalog.status==='skipped'){
    const result={...summary,groups:[],picks:[],short:{read:[],spent:0,ids:[]},omitted:needs.map(n=>({need:n.id,reason:'skipped'}))}
    result.id=digest(result)
    await writeNew(ctx.work,{'matches.json':json(result)})
    return ctx.matches=result
  }
  const controls={...options.policy,readOnly:!!(options.policy?.readOnly||policy.keep)}
  const initial=compareAll(catalog,needs,controls)
  const gaps=initial.filter(g=>g.choice.reason).map(g=>({id:g.id,reason:g.choice.reason}))
  let changed=[]
  if(gaps.length&&options.assist){
    const hints=await ask(ctx,'clarify',{gaps,needs:needs.map(({query,...n})=>n)})
    fields(hints,'schema source graph stage interpretations','clarification response')
    changed=hints.interpretations
    ensure(Array.isArray(changed)&&changed.every(x=>gaps.some(g=>g.id===x.id)),'Unexpected clarification')
  }
  const groups=changed.length?compareAll(catalog,needsFor(record,tree.graph,changed),controls):initial
  const short=shortlist(catalog,groups,options.prior)
  const discard=[]
  if(options.assist&&short.read.length){
    const review=await ask(ctx,'review',{references:short.read})
    fields(review,'schema source graph stage discard','review response')
    ensure(Array.isArray(review.discard)&&review.discard.every(id=>short.ids.includes(id)),'Unseen reference')
    discard.push(...review.discard)
  }
  const adopted=adopt(groups,short,catalog,discard)
  const result={...summary,groups,short,...adopted,discard,clarified:changed.map(x=>x.id),
    initial:initial.map(({id,choice})=>({id,winner:choice.winner,reason:choice.reason}))}
  result.id=digest(result)
  await writeNew(ctx.work,{'matches.json':json(result)})
  return ctx.matches=result
}
export async function compareSite(options){
  let ctx
  try{
    ctx=await beginStudy(options)
    const original=await study(ctx),matches=await matchSite(ctx)
    return {status:original.blocked.length?'incomplete':'compared',work:ctx.work,files:[],blocked:original.blocked,
      catalog:matches.status,comparisons:matches.groups.reduce((n,g)=>n+g.cells.length,0),
      selected:matches.picks,omitted:matches.omitted,usage:ctx.usage}
  }finally{await closeStudy(ctx)}
}
