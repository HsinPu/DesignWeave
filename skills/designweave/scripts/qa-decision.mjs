import {digest,ensure} from './spec-model.mjs'
import {weights,rules,rulesVersion} from './qa-rules.mjs'
import {matrix} from './qa-plan.mjs'
import {visualRows} from './qa-review.mjs'

const states=['passed','failed','pending','unverified','stale','excluded']
const valid=s=>s==='passed'||s==='failed'
export function score(cells,{minimum,missing=[]}={}){
  const counts=Object.fromEntries(states.map(k=>[k,0])),categories={}
  const ids=new Set(),blocks=[]
  for(const c of cells){
    const id=c.point+'|'+c.rule
    ensure(!ids.has(id)&&Object.hasOwn(rules,c.rule)&&states.includes(c.status),'Unknown or duplicate result')
    ids.add(id)
    counts[c.status]++
    const {category,level}=rules[c.rule]
    if(c.status==='excluded'){
      ensure(c.reason&&c.reference,'Exclusion needs a reason and a reference')
      continue
    }
    const row=categories[category]??={weight:weights[category],passed:0,failed:0,total:0}
    row.total++
    if(valid(c.status))row[c.status]++
    if(c.status==='failed'&&level!=='P2')blocks.push({point:c.point,rule:c.rule,level})
  }
  const applicable=cells.length-counts.excluded,covered=counts.passed+counts.failed
  const complete=applicable>0&&covered===applicable&&!missing.length
  const groups=Object.values(categories),total=groups.reduce((n,r)=>n+r.weight,0)
  const value=complete?100*groups.reduce((n,r)=>n+r.weight*r.passed/r.total,0)/total:null
  const shortfall=value!==null&&minimum!==undefined&&value<minimum
  const exit=blocks.length||shortfall?1:!complete?2:0
  return {exit,status:['passed','failed','unverified'][exit],blocks,counts,categories,missing,applicable,covered,
    coverage:applicable?covered/applicable:null,score:value,minimum:minimum??null,shortfall}
}

function reduceCell(r,rule,task,external,problems){
  const cell={point:r.point.id,rule}
  const omit=task.omit?.find(o=>o.rule===rule)
  if(omit)return {...cell,status:'excluded',reason:omit.reason,reference:omit.reference}
  const rows=[...r.rows,...external].filter(i=>i.rule===rule)
  const stale=problems.some(p=>p.status==='stale')
  if(problems.length)return {...cell,status:stale?'stale':'unverified',reason:'invalid-evidence'}
  if(rows.some(i=>i.status==='failed'))return {...cell,status:'failed'}
  if(r.gaps.includes('budget'))return {...cell,status:'pending',reason:'budget'}
  if(r.gaps.length||!r.images.length||!rows.length||rows.some(i=>!['passed','excluded'].includes(i.status)))
    return {...cell,status:'unverified',reason:r.gaps[0]||rows.find(i=>i.status==='unverified')?.why||'missing-result'}
  if(rows.every(i=>i.status==='excluded')){
    const reason=rows[0].why
    ensure(['no-active-controls','no-active-text'].includes(reason),'Unsubstantiated exclusion')
    return {...cell,status:'excluded',reason,reference:r.images[0].sha}
  }
  return {...cell,status:'passed'}
}
export function decide(run,pairs=[]){
  const {plan,inputs,records,errors}=run
  const m=matrix(plan)
  ensure(m.id===inputs.plan&&inputs.cells===m.cells,'Invalid measurement plan')
  const indexed=new Map(records.map(r=>[r.point.id,r]))
  ensure(indexed.size===records.length&&records.every(r=>m.points.some(p=>p.id===r.point.id)),'Duplicate or extra point')
  const missing=[...inputs.coverage.missing,...errors]
  const visual=errors.length?[]:visualRows(run,pairs)
  const cells=[],findings=new Map(),advice=[]
  for(const p of m.points){
    const r=indexed.get(p.id)
    if(!r){
      for(const rule of p.checks)cells.push({point:p.id,rule,status:'pending',reason:'missing-point'})
      continue
    }
    ensure(digest(r.point)===digest(p),'Unexpected case, role, size or phase')
    ensure(r.rows.every(row=>p.checks.includes(row.rule)&&states.includes(row.status)),'Unexpected rule result')
    const task=plan.tasks.find(t=>t.id===p.case)
    const additions=visual.filter(v=>v.point===p.id)
    const problems=errors.filter(e=>!e.file.startsWith('images/')||r.images.some(i=>i.file===e.file))
    for(const rule of p.checks){
      const cell=reduceCell(r,rule,task,additions,problems)
      cells.push(cell)
      if(cell.status==='excluded'||cell.status==='passed')continue
      const issues=[...r.rows,...additions].filter(i=>i.rule===rule&&['failed','unverified'].includes(i.status))
      if(!issues.length||problems.length)issues.splice(0,issues.length,{target:'page',why:cell.reason,status:cell.status})
      for(const issue of issues){
        const id=digest([p.id,rule,issue.target,issue.why]).slice(0,20)
        if(findings.has(id))continue
        const {title,level,retest}=rules[rule]
        findings.set(id,{id,point:p.id,rule,title,level,status:issue.status,why:issue.why,target:issue.target,
          rect:issue.rect,actual:issue.actual,expected:issue.expected,retest,source:task.source,
          spec:task.spec||Object.values(r.trace),images:r.images.map(i=>i.id)})
      }
    }
    for(const a of r.advice)advice.push({...a,point:p.id})
  }
  const result=score(cells,{minimum:plan.minimum,missing})
  const priority=m.priority
  const rank=i=>priority.includes(rules[i.rule].category)?0:1
  const issues=[...findings.values()].sort((a,b)=>a.level.localeCompare(b.level)||rank(a)-rank(b))
  return {schemaVersion:1,rulesVersion,plan:m.id,receipt:run.receipt.id,profiles:plan.profiles,priority,
    ...result,cells,findings:issues,visual,advice}
}
export function compare(before,after){
  ensure(before.plan===after.plan&&before.rulesVersion===after.rulesVersion,'Cannot rank unlike QA plans')
  const previous=new Map(before.cells.map(c=>[c.point+'|'+c.rule,c.status]))
  return after.cells.map(c=>{
    const old=previous.get(c.point+'|'+c.rule)
    const change=old===c.status?old==='failed'?'existing':'unchanged':
      old==='failed'&&c.status==='passed'?'fixed':old==='passed'&&c.status==='failed'?'new':'recheck'
    return {...c,old,change}
  })
}
