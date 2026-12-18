// The check list is derived before readback. A check must point at a concrete
// transition in the compiled document. Assistant judgment is still necessary.
import {fields,text,ensure} from './spec-model.mjs'
import {publicData} from './auto-spec-scope.mjs'

const ref=m=>m.flow+'#'+m.step
const hasKey=(value,key)=>key==='enter'?/\benter(?:\s+key)?\b|輸入鍵|回車鍵/i.test(value):
  /\bspace(?:\s*bar)?\b|空白(?:鍵)?/i.test(value)
const coversBoth=s=>/(?:按.{1,36}再按|兩次|兩個方向|來回|兩種狀態|正反向|twice|both directions|in (?:each|either) state)/i.test(s)||
  /(?:展開|開啟|顯示|收合|關閉|隱藏)(?:與|及|和|、|或|及其反向|各|\/)(?:展開|開啟|顯示|收合|關閉|隱藏)/.test(s)

// Only use keyboard hints from cited lines that explicitly describe a toggle.
// Do not infer an action from a component name or a standalone key binding.
export function structuralChecks(job,doc,check){
  const {trace}=job
  for(const hint of trace.findings.filter(h=>!h.outside&&h.kind==='key-toggle')){
    const linked=new Set(trace.links.filter(l=>l.facts.some(id=>hint.facts.includes(id))).map(l=>l.check))
    const local=doc.acceptance.filter(a=>linked.has(a.id))
    for(const key of ['enter','space']){
      const cases=local.filter(a=>hasKey(a.when,key))
      const both=cases.some(a=>coversBoth(a.given+' '+a.when+' '+a.then))
      const pair=cases.some(a=>cases.some(b=>a.given!==b.given&&a.then!==b.then))
      check('keyboard',both||pair,'key-directions',hint.source+'#L'+hint.line+'/'+key,
        'Trace this key from both initial states, including the inverse result',cases.map(a=>a.id),hint.facts)
    }
  }
  const events=(doc.writing||[]).filter(t=>t.type==='event')
  for(const a of events.filter(t=>t.action==='receive'))for(const b of events.filter(t=>t.action==='send')){
    const sameRetry=a.retry.trim()===b.retry.trim()
    const examples=t=>t.deliveries.map(v=>[v.eventId,v.revision,v.result,v.reason])
    const sameExamples=JSON.stringify(examples(a))===JSON.stringify(examples(b))
    check('directions',!sameRetry&&!sameExamples,'event-direction',a.id+'/'+b.id,
      'Identify the responsible party and cite distinct per-direction retry terms and delivery examples',
      {sameRetry,sameExamples},[a.id,b.id])
  }
}

// Give the writer a preview of the actual compiled guards and messages before
// a candidate is frozen. Keep all paths stable when the layout is split.
export function outline(job){
  const {trace,doc}=job
  const flows=new Map(doc.flows.map(f=>[f.id,f]))
  return trace.views.map(link=>{
    const flow=flows.get(link.flow)
    const step=flow.steps[link.step-1]
    return {path:ref(link),check:link.check,from:step.from,to:step.to,guard:step.guard,effect:step.effect,
      messages:link.messages.map(i=>{
        const {from,to,label}=flow.sequence?.messages[i-1]||{}
        return {from,to,label}
      })}
  })
}
export function probes(job){
  const plan=[]
  const topics=job.doc.writing||[]
  const events=topics.filter(t=>t.type==='event')
  function add(id,prompt,refs,message){
    const allowed=new Set(refs)
    const links=job.trace.views.filter(l=>allowed.has(l.check)&&(!message||l.messages.length))
    plan.push({id,prompt,paths:links.map(l=>({path:ref(l),check:l.check}))})
  }
  if(events.some(t=>t.action==='send')&&events.some(t=>t.action==='receive')){
    const refs=events.flatMap(t=>t.refs)
    add('event-success','依來源追正常傳遞。指出處理者、結果、確認次序和每個識別碼的來源。',refs,true)
    add('event-recovery','另查結果方向及適用的失敗分支與恢復。確認去重、重試責任、終止條件。範例前後不得矛盾。',refs,true)
  }
  for(const t of topics.filter(t=>t.type==='playbook')){
    add(t.id+'/release','檢查門檻兩側和恰好等於門檻，指出每輪達標的去向和放行權限。',t.refs,false)
    add(t.id+'/stop','另查未達標、停止與復原。前後輪的前提和結果不可混用。',t.refs,false)
  }
  return plan
}

export function checkProbes(job,answers,check){
  const plan=probes(job),byId=new Map()
  if(answers!==undefined){
    ensure(Array.isArray(answers)&&answers.length<=plan.length,'One response per planned probe')
    publicData(answers)
    for(const row of answers){
      fields(row,'id path check verdict note','probe')
      ensure(plan.some(p=>p.id===row.id)&&!byId.has(row.id),'Unknown or duplicate probe')
      ensure(['match','unknown','conflict'].includes(row.verdict),'Invalid probe verdict')
      text(row.note,'Probe observation',900)
      byId.set(row.id,row)
    }
  }
  const used=new Map()
  for(const p of plan){
    const a=byId.get(p.id)
    const group=p.id.startsWith('event-')&&!p.id.includes('/')?'events':p.id.split('/')[0]+'/'
    const prior=used.get(group)
    const located=a&&p.paths.some(l=>l.path===a.path&&l.check===a.check)
    const independent=!prior||(prior.path!==a?.path&&prior.note.trim()!==a?.note.trim())
    check(p,!!located&&independent&&a.verdict==='match',a)
    if(a)used.set(group,a)
  }
}
