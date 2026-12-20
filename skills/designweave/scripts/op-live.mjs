import {join} from 'node:path'
import {digest,ensure,json} from './spec-model.mjs'
import {writeNew,readJSON} from './spec-io.mjs'
import {guard,record} from './redesign-contract.mjs'
import {baseline} from './redesign-evidence.mjs'
import {start} from './redesign-inventory.mjs'
import {append,mutate,attempts,resultFor} from './qa-session.mjs'
import {fence,clean} from './auto-source.mjs'
import {redRun,serial} from './auto-plan.mjs'
import {linkDecision} from './auto-select.mjs'
import {applyVerified} from './auto-recover.mjs'
import {checkEvidence} from './op-report.mjs'
import {collect} from './op-scope.mjs'
import {materialize} from './op-fix.mjs'
import {replayOperations,compareOperations,restoredRings} from './op-replay.mjs'

const summary=op=>({hash:op.hash,total:op.total,verified:op.verified})
export async function liveOperations(ctx,view,origin,phase,deadline){
  const task={...ctx,discovery:ctx.plan,deadline:deadline||Date.now()+1800000}
  const frames=await collect(task,view,origin,phase)
  ensure(frames.length&&!frames.some(f=>f.gaps.length),'Incomplete live view')
  const observed=await replayOperations(task,view,origin,frames,phase)
  const reference=await readJSON(join(ctx.work,'baseline/operations.json'),32*1024*1024)
  ensure(compareOperations(reference,observed).passed&&digest(summary(reference))===digest(ctx.interactions),
    'Live operations no longer match the baseline')
  return summary(observed)
}
export async function checkSelection(ctx,pick){
  ensure(ctx.optimization.verification===digest(ctx.proof)&&ctx.proof.passed&&
    ctx.optimization.receipt===pick.item.receipt&&ctx.optimization.original===ctx.tree.id&&
    ctx.optimization.access===ctx.access.id&&ctx.optimization.receipt===ctx.proof.receipt,'Unrelated optimization selection')
  await checkEvidence(ctx,{current:false})
  const protection=await record(await redRun(ctx),'protection.json')
  ensure(digest(protection.regionProof)===ctx.optimization.verification,'Protected regions changed')
  const {changes}=materialize(ctx,pick.item.targets)
  ensure(digest(ctx.proof.changes)===digest(changes)&&digest(changes)===digest(pick.item.changes),'Unverified declaration changes')
}
async function prepareJournal(ctx){
  const {plan,proof,item}=ctx
  await ctx.access.check('select')
  await checkEvidence(ctx)
  await clean(ctx.root,ctx.tree.editable)
  ensure(proof.passed&&proof.receipt===item.receipt&&proof.source===ctx.tree.id&&ctx.operations.total>0&&
    ctx.repeated.passed&&ctx.operations.total===ctx.operations.verified&&proof.candidate===proof.baseline,'Verification required')
  const flows=plan.check.cases.map(c=>{
    const route=c.path+(c.fragment?'#'+c.fragment:'')
    ensure(c.steps[0][0]==='text','Missing stable heading')
    return {id:c.id,test:c.id,route,role:plan.roles[0],theme:'light',data:'local',priority:'P0',given:'開啟 '+route,
      when:'讀取標題及操作區',then:'文字、控制項、事件與操作結果保持一致',avoid:'操作結果、目標記錄或保護畫面改變',
      allow:c.protect?'維持畫面':'只調整有原站依據的樣式',proof:[1]}
  })
  ctx.contract={schemaVersion:1,plan:plan.check,flows}
  ctx.interactions=summary(ctx.operations)
  ctx.delegated=[]
  ctx.optimization={tokens:ctx.tokens,restoredRings:restoredRings(ctx),focus:ctx.frames.some(f=>f.focus),access:ctx.access.id,verification:digest(proof),original:ctx.tree.id,receipt:proof.receipt,
    baseline:ctx.advice.receipt,inventory:digest(ctx.scope),style:ctx.style.id,advice:digest(ctx.advice)}
  const brief={schemaVersion:1,id:'optimization',mode:'implement',directions:'single',chooser:'assistant',
    cases:false,colors:false,roles:plan.roles,goal:'改善已驗證的介面問題，保留原本風格及所有功能',
    files:plan.writable,preserve:['品牌、操作、內容與資料','未核准的區域和樣式'],
    environment:'本機合成資料',recovery:'逐批核對並依序反向復原，再驗證原始位元、操作結果和畫面'}
  await start(ctx.red,brief,undefined,ctx.root,ctx.access.id)
  const run=await redRun(ctx)
  await guard(run,ctx.contract,proof)
  const base=await baseline(run)
  ensure(base.status==='passed','Original replay failed')
  await fence(ctx)
  await writeNew(ctx.work,{'scope.json':json({id:ctx.access.id,claim:ctx.access.claim,source:ctx.tree.id,runtime:ctx.runtime,
    optimization:ctx.optimization,interactions:ctx.interactions,delegated:[],plan:digest(plan),limits:plan.budget,
    costs:ctx.costs,routes:plan.routes,files:plan.writable,base:base.id})})
}
export async function applyOptimization(ctx,options){
  const {item}=ctx
  await prepareJournal(ctx)
  await mutate(ctx.qa,serial(ctx),async s=>{
    ensure(s.meta.automatic===ctx.access.id&&!s.events.some(e=>e.kind==='assessment'),'Expired or repeated selection')
    const measured=await resultFor(s,attempts(s).find(e=>e.name===item.name),{verifySource:true})
    ensure(digest(measured.decision)===digest(item.decision)&&measured.run.receipt.id===item.receipt,'QA evidence changed')
    await append(s,{kind:'assessment',direction:item.id,name:item.name,receipt:item.receipt,qualified:true,
      changes:item.changes,layout:item.layout,verification:ctx.optimization.verification})
  })
  item.design={id:'A',name:'原站局部微調',approach:'沿用原網站設計規範與既有元件，僅變更已核對的宣告值',
    tradeoff:'只處理有明確依據及完整重播證據的問題',files:Object.keys(item.changes),
    ...item.server?{origin:item.server.origin}:{}}
  const selection=await linkDecision(ctx,[item],[item],{
    findings:item.targets.map(t=>({target:t.file,problem:t.id+' · '+t.property,basis:t.basis,
      measure:'比對目標值、原站操作、共用頁面與區域外像素'})),
    reason:'原網站規範支持此調整。驗收已核對所有登記操作與保護範圍。'})
  return applyVerified(ctx,selection,options)
}
