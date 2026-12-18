import {join} from 'node:path'
import {validateSpec,digest,json,ensure} from './spec-model.mjs'
import {createProject,checkProject} from './spec-project.mjs'
import {readJSON,writeNew,stat} from './spec-io.mjs'
import {reopen,envelope} from './auto-spec-work.mjs'
import {audit,differences} from './auto-spec-audit.mjs'
import {publicData} from './auto-spec-scope.mjs'
import {compose} from './auto-spec-author.mjs'
import {verify} from './auto-spec-verify.mjs'
import {rounds,budget} from './auto-spec-rounds.mjs'

// A single positive, independently located effect may correct an authored outcome.
// Never synthesize new observations, resolve conflicts, or learn from a failed candidate.
export function reference(job){
  if(job.bound.conflicts.length)return job
  const brief=structuredClone(job.brief)
  const confirmed=new Map()
  for(const row of job.trace.items){
    const fact=job.bound.facts.find(f=>f.id===row.id)
    if(fact.type!=='current'||!fact.effect||row.checks.length!==1)continue
    const id=row.checks[0]
    if(!confirmed.has(id))confirmed.set(id,new Set())
    confirmed.get(id).add(fact.effect)
  }
  for(const [id,values] of confirmed){
    if(values.size!==1)continue
    const [effect]=values
    for(const rule of brief.rules)for(const a of rule.checks)if(a.id===id)a.then=effect
    for(const j of brief.journeys||[])for(const move of j.moves){
      if(move.check===id&&move.branch&&!move.recoveryOf)move.effect=effect
    }
  }
  const previous=job.before.data
  const result=compose(job.scope,brief,previous?.id===brief.id?previous:undefined)
  return {...job,...result,reviewSource:job.trace.source}
}
function allowed(change){
  const [collection,,key]=change.path
  if(collection==='flows')return ['process','steps','sequence','diagram'].includes(key)
  if(collection==='api')return key==='contract'
  if(collection==='acceptance')return ['api','error','then','requirements'].includes(key)
  if(collection==='requirements')return ['screen','region','milestone'].includes(key)
  return false
}
function patch(doc,expected,changes){
  const copy=structuredClone(doc)
  for(const {path} of changes){
    let target=copy,value=expected
    for(const segment of path.slice(0,-1)){
      ensure(Object.hasOwn(target,segment)&&Object.hasOwn(value,segment),'Unresolvable change')
      target=target[segment];value=value[segment]
    }
    const key=path.at(-1)
    ensure(Object.hasOwn(value,key),'Do not delete authored fields')
    target[key]=structuredClone(value[key])
  }
  return validateSpec(copy)
}
const steps=job=>({browser:job.browser!==false,review:job.review})
export async function repair(job){
  const truth=reference(job),ledger=await budget(job)
  const source=await readJSON(join(job.candidate,'data/spec.json'))
  publicData(source)
  const drift=differences(truth.doc,source)
  let initial=job.candidate
  if(digest(source)!==digest(job.doc)){
    // Preserve all original bytes. Never execute hand-edited generated HTML.
    initial=join(job.work,'inspection')
    await createProject(initial,source)
  }else await checkProject(initial)
  const start={folder:initial,doc:source,report:await verify(truth,initial,steps(job))}
  if(!await stat(join(job.work,'review.json')))await writeNew(job.work,{'review.json':json(start.report)})
  const result=await rounds(start,ledger,async current=>{
    if(truth.bound.conflicts.length||job.review?.checks.some(c=>c.verdict!=='match')||
      current.report.issues.some(v=>v.code==='path-review'))return
    const changes=differences(truth.doc,current.doc).filter(allowed)
    if(!changes.length)return
    return {signature:digest(changes),targets:changes.map(c=>c.target),changes}
  },async (current,plan,index)=>{
    const doc=patch(current.doc,truth.doc,plan.changes)
    const local=audit(truth,doc)
    ensure(!local.issues.some(i=>plan.targets.includes(i.target)),'Targeted recheck failed')
    const folder=join(job.work,'candidate-'+index)
    await createProject(folder,doc)
    const report=await verify(truth,folder,steps(job))
    await writeNew(job.work,{['review-'+index+'.json']:json(report)})
    return {doc,report,folder}
  })
  const {best,reason,attempts,used,remaining}=result
  const summary=envelope(job.session,{reason,attempts,used,remaining,initial:digest(source),source:best.report.source,
    changes:drift.map(({target,actual,expected})=>({target,actual,expected})),blocking:best.report.blocking,
    unverified:best.report.unverified,quality:best.report.status,product:best.report.product})
  await writeNew(job.work,{'repairs.json':json(summary)})
  return {job:truth,best,summary}
}
export async function correct(args){
  const {job,best,summary}=await repair(await reopen(...args))
  return {...summary,work:job.work,index:join(best.folder,'index.html'),applied:false}
}
