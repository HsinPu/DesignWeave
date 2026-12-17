import {join,dirname} from 'node:path'
import {randomUUID} from 'node:crypto'
import {run} from './check.mjs'
import {digest,ensure,sha,parse} from './spec-model.mjs'
import {directory,readBytes,stat} from './spec-io.mjs'
import {local} from './redesign-core.mjs'
import {casesFor,counterPlan,fingerprints,imageLimit,planHash,protectedRun,record,recordLimit,save} from './redesign-contract.mjs'

export const phases=['before','after']
export const summarize=states=>states.includes('unverified')?'unverified':states.includes('failed')?'failed':
  states.every(v=>v==='passed')&&states.length?'passed':'unverified'
export const shot=(key,phase)=>key+'-'+phase+'.png'
export async function unchanged(ctx,hashes,root=ctx.root){
  const actual=await fingerprints(ctx,Object.keys(hashes),root)
  for(const [name,hash] of Object.entries(hashes))ensure(actual[name]===hash,'Source changed: '+name)
}
export async function original(ctx){
  await unchanged(ctx,{...ctx.guard.inputs,...ctx.run.hashes})
}
export async function picture(dir,key,phase,hash,size){
  const name=shot(key,phase)
  const bytes=await readBytes(join(dir,name),imageLimit)
  ensure(bytes.length>=24&&sha(bytes)===hash&&bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&
    bytes.readUInt32BE(16)===size[0]&&bytes.readUInt32BE(20)===size[1],'Changed screenshot: '+name)
  return bytes
}
// Keep raw browser results private. Never accept authored statuses or trust recorded image paths.
export async function review(ctx,ref,plan=ctx.plan,mode='verify',{tolerant=false}={}){
  const dir=join(ctx.dir,local(ref.path))
  const data=await readBytes(join(dir,'report.json'),recordLimit)
  ensure(sha(data)===ref.hash,'Changed browser report')
  const report=parse(data)
  ensure(report.version===1&&report.mode===mode&&report.plan===planHash(plan)&&Array.isArray(report.cases),
    'Wrong browser evidence')
  const byKey=new Map(report.cases.map(r=>[r.key,r]))
  ensure(byKey.size===report.cases.length,'Duplicate browser result')
  const rows=[],raw=[]
  for(const {key,size,test,protected:guarded} of casesFor(plan)){
    const r=byKey.get(key)
    byKey.delete(key)
    if(!r){
      raw.push('unverified')
      rows.push({key,size,status:'unverified',issues:['not-recorded']})
      continue
    }
    raw.push(r.status)
    ensure(['passed','failed','unverified'].includes(r.status)&&typeof r.protected==='boolean'&&r.protected===guarded&&
      Array.isArray(r.issues)&&Number.isInteger(r.completed)&&r.completed>=0&&r.completed<=test.steps.length,'Invalid result: '+key)
    const issues=r.issues.map(v=>v.reason)
    if(r.missingResources?.length)issues.push('missing-resources')
    if(r.status==='failed')ensure(issues.length,'No failure recorded')
    if(r.status==='passed')ensure(issues.length===0&&r.completed===test.steps.length&&r.before&&r.after&&
      report.browser&&report.platform,'Incomplete result: '+key)
    const row={key,size,status:r.status,issues,completed:r.completed}
    for(const phase of phases)if(r[phase]){
      try{
        await picture(dir,key,phase,r[phase],size)
        row[phase]=r[phase]
      }catch(e){
        if(!tolerant)throw e
        row.status='unverified'
        issues.push('missing-or-changed-'+phase)
      }
    }
    rows.push(row)
  }
  ensure(!byKey.size&&summarize(raw)===report.status,'Inconsistent result summary')
  return {status:summarize(rows.map(r=>r.status)),browser:report.browser??null,platform:report.platform,
    files:report.files||{},rows,ref}
}
export async function measure(ctx,path,{plan=ctx.plan,root=ctx.root,baseline,origin,repeat=false}={}){
  const mode=baseline?'verify':'capture'
  const out=join(ctx.dir,local(path))
  await directory(dirname(out),true)
  const inputs=await fingerprints(ctx,plan.files||[],root)
  await run(plan,{mode,out,root,driverRoot:ctx.driverRoot||ctx.root,origin,baseline,repeat})
  const ref={path,hash:sha(await readBytes(join(out,'report.json'),recordLimit))}
  const checked=await review(ctx,ref,plan,mode)
  await unchanged(ctx,inputs,root)
  if(checked.status!=='unverified')for(const [file,hash] of Object.entries(inputs))
    ensure(checked.files['/'+file]===hash,'Different input during browser run: '+file)
  return checked
}
function rejected(measurement,flow,plan){
  const at=flow.counter.failsAt
  const op=plan.cases[0].steps[at-1][0]
  // The wrong action may also emit the wrong ID. This is additional evidence,
  // never a substitute for the required step failure. Keep both in the raw report.
  const events=Object.keys(plan.cases[0].events??{}).length
  return measurement.rows.every(row=>row.status==='failed'&&row.completed===at-1&&
    row.issues[0]==='step-'+at+'-'+op&&row.issues.length<=1+events&&
    row.issues.slice(1).every(issue=>issue==='event-mismatch'))
}
export async function baseline(ctx){
  ctx=await protectedRun(ctx)
  ensure(!await stat(join(ctx.dir,'baseline.json')),'A successful baseline is immutable')
  await original(ctx)
  const id=randomUUID(),folder='baseline/'+id
  const primary=await measure(ctx,folder+'/reference')
  const negatives=[]
  const states=[primary.status]
  let repeat,variable=[]
  if(primary.status==='passed'){
    repeat=await measure(ctx,folder+'/repeat',{baseline:join(ctx.dir,primary.ref.path),repeat:true})
    states.push(repeat.status)
    variable=repeat.rows.filter((r,i)=>phases.some(phase=>primary.rows[i][phase]!==r[phase])).map(r=>r.key)
    for(const flow of ctx.flows.filter(f=>f.counter)){
      const plan=counterPlan(ctx.plan,flow)
      const result=await measure(ctx,folder+'/counter-'+flow.id,{plan})
      const status=result.status==='unverified'?'unverified':rejected(result,flow,plan)?'passed':'failed'
      states.push(status)
      negatives.push({flow:flow.id,status,ref:result.ref})
    }
  }
  await original(ctx)
  const status=summarize(states)
  const receipt=await save(ctx,folder+'/result.json',{id,at:new Date().toISOString(),guard:ctx.guard.hash,
    status,reference:primary.ref,repeat:repeat?.ref??null,variable,negatives})
  if(status==='passed')await save(ctx,'baseline.json',{id,receipt:receipt.hash})
  return {id,status,at:receipt.at,checks:primary.rows.length,variable,
    counterexamples:negatives.map(n=>({flow:n.flow,status:n.status})),results:join(ctx.dir,folder,'result.json')}
}
export async function based(ctx,{tolerant=false}={}){
  ctx=await protectedRun(ctx)
  const base=await record(ctx,'baseline.json')
  const ref=await record(ctx,'baseline/'+local(base.id)+'/result.json')
  ensure(ref.hash===base.receipt&&ref.status==='passed'&&ref.guard===ctx.guard.hash,'Unrelated baseline')
  const reference=await review(ctx,ref.reference,ctx.plan,'capture',{tolerant})
  const repeat=await review(ctx,ref.repeat,ctx.plan,'verify',{tolerant})
  const negative=ctx.flows.filter(f=>f.counter)
  ensure(negative.length===ref.negatives.length,'Missing counterexample')
  for(const [i,flow] of negative.entries()){
    const test=ref.negatives[i],plan=counterPlan(ctx.plan,flow)
    const result=await review(ctx,test.ref,plan,'capture',{tolerant})
    ensure(test.flow===flow.id&&test.status==='passed'&&(tolerant||rejected(result,flow,plan)),'Invalid counterexample')
    if(tolerant&&!rejected(result,flow,plan))for(const r of reference.rows)
      if(result.rows.some(row=>row.key===r.key))r.status='unverified'
  }
  if(!tolerant)ensure(reference.status==='passed'&&repeat.status==='passed','Incomplete baseline')
  for(const [i,r] of reference.rows.entries())if(repeat.rows[i].status!=='passed'){
    r.status='unverified'
    r.issues.push('unstable-reference')
  }
  return {...ctx,base:ref,reference,baselineDir:join(ctx.dir,ref.reference.path)}
}
