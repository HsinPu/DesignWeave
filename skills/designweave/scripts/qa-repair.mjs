import {join} from 'node:path'
import {ensure,digest,text,sha} from './spec-model.mjs'
import {snapshot,separate} from './qa-plan.mjs'
import {measure,allowance} from './qa-run.mjs'
import {compare} from './qa-decision.mjs'
import {source} from './redesign-core.mjs'
import {contrast} from './color-core.mjs'
import {append,attempts,charge,copyInputs,mutable,mutate,note,resultFor,summary,usage} from './qa-session.mjs'

export function changed(plan,original,current){
  const names=Object.keys(original).filter(f=>original[f]!==current[f])
  ensure(names.length,'No changed inputs')
  const allowed=plan.mode==='preview'?plan.check.files:plan.writable
  for(const f of names){
    if(plan.build&&Object.values(plan.build).includes(f))continue
    ensure(allowed?.includes(source(f)),'Outside change scope: '+f)
  }
  return names
}
export function cssCorrection(plan,previous,file){
  ensure(plan.writable?.includes(file)&&/\.(?:css|html?)$/i.test(file)&&
    plan.check.files?.includes(file),'Auto repair requires one authorized static CSS or HTML input')
  const decision=previous.decision
  const records=previous.run.records
  const actions=new Set()
  let rule
  for(const issue of decision.findings.filter(i=>i.status==='failed')){
    const record=records.find(r=>r.point.id===issue.point)
    const {target,actual}=issue
    if(rule&&rule!==issue.rule)continue
    if(issue.rule==='COL-01'&&issue.why==='contrast'&&!plan.design?.locked?.length&&
      (plan.themes||['light']).length===1&&actual.bg.every(Number.isInteger)){
      const background='#'+actual.bg.map(n=>n.toString(16).padStart(2,'0')).join('')
      const color=contrast('#000000',background)>contrast('#ffffff',background)?'#000000':'#fff'
      actions.add(target+' { color: '+color+'; }')
    }else if(issue.rule==='TAP-01'&&issue.why==='target-spacing'&&plan.mode!=='recolor'){
      actions.add(target+' { min-width: 24px; min-height: 24px; }')
    }else if(issue.rule==='GAP-01'&&plan.mode!=='recolor'){
      const group=record.facts.items.find(i=>i.target===target)?.group
      if(!group)continue
      actions.add(group+' { gap: '+plan.design.gap+'px; }')
    }else continue
    rule=issue.rule
  }
  if(!actions.size)return null
  ensure(actions.size<=40&&[...actions].every(s=>!s.includes('</')&&!s.includes('@')&&
    (s.match(/{/g)||[]).length===1&&(s.match(/}/g)||[]).length===1),'Review complex selectors manually')
  return {rule,css:[...actions].join('\n')}
}
export function improve(before,after){
  const counts=d=>[0,1,2].map(n=>d.findings.filter(i=>i.level==='P'+n&&i.status==='failed').length)
    .concat([d.applicable-d.covered,-(d.score??-1)])
  const a=counts(before),b=counts(after)
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return b[i]<a[i]
  return false
}
export function regression(before,after){
  // A candidate cannot erase an applicable check by removing all text or controls.
  return compare(before,after).some(c=>
    c.old!=='excluded'&&c.status==='excluded'||
    c.old==='passed'&&c.status!=='passed'&&
      (c.rule==='REG-02'||after.blocks.some(i=>i.point===c.point&&i.rule===c.rule)))
}
async function existing(ctx,verifyOriginal=true){
  const items=attempts(ctx)
  ensure(items[0]?.name==='baseline'&&(ctx.plan.check.origin||items[1]?.name==='control'),'Complete the baseline and unchanged replay first')
  const records=[]
  for(const item of items)records.push(await resultFor(ctx,item,{verifySource:item.name!=='baseline'||verifyOriginal}))
  ensure(records[0].run.inputs.source===ctx.meta.source,'Original source changed')
  return records
}
export async function choices(ctx,verifyOriginal=true){
  const all=await existing(ctx,verifyOriginal)
  const baseline=all[0]
  const reviewed=baseline.decision.cells.every(c=>c.rule!=='VIS-01'||['passed','failed'].includes(c.status))
  function registered(item){
    if(!ctx.meta.automatic)return item.name.startsWith('round-')
    const a=ctx.events.findLast(e=>e.kind==='assessment'&&e.direction===item.direction)
    return !!(a?.qualified&&a.name===item.name&&a.receipt===item.receipt)
  }
  const eligible=all.filter(v=>reviewed&&registered(v.item)&&v.decision.exit===0&&
    !regression(baseline.decision,v.decision)&&v.run.inputs.baseline===baseline.run.receipt.id)
  eligible.sort((a,b)=>b.decision.coverage-a.decision.coverage||b.decision.score-a.decision.score||
    a.item.changed.length-b.item.changed.length||String(a.item.direction||a.item.name).localeCompare(b.item.direction||b.item.name))
  return {all,eligible,baseline}
}
async function stop(ctx,reason){
  await append(ctx,{kind:'stop',reason})
  return summary(ctx)
}
async function one(ctx,{candidate,origin,file,reason}){
  mutable(ctx)
  const {plan}=ctx
  const all=await existing(ctx),base=all[0],previous=all.at(-1)
  const auto=!!file
  ensure(auto!==!!candidate,'Choose either a proposal or automatic CSS correction')
  if(plan.check.origin)ensure(!auto&&origin&&origin!==base.run.inputs.origin,'Supply a distinct local compiled build')
  else ensure(!origin,'Static candidates have no origin')
  const {rounds}=usage(ctx)
  if(rounds>=ctx.limits.rounds)return stop(ctx,'round-limit')
  const name='round-'+(rounds+1)
  const root=join(ctx.dir,name,'site'),out=join(ctx.dir,name,'qa')
  let sourceData,correction
  if(auto){
    if(previous.decision.score===100)return stop(ctx,'nothing-to-repair')
    if(previous.decision.findings.some(i=>i.level==='P0'&&i.status==='failed'))return stop(ctx,'functional-review-required')
    correction=cssCorrection(plan,previous,file)
    if(!correction)return stop(ctx,'manual-review-required')
    reason='Adjust '+correction.rule+' in '+file
  }else{
    text(reason,'repair reason',400)
    separate(ctx.root,candidate)
    separate(ctx.dir,candidate)
  }
  const token=await charge(ctx,name,{rounds:1,screens:allowance(plan)})
  try{
    sourceData=await snapshot(plan,auto?previous.root:candidate)
    if(correction){
      const old=sourceData.assets.get(file)
      const content=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(old)
      const block='\n/* DesignWeave '+correction.rule+' */\n'+correction.css+'\n'
      const next=Buffer.from(/\.css$/i.test(file)?content+block:content.replace(/<\/head\s*>/i,m=>'<style>'+block+'</style>\n'+m))
      ensure(!old.equals(next),'Use a stylesheet or a document with an explicit head')
      sourceData.assets.set(file,next)
      sourceData.hashes[file]=sha(next)
    }
    const hash=digest(sourceData.hashes)
    if(all.some(v=>v.item.source===hash)||ctx.events.some(e=>e.kind==='candidate'&&e.source===hash))
      return stop(ctx,'repeated-content')
    const files=changed(plan,base.run.inputs.hashes,sourceData.hashes)
    await append(ctx,{kind:'candidate',id:token.id,name,source:hash,reason,changed:files})
    await copyInputs(root,sourceData.assets)
    const measured=await measure(plan,{root,out,driverRoot:ctx.driverRoot,origin,baseline:base.run.out,deadline:usage(ctx).deadline})
    ensure(measured.inputs.source===hash,'Candidate changed during inspection')
    const item=await note(ctx,measured,name,{reason,changed:files,op:token.id})
    const assessed=await resultFor(ctx,item,{verifySource:true})
    const d=assessed.decision
    const better=improve(previous.decision,d)
    await append(ctx,{kind:'outcome',name,better,status:d.status,score:d.score})
    if(regression(base.decision,d)||regression(previous.decision,d))return stop(ctx,'new-blocking-regression')
    if(d.cells.some(c=>c.rule==='REG-02'&&c.status!=='passed'))return stop(ctx,'protected-state')
    if(usage(ctx).expired)return stop(ctx,'time-limit')
    const outcomes=ctx.events.filter(e=>e.kind==='outcome')
    if(outcomes.length>=2&&outcomes.slice(-2).every(e=>!e.better&&e.status!=='passed'))return stop(ctx,'two-rounds-without-progress')
    return {...summary(ctx),status:d.status,score:d.score,exit:d.exit}
  }catch(e){
    await append(ctx,{kind:'aborted',id:token.id,name,reason:'round-failed'})
    throw e
  }
}
export async function repair(dir,options){
  return mutate(dir,options,async ctx=>{
    let result
    do{
      result=await one(ctx,options)
    }while(options.file&&!result.stop&&result.exit===1)
    return result
  })
}
export async function selectRound(dir,options,name){
  return mutate(dir,options,async ctx=>{
    mutable(ctx)
    ensure(!usage(ctx).expired,'Expired session')
    const {eligible,baseline}=await choices(ctx)
    const entry=name==='best'?eligible[0]:eligible.find(e=>e.item.name===name)
    ensure(entry,'Select only a fully verified copy')
    const {run,item,decision}=entry
    const files=changed(ctx.plan,baseline.run.inputs.hashes,run.inputs.hashes)
    const row=await append(ctx,{kind:'selection',name:item.name,receipt:run.receipt.id,source:run.inputs.source,
      plan:run.inputs.plan,files,decision:digest(decision),delegated:name==='best'})
    return {approval:row.hash,name:row.name,files,score:decision.score,mode:ctx.plan.mode}
  })
}
