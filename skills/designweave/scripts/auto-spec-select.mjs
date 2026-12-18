import {ensure,layouts,digest,isId,text,fields} from './spec-model.mjs'
import {primary,formats,validateWriting} from './spec-writing-model.mjs'
import {bindFacts,publicData} from './auto-spec-scope.mjs'

// Attribute values describe the target. Words in file names and example titles never score.
export const signals={
  'SP-01':['screen region','annotation'],
  'SP-02':['editor draft','preview'],
  'SP-03':['audience problem outcome','scope'],
  'SP-04':['component behavior','keyboard'],
  'SP-05':['initial event result','recovery'],
  'SP-06':['method path','parameters success failure'],
  'SP-07':['requirement criterion','stableId test'],
  'SP-08':['clause wording','revision crossReference'],
  'SP-09':['conditions decision','combinations'],
  'SP-10':['scenario examples','boundaries'],
  'SP-11':['motivation options','tradeoff choice revisit'],
  'SP-12':['channel direction message','correlation redelivery delivery'],
  'SP-13':['sourceField destination field','transform invalid'],
  'SP-14':['alert procedure','owner window threshold stop'],
  'SP-15':['unit stages','percent promote halt rollback'],
  'SP-16':['events analysisUnit','denominator dedup exclude period']
}
const attributes=new Set(Object.values(signals).flatMap(row=>row.join(' ').split(' ')))
const valid=(key,value)=>{
  if(typeof value!=='string'||!value.trim()||/^(?:unknown|tbd|na|n\/a|待確認|未知|無資料|不明|[?？-]+)$/i.test(value.trim()))return false
  if(key==='method')return /^(?:GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)$/i.test(value)
  if(key==='path')return /^\/(?!\/)[^\s?#]*$/.test(value)
  return true
}
export function supportedTopics(writing=[],acceptance=[]){
  validateWriting({writing,acceptance},new Set(),isId)
  return [...new Set(writing.map(t=>formats[t.type][0]))]
}
function corroborates(f,g,core){
  if(!f.hash||!g.hash||f.hash===g.hash||f.source===g.source||f.type!=='current'||g.type!=='current')return false
  if(!f.independent||!g.independent||f.independent===g.independent)return false
  return (f.subject&&f.subject===g.subject&&f.value===g.value&&f.when===g.when)||
    core.some(k=>valid(k,f.attributes?.[k])&&f.attributes[k]===g.attributes?.[k])
}
function evaluate(id,{facts,conflicts},{action,topics}){
  const [core,extra]=signals[id].map(x=>x.split(' '))
  const topic=primary(id),required=[...core,...extra]
  const has=(f,k)=>valid(k,f.attributes?.[k])
  const active=facts.filter(f=>f.type!=='unknown'&&required.some(k=>has(f,k)))
  const missing=required.filter(k=>!active.some(f=>has(f,k)))
  const eligible=core.every(k=>!missing.includes(k))
  const disputed=active.some(f=>conflicts.flat().includes(f.id))
  const reasons=[]
  if(!eligible)reasons.push('缺必要依據')
  if(action.exclude?.includes(id))reasons.push('使用者排除')
  if(topic&&!topics.includes(id))reasons.push('缺少可驗證的專題資料')
  if(disputed)reasons.push('現況依據衝突')
  const M=eligible?1+Number(!missing.length):0
  const C=Number(eligible&&!disputed&&active.some(f=>active.some(g=>corroborates(f,g,core))))
  const B=Number(eligible&&active.some(f=>f.counterexample&&['input','when','then'].every(k=>valid(k,f.counterexample[k]))))
  const F=Number(action.priority===id)
  const score=4*F+2*M+C+B
  return {id,title:layouts[id][0],purpose:layouts[id][1],topic:topic||null,eligible:!reasons.length,
    F,M,C,B,score,missing,reasons,evidence:active.map(f=>f.id).sort()}
}
export function rank(bound,{action={},previous,topics=[],extras=[]}={}){
  const {facts}=bound
  for(const f of facts)for(const key of Object.keys(f.attributes||{}))ensure(attributes.has(key),'Unknown attribute '+key+' on '+f.id)
  const rows=Object.keys(signals).sort().map(id=>evaluate(id,bound,{action,topics}))
  const allowed=rows.filter(r=>r.eligible&&r.score>=4).sort((a,b)=>b.score-a.score||b.M-a.M||b.C-a.C||
    Number(b.id===previous)-Number(a.id===previous)||a.id.localeCompare(b.id))
  const explicit=rows.find(r=>r.id===action.preferred)
  const fallback=rows.find(r=>r.id==='SP-07')
  const hasEvidence=facts.some(f=>f.type!=='unknown')
  const first=explicit?.eligible?explicit:explicit?undefined:allowed[0]
  const selected=first||(!action.exclude?.includes('SP-07')&&hasEvidence?fallback:undefined)
  const mode=!selected?'clarify':first===explicit&&first?'explicit':!first?'fallback':'ranked'
  const decisions=[]
  if(explicit&&!explicit.eligible)decisions.push(explicit.id+' 暫無相容依據，保留偏好待確認')
  if(mode==='fallback')decisions.push('證據不足，採通用閱讀順序')
  if(mode==='clarify')decisions.push('沒有可用的必要依據或通用版型已排除')
  const tied=allowed.filter(r=>r.id!==first?.id&&r.score===first?.score).map(r=>r.id)
  if(mode==='ranked'&&tied.length)decisions.push('同分依證據種類、獨立印證、合格舊版型、編號排序')
  if(mode==='explicit')decisions.push('採用明示的相容版型')
  publicData(extras)
  ensure(Array.isArray(extras)&&extras.length<=16,'Supply at most one additional question per layout')
  const questions=new Set(),secondary=[],uses=[]
  for(const e of extras){
    fields(e,'layout question requirements acceptance','extra reading task')
    ensure(Object.hasOwn(signals,e.layout),'Invalid supplemental layout')
    text(e.question,'Additional question',300)
    for(const group of [e.requirements,e.acceptance])ensure(Array.isArray(group)&&group.length>0&&group.every(isId),'Supplement needs rule and acceptance links')
  }
  const covered=new Set()
  for(const row of allowed){
    if(row.id===selected?.id||secondary.length===2)continue
    const task=extras.find(x=>x.layout===row.id)
    if(!task||questions.has(task.question)||!task.acceptance.some(k=>!covered.has(k)))continue
    questions.add(task.question)
    for(const k of task.acceptance)covered.add(k)
    secondary.push(row.id)
    uses.push(task)
  }
  for(const row of rows){
    row.role=row.id===selected?.id?'primary':secondary.includes(row.id)?'secondary':'excluded'
    if(row.role==='excluded'&&!row.reasons.length)row.reasons.push(row.score<4?'未達四分':'已有主版或沒有額外閱讀任務')
  }
  return {version:1,mode,primary:selected?.id||null,secondary,uses,tied,decisions,
    order:allowed.map(r=>r.id),rows,patterns:rows.filter(r=>r.role!=='excluded').map(r=>({id:r.id,purpose:r.purpose,topic:r.topic}))}
}

export function select(scope,brief,previous){
  const bound=bindFacts(scope,brief.facts)
  const selection=rank(bound,{action:scope.action,previous,extras:brief.extras,
    topics:supportedTopics(brief.writing,brief.rules?.flatMap(r=>r.checks)||brief.acceptance)})
  return {...selection,input:scope.input,factsHash:digest(bound)}
}
