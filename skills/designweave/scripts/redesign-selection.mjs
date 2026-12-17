import {join} from 'node:path'
import {digest,emptySpec,ensure,fields,json,text,validateSpec} from './spec-model.mjs'
import {readJSON,stat,writeNew} from './spec-io.mjs'
import {createProject,checkProject,openProject} from './spec-project.mjs'
import {one,words} from './redesign-core.mjs'
import {record,save,trace,planHash} from './redesign-contract.mjs'
import {based,original} from './redesign-evidence.mjs'
import {loadChoice} from './redesign-proposals.mjs'
import {scheduleFor} from './redesign-batches.mjs'

function validateDecision(ctx,d){
  fields(d,'schemaVersion proposal hash choice by reason rules questions batches scope exceptions visual','selection')
  ensure(d.visual===undefined||typeof d.visual==='boolean','visual must be a boolean')
  ensure(d.schemaVersion===1&&d.proposal===ctx.proposals.id&&d.hash===ctx.proposals.hash&&d.choice===ctx.option.design.id,
    'The decision must match the reviewed proposal and hash')
  one(d.by,ctx.policy.chooser==='assistant'?['assistant','user']:['user'],'decision authority')
  text(d.reason,'reason',500)
  words(d.rules,'rules',{max:25})
  if(d.questions!==undefined)words(d.questions,'questions',{max:30,min:0})
}
function short(title){
  return title.length<=180?title:title.slice(0,175)+'…'
}
export function specification(ctx,d,batches){
  const {brief,option:{design},proposals}=ctx
  const s=emptySpec({id:brief.id,title:design.name+' · 既有網站重構',layout:'SP-07'})
  s.summary=brief.goal+'　'+design.approach
  s.phase='review'
  s.audience=[...brief.roles]
  s.goals=[brief.goal,...d.rules]
  s.exclusions=[...brief.preserve.map(p=>'不可改變　'+p),'未列入本次範圍的檔案','正式資料寫入與部署']
  s.questions=d.questions||[]
  s.architecture=[
    {title:'方案 '+d.choice+' · '+design.name,detail:d.reason+'　取捨　'+design.tradeoff},
    {title:'執行環境與回復',detail:brief.environment+'　'+brief.recovery},
    {title:'設計方向來源',detail:proposals.id+' · '+proposals.hash},
    ...proposals.findings.map(f=>({title:short(f.target),detail:[f.problem,f.basis,f.measure].join('　')}))]
  s.milestones=batches.map(b=>({id:'BATCH-'+b.id,title:b.title,status:'planned'}))
  for(const f of ctx.flows){
    const ids=trace(f)
    s.screens.push({id:ids.UI,title:f.route,detail:[f.role,f.data,f.theme].join(' / '),regions:[]})
    s.flows.push({id:ids.FLOW,title:short(f.when),steps:[{from:f.given,event:f.when,to:f.then}]})
    const batch=batches.find(b=>b.flows.includes(f.id))
    s.requirements.push({id:ids.FR,title:short(f.when),screen:ids.UI,milestone:'BATCH-'+batch.id,
      priority:f.priority,rule:f.then+'　允許調整　'+f.allow+'　應攔下　'+f.avoid,
      basis:ids.FLOW+' · '+f.route+(f.manual?'　人工核對　'+f.manual:'')})
    const test={id:ids.AC,requirements:[ids.FR],given:f.given,when:f.when,then:f.then}
    if(f.test)test.test=f.test
    if(f.exclude)test.notApplicable=f.exclude
    s.acceptance.push(test)
  }
  if(design.references)s.references=design.references
  if(design.flagships)s.flagships=design.flagships
  if(design.palette)s.palette=design.palette
  s.changes=[{version:s.version,note:'建立重構驗收條件。預覽檢查另存，實作需重新驗證。'}]
  return validateSpec(s)
}

export async function select(ctx,d){
  ctx=await loadChoice(await based(ctx),d.proposal,d.choice)
  await original(ctx)
  validateDecision(ctx,d)
  const {batches,coverage}=scheduleFor(ctx,d)
  const doc=specification(ctx,d,batches)
  for(const file of ['selection.json','spec','checks.json','batches.json'])
    ensure(!await stat(join(ctx.dir,file)),'Selection is frozen. Use a new run after revising a decision.')
  const spec=await createProject(join(ctx.dir,'spec'),doc)
  await writeNew(ctx.dir,{'checks.json':json(ctx.plan)})
  const schedule=await save(ctx,'batches.json',{proposal:ctx.proposals.hash,choice:d.choice,batches,coverage})
  const selection=await save(ctx,'selection.json',{at:new Date().toISOString(),decision:d,
    spec:digest(doc),schedule:schedule.hash,checks:ctx.guard.plan})
  return {hash:selection.hash,choice:d.choice,mode:ctx.policy.mode,batches:batches.map(b=>b.id),spec}
}

export async function selected(ctx,options={}){
  ctx=await based(ctx,options)
  const selection=await record(ctx,'selection.json')
  const d=selection.decision
  ctx=await loadChoice(ctx,d.proposal,d.choice,options)
  validateDecision(ctx,d)
  const schedule=await record(ctx,'batches.json')
  const checks=join(ctx.dir,'checks.json')
  const verified=scheduleFor(ctx,d)
  ensure(digest(schedule.batches)===digest(verified.batches)&&(!schedule.coverage||
    digest(schedule.coverage)===digest(verified.coverage)),'Changed batch scope')
  ensure(schedule.hash===selection.schedule&&schedule.proposal===d.hash&&schedule.choice===d.choice&&
    planHash(await readJSON(checks))===selection.checks&&selection.checks===ctx.guard.plan,'Changed schedule or checks')
  const specDir=join(ctx.dir,'spec')
  const {data}=await openProject(specDir)
  ensure(digest(data)===selection.spec&&digest(specification(ctx,d,schedule.batches))===selection.spec,
    'The specification no longer matches the decision')
  if(!options.tolerant)await checkProject(specDir)
  return {...ctx,selection,batches:schedule.batches,coverage:verified.coverage,specDir,checks}
}
