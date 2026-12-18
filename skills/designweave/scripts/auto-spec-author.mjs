// Compile a small, source-grounded brief into the existing v1 authoring model.
// Never use the generated page, or a catalogue example, as evidence of behavior.
import {ensure,emptySpec,text,fields,validateSpec,digest,isId} from './spec-model.mjs'
import {attachMarkup} from './auto-spec-markup.mjs'
import {attachStyles} from './auto-spec-styles.mjs'
import {compileViews} from './auto-spec-views.mjs'
import {bindFacts,publicData} from './auto-spec-scope.mjs'
import {rank,supportedTopics} from './auto-spec-select.mjs'
import {formats} from './spec-writing-model.mjs'

const basis={current:'現況',request:'使用者要求',proposal:'建議',unknown:'待確認'}
const categories={screens:'畫面規格',api:'API 對照',process:'流程圖',state:'狀態圖',sequence:'時序圖'}
function array(value,label,min=0){
  ensure(Array.isArray(value)&&value.length>=min,label+' needs at least '+min+' entries')
  return value
}
function collect(rows,facts){
  const requirements=[],acceptance=[],links=[]
  function refs(ids,at){
    array(ids,at+' facts',1)
    ensure(new Set(ids).size===ids.length,at+' repeated fact')
    return ids.map(id=>{
      const fact=facts.find(f=>f.id===id)
      ensure(fact,at+' unknown fact '+id)
      return fact
    })
  }
  for(const r of array(rows,'rules',1)){
    fields(r,'id title rule facts priority screen region milestone checks','rule')
    ensure(isId(r.id),'Expected a stable rule ID')
    const sources=refs(r.facts,r.id)
    const checks=array(r.checks,r.id+' checks',1)
    const {id,title,priority='P1'}=r
    const rule=r.rule||sources.map(f=>f.claim).join('。')
    const record={id,title,rule,priority,basis:sources.map(f=>basis[f.type]+' · '+f.id+(f.kind==='test'?'（測試預期，未執行）':'')).join('、')}
    for(const k of ['screen','region','milestone'])if(r[k]!==undefined)record[k]=r[k]
    requirements.push(record)
    for(const a of checks){
      fields(a,'id given when then api error quality facts test','check')
      const {facts:subset=r.facts,...check}=a
      ensure(refs(subset,a.id).every(f=>r.facts.includes(f.id)),a.id+' check cites another rule')
      acceptance.push({...check,requirements:[id]})
      links.push({rule:id,check:a.id,facts:subset})
    }
  }
  return {requirements,acceptance,links}
}
function limitations(input,facts){
  const map=input||{}
  fields(map,Object.keys(categories).join(' '),'notApplicable')
  const rows=[]
  for(const [kind,decision] of Object.entries(map)){
    fields(decision,'facts reason',kind)
    text(decision.reason,kind+' reason',500)
    const sources=array(decision.facts,kind,1).map(id=>facts.find(f=>f.id===id))
    ensure(sources.every(f=>f&&f.type!=='unknown'),kind+' needs positive evidence')
    rows.push({kind,...decision,label:categories[kind]+'不適用 · '+decision.reason+'（'+decision.facts.join('、')+'）'})
  }
  return rows
}
function observations(scope,facts,ignored=[]){
  const records=[]
  array(ignored,'outside')
  for(const omit of ignored){
    fields(omit,'source line kind reason','outside')
    text(omit.reason,'Exclusion reason',300)
    ensure(scope.files.find(f=>f.source===omit.source)?.hints.some(h=>h.line===omit.line&&h.kind===omit.kind),'Unknown scope exclusion')
  }
  for(const {source,hints} of scope.files)for(const h of hints){
    if(!['http','caller','interaction','columns','key-toggle','handoff','exception','message','dynamic','dynamic-route','unresolved-request','long-line'].includes(h.kind))continue
    const ids=facts.filter(f=>f.source===source&&h.line>=f.line&&h.line<=(f.end??f.line)).map(f=>f.id)
    const out=ignored.find(o=>o.source===source&&o.line===h.line&&o.kind===h.kind)
    ensure(!out||!ids.length,'A covered source cannot also be outside scope')
    records.push({...h,source,facts:ids,...(out?{outside:out.reason}:{})})
  }
  return records
}
const byId=(items,id)=>items.find(r=>r.id===id)
function preserve(previous,doc){
  if(!previous)return []
  ensure(previous.id===doc.id,'Existing spec belongs to another project')
  const missing=[]
  for(const key of ['requirements','acceptance','screens','flows','api','writing','milestones']){
    for(const row of previous[key]||[])if(!byId(doc[key]||[],row.id))missing.push(key+' / '+row.id)
  }
  return missing
}
export function compose(scope,brief,previous){
  ensure(scope.status==='ready'||scope.status==='need-requirements'&&brief.facts?.length&&
    brief.facts.every(f=>f.source==='@request'&&f.type==='request'),'Clarify the intended project before generation')
  ensure(brief.input===scope.input,'Scope changed. Reinspect the project and request.')
  // The verified digest never enters the public document. Its final digits may
  // look like a phone number. Continue inspecting every authored value.
  const {input,...authored}=brief
  publicData(authored)
  fields(brief,'input id title version summary owner theme goals audience exclusions questions milestones architecture screens entities api rules writing extras notApplicable facts outside flows journeys operations','brief')
  const bound=bindFacts(scope,brief.facts)
  const {facts,conflicts}=bound
  const {requirements,acceptance,links}=collect(brief.rules,facts)
  const views=compileViews(brief,acceptance,facts)
  const limits=limitations(brief.notApplicable,facts)
  for(const {flow,decision,checks} of views.local){
    const [item]=limitations({sequence:decision},facts)
    ensure(item.facts.every(id=>links.some(l=>checks.includes(l.check)&&l.facts.includes(id))),
      flow+' needs evidence from its own checks')
    limits.push({...item,flow,label:flow+' · '+item.label})
  }
  const findings=observations(scope,facts,brief.outside)
  const topics=supportedTopics(brief.writing,acceptance)
  const selection=rank(bound,{action:scope.action,previous:previous?.layout,topics,extras:brief.extras})
  ensure(selection.primary,'No eligible reading order. Resolve the request before generation.')
  for(const e of selection.uses){
    ensure(e.requirements.every(id=>byId(requirements,id))&&e.acceptance.every(id=>byId(acceptance,id)?.requirements.some(r=>e.requirements.includes(r))),
      e.layout+' supplement references unknown or unrelated behavior')
  }
  const s=emptySpec({id:brief.id||previous?.id,title:brief.title,layout:selection.primary,theme:brief.theme||previous?.theme})
  text(brief.title,'title',140);text(brief.summary,'summary')
  for(const k of ['audience','goals','architecture'])array(brief[k],k,1)
  if(brief.owner||previous?.owner)s.owner=brief.owner||previous.owner
  for(const k of ['references','flagships','palette'])if(previous?.[k])s[k]=previous[k]
  s.version=brief.version||previous?.version||s.version
  s.summary=brief.summary
  for(const k of ['goals','audience','architecture','screens','entities','milestones'])s[k]=brief[k]||[]
  s.screens=structuredClone(s.screens)
  const styles=attachStyles(scope,facts,{screens:s.screens,rules:brief.rules})
  const markup=attachMarkup(scope,facts,brief.rules,s.screens)
  publicData(s.screens)
  s.api=views.api
  s.flows=views.flows
  if(brief.writing?.length)s.writing=brief.writing
  s.requirements=requirements
  s.acceptance=acceptance
  const omitted=preserve(previous,s)
  const questions=[...array(brief.questions||[],'questions'),...views.questions,...bound.questions.map(q=>q.id+' · '+q.question),
    ...conflicts.map(ids=>'請核對相同條件下的不同結果 · '+ids.join('、')),
    ...scope.issues.map(code=>'來源未完整讀取 · '+code),
    ...omitted.map(key=>'尚未對應舊版內容 · '+key)]
  if(selection.mode==='fallback')questions.push(...selection.decisions)
  if(scope.status==='need-requirements')questions.push('目前僅有使用者要求，仍需核對實際專案。')
  if(!s.api.length&&!limits.some(d=>d.kind==='api'))questions.push('尚未確認服務端點及契約。')
  if(!s.screens.length&&!limits.some(d=>d.kind==='screens'))questions.push('尚未確認畫面與互動區域。')
  s.questions=[...new Set(questions)]
  s.exclusions=[...new Set([...array(brief.exclusions||[],'exclusions'),...limits.map(d=>d.label)])]
  s.changes=[...(previous?.changes||[])]
  if(!s.changes.some(c=>c.version===s.version))s.changes.push({version:s.version,note:previous?'依目前專案依據修訂，產品驗收另行確認。':'依來源盤點建立規格與驗收條件，產品測試未執行。'})
  validateSpec(s)
  const items=facts.map(f=>{
    const mapping=links.filter(l=>l.facts.includes(f.id))
    const rules=[...new Set(mapping.map(l=>l.rule))]
    const checks=mapping.map(l=>l.check)
    const screens=requirements.filter(r=>rules.includes(r.id)&&r.screen).map(r=>({id:r.screen,region:r.region||null}))
    const operations=acceptance.filter(a=>checks.includes(a.id)&&a.api).map(a=>({id:a.api,error:a.error||null}))
    return {id:f.id,rules,checks,screens,operations}
  })
  const trace={items,styles,markup,views:views.links,findings,links,limits,omitted,source:digest(s),textOnly:views.textOnly,
    topics:(s.writing||[]).map(w=>({id:w.id,layout:formats[w.type][0],checks:w.refs}))}
  return {doc:s,bound,selection,trace}
}
