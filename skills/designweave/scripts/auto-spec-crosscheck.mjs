// The check list is derived before readback. A check must point at a concrete
// transition in the compiled document. Assistant judgment is still necessary.
import {interactionChecks,interactionPaths} from './auto-spec-markup.mjs'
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
  interactionChecks(job,doc,check)
  communication(job,doc,check)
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


function handoffs(trace){
  const rows=[]
  const seen=new Set()
  for(const h of trace.findings.filter(f=>f.kind==='handoff'&&!f.outside)){
    const refs=trace.links.filter(l=>l.facts.some(a=>h.facts.includes(a))).map(l=>l.check)
    const signature=JSON.stringify([h.source,refs])
    if(seen.has(signature))continue
    seen.add(signature)
    rows.push({target:h.source+'#L'+h.line,refs,facts:h.facts})
  }
  return rows
}

function communication(job,doc,check){
  for(const {target,refs} of handoffs(job.trace)){
    const links=job.trace.views.filter(l=>refs.includes(l.check)&&l.messages.length)
    check('handoffs',links.length>0,'missing-handoff',target,
      'Trace the sender, recipient and ordered notification or sign-off in a sequence',links.map(ref),refs)
  }
  for(const flow of doc.flows){
    const ended=new Set()
    for(const [i,m] of (flow.sequence?.messages||[]).entries()){
      const key=(a,b)=>JSON.stringify([a,b])
      if(m.kind==='call'){
        ended.delete(key(m.to,m.from))
        continue
      }
      if(!m.api)continue
      const pair=key(m.from,m.to)
      const target=flow.id+'/sequence/'+(i+1)
      check('exchanges',!ended.has(pair),'response-after-end',target,
        'Start a new request or split incompatible outcomes into distinct sequences',m.label,[m.api])
      ended.add(pair)
      if(m.kind==='reply'){
        const local=/(?:停止輪詢|停止查詢|顯示人工|保留.{0,24}(?:游標|查詢條件)|\b(?:stop polling|show (?:the )?(?:screen|dialog|manual review)|navigate to)\b)/i
        check('exchanges',!local.test(m.label),'client-effect-reply',target,
          'Use service response data here. Put client stop conditions and UI effects in the transition',m.label,[m.api])
      }
    }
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
  const sources=new Set(job.bound.facts.filter(f=>f.type==='current').map(f=>f.id))
  function add(id,prompt,refs,message,requireFact=false,scope){
    const allowed=new Set(refs)
    const links=job.trace.views.filter(l=>allowed.has(l.check)&&(!message||l.messages.length))
    const paths=links.map(l=>{
      const path={path:ref(l),check:l.check}
      if(requireFact)path.facts=job.trace.links.find(x=>x.check===l.check).facts.filter(x=>sources.has(x)&&(!scope||scope.includes(x)))
      return path
    })
    plan.push({id,prompt,paths,...(requireFact?{requireFact:true}:{})})
  }
  for(const [i,p] of interactionPaths(job).entries()){
    if(p.row.kind!=='dialog'||!p.checks.length)continue
    const tasks=['核對實際開啟動作、初始焦點和待決狀態。','核對第一個選項的觸發、資料變更與焦點去向。','另查不同結果的第二個選項。取消與確認須分列，同一個結果的兩種操作不能互相代替。']
    p.checks.forEach((id,j)=>add('dialog-'+(i+1)+'/'+(j+1),'對照 '+p.target+'。'+tasks[j],[id],false,true))
  }
  if(events.length){
    const refs=events.flatMap(t=>t.refs)
    const cited=job.trace.findings.some(h=>!h.outside&&h.kind==='message')
    add('event-success','依來源查明發送方、收件方、訊息識別碼與確認時機。發布不代表有人訂閱。不得把實體交付對象當成訂閱者。',refs,true,cited)
    if(new Set(events.map(t=>t.action)).size>1||job.trace.views.filter(l=>refs.includes(l.check)&&l.messages.length).length>1)
      add('event-recovery','另查失敗或復原的訊息。核對去重、重試責任、終止條件與範例。沒有回覆契約時不能套用請求端規則。',refs,true,cited)
  }
  for(const [i,h] of handoffs(job.trace).entries()){
    add('handoff-'+(i+1),'對照 '+h.target+'。逐項核對交接、通知、簽核及其權限。檢查時序是否涵蓋這段的全部角色和先後。',h.refs,true,true,h.facts)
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
      fields(row,'id path check verdict note fact','probe')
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
    const located=a&&p.paths.some(l=>l.path===a.path&&l.check===a.check&&
      (!p.requireFact||l.facts.includes(a.fact)))
    const independent=!prior||(prior.path!==a?.path&&prior.note.trim()!==a?.note.trim())
    check(p,!!located&&independent&&a.verdict==='match',a)
    if(a)used.set(group,a)
  }
}
