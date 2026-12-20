import {join} from 'node:path'
import {validate} from './check.mjs'
import {digest,sha,ensure,fields,text,json} from './spec-model.mjs'
import {readBytes,readJSON,writeNew} from './spec-io.mjs'
import {one,identity,local,fold,many} from './redesign-core.mjs'

export const keyFor=(test,[w,h])=>test+'-'+w+'x'+h
export const protectedAt=(test,[w])=>!!test.protect||!!test.protectWidths?.includes(w)
export const trace=flow=>Object.fromEntries(['FLOW','UI','FR','AC'].map(k=>[k,k+'-'+flow.id]))
export const casesFor=plan=>plan.cases.flatMap(test=>plan.sizes.map(size=>({
  test,size,key:keyFor(test.id,size),protected:protectedAt(test,size)})))
export const screenFor=test=>test.path+(test.fragment?'#'+test.fragment:'')
export const planHash=plan=>sha(JSON.stringify(plan))
export const imageLimit=80*1024*1024
export const recordLimit=16*1024*1024
export function seal(ctx,data){
  const payload={schemaVersion:1,project:ctx.brief.id,run:ctx.run.id,source:digest(ctx.run),...data}
  return {...payload,hash:digest(payload)}
}
export async function record(ctx,name){
  const raw=await readJSON(join(ctx.dir,local(name)),recordLimit)
  const {hash,...payload}=raw
  ensure(payload.schemaVersion===1&&payload.project===ctx.brief.id&&payload.run===ctx.run.id&&
    payload.source===digest(ctx.run)&&hash===digest(payload),'Changed or unrelated run record: '+name)
  return raw
}
export async function save(ctx,name,data){
  const result=seal(ctx,data)
  ensure(Buffer.byteLength(json(result))<=recordLimit,'Split large redesign records')
  await writeNew(ctx.dir,{[local(name)]:json(result)})
  return result
}
export async function fingerprints(ctx,paths=ctx.brief.files,root=ctx.root){
  const hashes={}
  for(const name of paths)hashes[local(name)]=sha(await readBytes(join(root,name),24*1024*1024))
  return hashes
}
const actions=new Set(['click','press','fill','select','tabTo'])
const assertions=new Set(['text','value','attribute','checked','count','visible','hidden'])
function proof(flow,test){
  const last=test.steps.findLastIndex(step=>actions.has(step[0]))
  // Require the actual object outcome, even when counts and event totals look right.
  const observed=many(flow.proof,'outcome step numbers',{max:50}).map(i=>{
    ensure(Number.isInteger(i)&&i>last+1&&i<=test.steps.length&&assertions.has(test.steps[i-1][0]),
      'Expected assertion after the last action: '+flow.id)
    return test.steps[i-1]
  })
  ensure(observed.some(([op])=>op!=='count')||Object.keys(test.events||{}).length>0,
    'A count alone cannot identify the outcome: '+flow.id)
  if(flow.counter!==undefined){
    fields(flow.counter,'step instead failsAt','counter')
    const {step,instead,failsAt}=flow.counter
    ensure(Number.isInteger(step)&&step>0&&step<=test.steps.length&&
      actions.has(test.steps[step-1][0])&&Array.isArray(instead)&&instead[0]===test.steps[step-1][0]&&
      digest(instead)!==digest(test.steps[step-1])&&flow.proof.includes(failsAt)&&step<failsAt,
      'The counterexample must change an action and name a failing assertion')
  }
}
export function counterPlan(plan,flow){
  const test=structuredClone(plan.cases.find(c=>c.id===flow.test))
  test.steps[flow.counter.step-1]=flow.counter.instead
  return {...plan,cases:[test]}
}
// The only alternative to an unchanged full view is an automatic, single
// optimization with independently measured protected pixels for every view.
function protectedRegions(brief,run,proof,matrix){
  if(!run?.automatic||brief.id!=='optimization'||brief.directions!=='single'||!proof)return false
  const {pixels,behavior,stable}=proof
  return proof.passed&&proof.receipt&&proof.style?.passed&&behavior?.passed&&behavior.total>0&&stable?.passed&&
    behavior.total===stable.total&&pixels?.passed&&pixels.results.some(r=>r.inside>0)&&
    pixels.results.every(r=>r.outside===0&&r.protectedArea>0&&!r.missing)&&
    matrix.every(({test,size})=>pixels.results.some(r=>r.case===test.id&&digest(r.size)===digest(size)))
}
export function validateContract(brief,contract,run,regionProof){
  fields(contract,'schemaVersion plan flows','protection')
  ensure(contract.schemaVersion===1,'Unsupported protection schemaVersion')
  const {plan,flows}=contract
  validate(plan)
  ensure(plan.sizes.length*plan.cases.length<=1000,'Split plans above 1000 checks')
  if(plan.files){
    many(plan.files,'plan files',{max:800,key:fold})
    for(const file of plan.files)ensure(/\.(?:[cm]?js|html?|css|png|svg|jpe?g|webp|woff2?|json)$/i.test(file)&&
      !/(?:^|\/)(?:package(?:-lock)?|tsconfig)\.json$/i.test(file),'Expected local browser resources')
  }
  const matrix=casesFor(plan)
  const covered=protectedRegions(brief,run,regionProof,matrix)
  ensure((!regionProof||covered)&&(covered||matrix.some(row=>row.protected))&&matrix.some(row=>!row.protected),
    'Define both a redesign target and a protected flow or width')
  many(flows,'flows',{key:f=>identity(f.id,'flow ID').toLowerCase(),max:80})
  ensure(flows.length*plan.sizes.length<=1000,'Split plans above 1000 checks')
  const tests=new Map(plan.cases.map(t=>[t.id,t]))
  for(const f of flows){
    fields(f,'id route role data theme given when then allow avoid priority test proof counter manual exclude','flow')
    ensure(f.id.length<=40,'Flow ID too long')
    for(const k of ['route','role','data','theme','given','when','then','allow','avoid'])text(f[k],f.id+'.'+k,k==='route'?180:320)
    ensure(brief.roles.includes(f.role),'Unknown role: '+f.role)
    one(f.priority,['P0','P1','P2'],'priority')
    ensure(['test','manual','exclude'].filter(k=>f[k]!==undefined).length===1,'Choose one test, manual step or exclusion')
    if(f.test!==undefined){
      const test=tests.get(f.test)
      ensure(test,'Unknown or repeated test: '+f.test)
      tests.delete(f.test)
      proof(f,test)
      if(f.counter)validate(counterPlan(plan,f))
    }else{
      text(f.manual??f.exclude,'manual step or exclusion reason',500)
      ensure(f.proof===undefined&&f.counter===undefined,'No automated proof on manual or excluded flows')
    }
  }
  ensure(!tests.size,'Unmapped tests: '+[...tests.keys()].join(', '))
  return contract
}
export async function guard(ctx,contract,regionProof){
  validateContract(ctx.brief,contract,ctx.run,regionProof)
  const hashes=await fingerprints(ctx)
  ensure(digest(hashes)===digest(ctx.run.hashes),'Project changed after inventory')
  const {plan,flows}=contract
  const inputs=await fingerprints(ctx,plan.files||[])
  const mapping=flows.map(f=>({...trace(f),...(f.test?{test:f.test}:{})}))
  const saved=await save(ctx,'protection.json',{contract,mapping,plan:planHash(plan),inputs,...regionProof?{regionProof}:{}})
  return {hash:saved.hash,mapping,checks:flows.length*plan.sizes.length,
    protected:casesFor(plan).filter(row=>row.protected).length}
}
export async function protectedRun(ctx){
  const guard=await record(ctx,'protection.json')
  const {plan,flows}=validateContract(ctx.brief,guard.contract,ctx.run,guard.regionProof)
  ensure(guard.plan===planHash(plan),'Changed browser plan')
  return {...ctx,guard,plan,flows}
}
