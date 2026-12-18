import {ensure,digest,validateSpec} from './spec-model.mjs'
import {structuralChecks} from './auto-spec-crosscheck.mjs'
import {publicData} from './auto-spec-scope.mjs'

const same=(a,b)=>a===b||(a!==undefined&&b!==undefined&&digest(a)===digest(b))
const find=(rows,id)=>rows?.find(r=>r.id===id)
const key=(x,i)=>x?.id||x?.code||x?.name||String(i+1)
const summary=v=>v===undefined?null:typeof v==='string'?v.slice(0,400):typeof v==='object'&&v!==null?digest(v):v
export function problem(code,target,expected,actual,evidence=[],level='blocking'){
  return {code,target,expected:summary(expected),actual:summary(actual),evidence,level}
}
// Compare a second read of the candidate to a snapshot compiled before the first build.
// Paths use stable object keys for readers and numeric offsets only inside the repair engine.
export function differences(expected,actual){
  const issues=[]
  const visit=(a,b,label,path)=>{
    if(same(a,b))return
    if(Array.isArray(a)&&Array.isArray(b)&&a.length===b.length){
      for(const [i,v] of a.entries())visit(v,b[i],label+'/'+key(v,i),[...path,i])
      return
    }
    if(a&&b&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){
      for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
        const name=k==='branch'&&a[k]?.id?a[k].id:k
        visit(a[k],b[k],label?label+'/'+name:name,[...path,k])
      }
      return
    }
    const code=label.includes('/sequence/')?'message-order':label.includes('/process/')?'process-mismatch':
      label.startsWith('api/')?'operation-mismatch':label.startsWith('acceptance/')?'acceptance-mismatch':
        label.includes('/steps/')?'transition-mismatch':'source-mismatch'
    issues.push({...problem(code,label,a,b),path})
  }
  visit(expected,actual,'',[])
  return issues
}
export function audit(job,doc){
  const {doc:expected,bound,trace,selection,scope}=job
  publicData(doc)
  ensure(digest(expected)===trace.source,'Independent baseline changed')
  const issues=differences(expected,doc),counts={}
  const add=(...args)=>issues.push(problem(...args))
  function check(category,pass,code,target,wanted,actual,evidence=[]){
    const group=counts[category]??={covered:0,applicable:0}
    group.applicable++
    if(pass)group.covered++
    else add(code,target,wanted,actual,evidence)
  }
  try{validateSpec(doc)}catch(error){
    add('schema','data/spec.json','valid version 1',error.message)
    return {issues,counts}
  }
  const byRule=id=>trace.links.filter(l=>l.rule===id).map(l=>l.check)
  for(const error of issues){
    const link=trace.views.find(x=>error.target.includes('/'+x.flow+'/')&&
      [x.node,x.branch].some(n=>n&&error.target.includes('/'+n+'/')))
    if(link){
      const mapping=trace.links.find(l=>l.check===link.check)
      error.evidence=[mapping.rule,mapping.check,...mapping.facts]
    }
  }
  for(const row of trace.items){
    const linked=row.rules.length>0&&row.checks.length>0&&row.rules.every(id=>find(doc.requirements,id))&&
      row.checks.every(id=>find(doc.acceptance,id)?.requirements.some(r=>row.rules.includes(r)))
    check('facts',linked,'fact-uncovered',row.id,'rule and observable check',row.checks)
    const fact=find(bound.facts,row.id)
    if(fact.type==='unknown')add('unknown',row.id,'confirmed source',fact.question)
    if(fact.effect&&row.checks.length===1){
      const a=find(doc.acceptance,row.checks[0])
      check('effects',a?.then===fact.effect,'fact-effect',row.id,fact.effect,a?.then,row.checks)
    }
    for(const k of ['retain','action'])if(fact[k]){
      const texts=row.checks.map(id=>find(doc.acceptance,id)).filter(Boolean).flatMap(a=>[a.given,a.when,a.then])
      check('effects',texts.some(v=>v.includes(fact[k])),'fact-'+k,row.id,fact[k],'not explicit',row.checks)
    }
  }
  for(const row of trace.findings){
    if(row.outside)continue
    const target=row.source+'#L'+row.line
    const covered=row.facts.some(id=>trace.items.some(item=>item.id===id&&item.checks.some(k=>find(doc.acceptance,k))))
    check('observations',covered,'unexamined-'+row.kind,target,'traced evidence',row.facts,row.facts)
    if(row.kind==='http'||row.kind==='caller'){
      const operation=doc.api.find(a=>a.path===row.path&&(!row.method||row.method===a.method))
      check('observations',!!operation,'route-missing',target,[row.method,row.path].filter(Boolean).join(' '),null,row.facts)
    }
    if(['unresolved-request','dynamic-route','dynamic','long-line'].includes(row.kind)){
      const resolved=row.facts.some(id=>{
        const f=find(bound.facts,id)
        return f?.type==='current'&&f.symbol&&f.end&&(row.kind!=='unresolved-request'||
          doc.api.some(a=>a.path===f.attributes?.path&&a.method===f.attributes?.method))
      })
      check('observations',resolved,'unresolved-source',target,'trace the dynamic source and identify its symbol',row.kind,row.facts)
    }
  }
  for(const ids of bound.conflicts)add('conflicting-facts',ids.join('/'),'one supported outcome','different outcomes',ids)
  for(const issue of scope.issues)add('incomplete-scan',issue,'all relevant files read','skipped')
  for(const q of doc.questions)add('open-question','questions','confirmed',q)
  if(selection.mode==='fallback')add('low-evidence',selection.primary,'eligible layout',selection.mode)
  for(const omitted of trace.omitted)add('prior-item-missing',omitted,'preserve prior coverage',null)
  for(const r of expected.requirements){
    const actual=find(doc.requirements,r.id)
    check('rules',!!actual&&byRule(r.id).every(id=>find(doc.acceptance,id)?.requirements.includes(r.id)),
      'rule-uncovered',r.id,'all traced checks',actual?.title,byRule(r.id))
    if(r.screen)check('regions',actual?.region&&find(doc.screens,r.screen)?.regions[actual.region-1],
      'missing-region',r.id,r.screen,actual?.region)
  }
  for(const a of expected.acceptance){
    const actual=find(doc.acceptance,a.id)
    check('acceptance',actual&&!actual.notApplicable&&same(actual,a),'check-changed',a.id,a.then,actual?.then,a.requirements)
  }
  for(const screen of expected.screens)check('screens',find(doc.screens,screen.id)?.regions?.length&&
    doc.requirements.some(r=>r.screen===screen.id&&r.region),'unlinked-screen',screen.id,'region → requirement → check',null)
  for(const row of trace.styles||[]){
    const detail=find(doc.screens,row.screen)?.detail
    check('styles',row.covered&&detail===find(expected.screens,row.screen)?.detail,
      'style-review',row.screen,'Trace literal styles and record unsupported declarations as a current visual fact',
      {source:row.source,lines:row.lines},row.facts)
  }
  for(const api of expected.api){
    const actual=find(doc.api,api.id)
    check('operations',actual?.contract&&actual.path===api.path&&actual.method===api.method&&
      doc.acceptance.some(a=>a.api===api.id&&!a.error),'unverified-operation',api.id,api.method+' '+api.path,actual?.path)
    const evidence=bound.facts.filter(f=>f.type==='current'&&f.attributes?.path===api.path&&f.attributes?.method?.toUpperCase()===api.method)
    check('operations',evidence.some(f=>['guide','service','contract'].includes(f.kind)),'server-unknown',api.id,'independent service definition',null)
    for(const failure of api.contract?.failures||[]){
      const key=api.id+'/'+failure.code
      const matches=doc.acceptance.filter(a=>a.api===api.id&&a.error===failure.code)
      const actualFailure=actual?.contract?.failures.find(f=>f.code===failure.code)
      check('exceptions',matches.length&&same(actualFailure,failure),'error-binding',key,failure.status,actualFailure?.status,matches.map(a=>a.id))
      check('exceptions',matches.some(a=>a.then===failure.recover)&&doc.flows.some(f=>f.steps.some(s=>s.api===api.id&&s.error===failure.code)),
        'recovery-mismatch',key,failure.recover,matches[0]?.then,matches.map(a=>a.id))
    }
  }
  const categories={api:doc.api.length,screens:doc.screens.length,process:doc.flows.some(f=>f.process),
    state:doc.flows.some(f=>f.diagram),sequence:doc.flows.some(f=>f.sequence)}
  for(const [kind,present] of Object.entries(categories)){
    const excluded=trace.limits.find(x=>!x.flow&&x.kind===kind)
    const signal=kind==='api'&&trace.findings.some(r=>!r.outside&&['http','caller','unresolved-request'].includes(r.kind))||
      kind==='sequence'&&!!(expected.api.length||expected.writing?.some(w=>w.type==='event'))||
      ['state','process'].includes(kind)&&!!expected.flows.length
    if(excluded&&!present&&!signal)continue
    check('applicability',!excluded&&!!present,'applicability',kind,'required view or supported reason',excluded?'inconsistent exclusion':!!present)
  }
  for(const flow of expected.flows){
    const candidate=find(doc.flows,flow.id)
    for(const [k,prop] of [['process','process'],['state','diagram'],['sequence','sequence']]){
      if(k==='sequence'&&!flow.sequence&&trace.limits.some(r=>r.kind==='sequence'&&(!r.flow||r.flow===flow.id)))continue
      check('diagrams',flow[prop]&&same(candidate?.[prop],flow[prop]),'missing-or-changed-view',flow.id+'/'+k,'matches traced transitions',candidate?.[prop])
    }
    check('transitions',same(candidate?.steps,flow.steps),'transitions-changed',flow.id,'all actions and results',candidate?.steps?.length)
  }
  for(const link of trace.views){
    const f=find(doc.flows,link.flow),a=find(doc.acceptance,link.check)
    const node=f?.process?.find(n=>n.id===link.node)
    const actual=link.branch?node?.branch:node
    const transition=f?.steps[link.step-1]
    check('transitions',a&&actual?.refs.includes(a.id)&&transition?.api===a.api&&transition?.error===a.error&&
      transition?.requirements?.some(r=>a.requirements.includes(r)),'cross-view',link.flow+'/'+(link.branch||link.node),link.check,actual?.refs,[link.check])
  }
  structuralChecks(job,doc,check)
  for(const t of trace.topics)check('topics',same(find(doc.writing,t.id),find(expected.writing,t.id)),'topic',t.id,t.layout,null,t.checks)
  return {issues,counts,notApplicable:trace.limits.map(({label,...limit})=>limit)}
}
