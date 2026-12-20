import {join} from 'node:path'
import {digest,ensure,json} from './spec-model.mjs'
import {writeNew} from './spec-io.mjs'
import {defaults,validatePlan} from './qa-plan.mjs'
import {measure,allowance} from './qa-run.mjs'
import {rules} from './qa-rules.mjs'
import {decide} from './qa-decision.mjs'
import {session,attempts,resultFor,startSession,copyInputs} from './qa-session.mjs'
import {fence} from './auto-source.mjs'
import {serial} from './auto-plan.mjs'
import {forecast} from './auto-budget.mjs'
import {freezeStyle} from './op-style.mjs'

export const remedies={
  'COL-01':'用同主題、同用途且已經驗證過的文字色，保留原有品牌與狀態色。',
  'COL-02':'核對相鄰背景，以及讀懂圖示所需的邊界。調整前先確認語意色角色。',
  'LAY-01':'查看遮擋或裁切的父層，保留文字和可點擊範圍。',
  'GAP-01':'核對同組控制項之間的實際淨距，優先沿用原站間距。',
  'TAP-01':'檢查鄰近操作的中心命中與實際大小，避免隱形區域重疊。',
  'TYP-01':'檢查字型載入及行高，恢復同類文字層次，不用縮字隱藏問題。',
  'COM-01':'核對其他頁同類元件的文字對齊和樣式，保留每列資訊。',
  'VIS-01':'先判讀完整畫面，再覆核主操作及提示的位置。',
  'RWD-01':'查最窄螢幕的文字換行與欄寬，保留必要的內容和捲動。',
  'INT-01':'重播成功、取消與錯誤恢復，核對提示及真正的結果。',
  'A11Y-01':'逐一以鍵盤進入，檢查名稱與焦點指示，保留操作順序。',
  'TXT-01':'確認標籤能唯一指認操作對象，不依賴顯示順序。',
  'REG-01':'停止套用，先核對原站操作、資料與事件，禁止修改預期答案。',
  'REG-02':'保留未授權區域，檢查所有使用同一樣式的頁面。'
}
const typeOf=key=>({'gap':'GAP-01','min-width':'TAP-01','min-height':'TAP-01',
  'line-height':'TYP-01','font-size':'TYP-01','color':'COL-01','outline-width':'A11Y-01',
  'white-space':'RWD-01','overflow-wrap':'RWD-01','flex-wrap':'RWD-01'}[key]||'COM-01')
const rectGap=([x,y,w,h],[u,v,a,b])=>Math.hypot(Math.max(0,u-x-w,x-u-a),Math.max(0,v-y-h,y-v-b))
export function groupGap(frame,key){
  const children=frame.nodes.filter(n=>n.visible&&n.group===key&&n.interactive)
  if(children.length<2)return null
  return Number(Math.min(...children.flatMap((a,i)=>children.slice(i+1).map(b=>rectGap(a.bounds,b.bounds)))).toFixed(4))
}
export function beforeValue(frame,target,key){
  const node=frame.nodes.find(n=>n.key===key)
  if(!node?.visible)return null
  if(target.focus){
    const style=frame.focus?.[key]?.style
    if(style?.outlineStyle==='none')return 'none'
    return style?.outlineWidth??null
  }
  if(target.property==='gap')return groupGap(frame,key)
  if(target.property==='min-height')return node.bounds[3]
  if(target.property==='min-width')return node.bounds[2]
  return node.style[target.property.replace(/-(\w)/g,(_,c)=>c.toUpperCase())]
}
export function makeAdvice(scope,guide,frames,qa){
  const items=[]
  for(const t of guide.targets){
    const rule=typeOf(t.property),all=t.observations.map(o=>{
      const frame=frames.find(f=>f.point.id===o.point)
      return {point:o.point,route:frame.point.route,key:o.key,size:o.size,theme:o.theme,value:beforeValue(frame,t,o.key)}
    })
    const measured=all.filter(o=>o.value!==null)
    const evidence=measured.filter(o=>typeof o.value==='number'?o.value+0.01<parseFloat(t.goal):o.value!==t.goal)
    if(!evidence.length)continue
    items.push({id:t.id,rule,level:rules[rule].level,selector:t.selector,file:t.file,property:t.property,
      expected:t.goal,actual:t.values[0],basis:t.basis,evidence:t.evidence,points:evidence,action:'propose',
      suggestion:remedies[rule]+' '+t.property+' → '+t.goal,
      risk:'共用樣式可能改變其他頁、斷點或控制項的可見範圍。',retest:rules[rule].retest})
  }
  const index=new Map()
  for(const issue of [...qa.findings,...qa.advice]){
    const id=digest([issue.rule,issue.target,issue.why]).slice(0,16)
    const entry=index.get(id)||{id,rule:issue.rule,selector:issue.target,level:issue.status==='advice'?'advice':rules[issue.rule].level,
      action:'review',why:issue.why,suggestion:remedies[issue.rule],risk:'缺少足夠的自動修改依據。',retest:rules[issue.rule].retest,points:[]}
    entry.points.push({point:issue.point,target:issue.target,value:issue.actual,expected:issue.expected,rect:issue.rect,state:issue.status})
    index.set(id,entry)
  }
  for(const item of index.values()){
    const key=item.selector?.replace(/^body:nth-child\(\d+\)/,'body')
    const known=items.find(t=>(t.rule===item.rule||item.why==='text-clipped'&&t.rule==='RWD-01')&&item.points.every(p=>{
      const record=qa.records?.find(r=>r.point.id===p.point)
      if(!record)return false
      const frame=frames.find(f=>f.point.route===record.point.route&&f.point.size[0]===record.point.size[0]&&f.point.theme===record.point.theme)
      const control=frame?.controls.find(c=>c.key===key)
      return frame&&t.points.some(o=>o.point===frame.point.id&&(o.key===key||t.rule==='GAP-01'&&o.key===control?.group))
    }))
    if(known)(known.related??=[]).push(...item.points)
    else items.push(item)
  }
  const missing=[...scope.missing,...guide.conflicts.map(t=>(t.locked?'design-locked:':'design-conflict:')+t.selector+'/'+t.property),
    ...qa.missing.map(m=>m.kind||'qa-evidence')]
  return {schemaVersion:1,source:guide.source,style:guide.id,receipt:qa.receipt,missing:[...new Set(missing)],
    items:items.sort((a,b)=>a.level.localeCompare(b.level)||b.points.length-a.points.length||a.id.localeCompare(b.id))}
}
function planFor(ctx,options){
  const plan=structuredClone(ctx.discovery)
  const intent=ctx.access.intent
  plan.mode=intent.apply?'implement':intent.copy?'preview':'audit'
  if(intent.apply)plan.writable=ctx.tree.editable
  const gaps=[...new Set(ctx.style.standards.filter(t=>t.property==='gap').map(t=>parseFloat(t.goal)))]
  if(gaps.length===1&&gaps[0]<=128)plan.design={gap:gaps[0]}
  for(const [i,c] of plan.check.cases.entries()){
    const set=ctx.frames.filter(f=>f.point.case===c.id)
    const focus=f=>c.fragment?f.anchor:f.headings[0]
    const heading=focus(set[0])
    if(heading&&set.every(f=>digest(focus(f)||null)===digest(heading))){
      c.see=[heading[0]]
      c.ready=heading[0]
      c.steps=[['text',...heading]]
    }
    plan.tasks[i].goal='保留 '+c.path+' 的文字和操作'
    const affected=ctx.scope.consumers.some(v=>v.routes.some(r=>r.split('#')[0]===c.path))
    if(!affected)c.protect=true
  }
  plan.budget={...ctx.request.limits}
  if(options.reviewTasks)for(const t of plan.tasks){
    const detail=options.reviewTasks[t.id]
    if(detail)t.review=detail
  }
  const costs=forecast(plan,[],Math.max(1,ctx.tree.editable.length))
  costs.registration=Math.ceil(costs.registration/3)
  costs.reserve=costs.registration+costs.apply+costs.restore
  const required=(intent.copy?2+plan.budget.rounds:1)*allowance(plan)+(intent.apply?costs.reference+costs.reserve:0)
  if(ctx.request.dynamic)plan.budget.screens=Math.min(ctx.request.limits.screens,Math.max(required,defaults.screens))
  validatePlan(plan)
  ensure(plan.budget.screens>=required,'Insufficient screens for the required checks and recovery')
  ctx.costs=costs
  return plan
}
export async function diagnose(ctx,options){
  const {work,scope,driverRoot}=ctx
  await freezeStyle(ctx)
  ctx.plan=planFor(ctx,options)
  ctx.qaRoot=ctx.service?join(work,'build'):ctx.root
  if(ctx.service)await copyInputs(ctx.qaRoot,ctx.original.assets)
  await fence(ctx)
  await ctx.access.check('measure')
  if(ctx.access.intent.copy){
    await startSession(ctx.plan,ctx.qa,{...serial(ctx),automatic:{id:ctx.access.id,started:ctx.started,
      reference:ctx.access.intent.apply?ctx.costs.reference:0}})
    const s=await session(ctx.qa,serial(ctx))
    const baseline=await resultFor(s,attempts(s)[0],{verifySource:true})
    ctx.baseQA=baseline.run
    ctx.initial=baseline.decision
  }else{
    ctx.baseQA=await measure(ctx.plan,{root:ctx.qaRoot,out:join(ctx.qa,'baseline','qa'),driverRoot,deadline:ctx.deadline})
    ctx.initial=decide(ctx.baseQA)
  }
  await fence(ctx)
  ctx.advice=makeAdvice(scope,ctx.style,ctx.frames,{...ctx.initial,records:ctx.baseQA.records})
  if(ctx.precheck&&!ctx.precheck.passed&&!ctx.advice.missing.includes('project-checks-required'))
    ctx.advice.missing.push('project-checks-required')
  await writeNew(work,{'findings.json':json(ctx.advice)})
  return ctx.advice
}
