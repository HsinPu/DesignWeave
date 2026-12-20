import {evidence,currentCatalog} from './flagship-adopt.mjs'
import {randomUUID} from 'node:crypto'
import {open,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {digest,ensure,json,sha} from './spec-model.mjs'
import {readJSON,writeNew} from './spec-io.mjs'
import {status} from './redesign-edit.mjs'
import {batch} from './qa-apply.mjs'
import {measure} from './qa-run.mjs'
import {decide} from './qa-decision.mjs'
import {loadRun} from './qa-evidence.mjs'
import {append,charge,copyInputs,mutate,usage} from './qa-session.mjs'
import {readScreen} from './auto-review.mjs'
import {available} from './auto-budget.mjs'
import {interactionSummary} from './auto-interactions.mjs'
import {redRun,serial,observe} from './auto-plan.mjs'
import {capacity,clean,fence,implementation} from './auto-source.mjs'
import {buildId,render,serve} from './auto-build.mjs'

export const lockName=root=>join(tmpdir(),'designweave-'+sha(process.platform==='win32'?root.toLowerCase():root)+'.lock')
export async function exclusive(ctx,job){
  const path=lockName(ctx.root)
  const key={pid:process.pid,run:ctx.access.id,token:randomUUID()}
  const handle=await open(path,'wx',0o600)
  try{
    await handle.writeFile(json(key))
    await handle.sync()
    return await job()
  }finally{
    await handle.close()
    if(digest(await readJSON(path))===digest(key))await unlink(path)
  }
}
const signature=run=>digest(run.records.map(r=>[r.point.id,r.images.map(i=>[i.kind,i.sha,i.offset]),r.gaps,
  r.rows.map(q=>[q.rule,q.status,q.why])]))
export async function verifyLive(ctx,changes,reference,phase,deadline){
  const view=await render(ctx,(await fence(ctx,changes)).sources)
  const base=join(ctx.qa,'baseline','qa')
  const stamp=randomUUID()
  const folder=join(ctx.work,'verified',stamp)
  const compiled=!!view.build
  const root=compiled?join(folder,'site'):ctx.root
  if(compiled)await copyInputs(root,view.assets)
  const live=compiled?await serve(ctx,view):null
  const rows=ctx.optimization?[]:await observe(ctx,view,live?.origin,phase)
  const interactions=ctx.optimization?await (await import('./op-live.mjs')).liveOperations(ctx,view,live?.origin,phase,deadline):interactionSummary(rows)
  const domain=evidence(ctx.flagship,rows)
  if(domain)ensure(!domain.invalid&&digest(domain)===digest(phase==='restore'?ctx.flagship.initial:ctx.expectedDomain),
    'Live domain evidence changed')
  ensure(digest(interactions)===digest(ctx.interactions),'Live controls or links changed')
  const run=await measure(ctx.plan,{root,driverRoot:ctx.driverRoot,out:join(folder,'qa'),
    baseline:phase==='apply'?base:undefined,origin:live?.origin,deadline})
  ensure(!reference.errors.length&&reference.inputs.source===run.inputs.source&&
    reference.inputs.browser===run.inputs.browser&&reference.inputs.platform===run.inputs.platform&&
    signature(reference)===signature(run)&&run.records.every(r=>r.images.length&&!r.gaps.length)&&
    !run.inputs.coverage.missing.length,'The live site differs from the tested version')
  const pairs=phase==='apply'?await readScreen(ctx,run):[]
  const actual=decide(run,pairs)
  if(phase==='apply')ensure(actual.exit===0,'The applied version failed its final QA')
  await fence(ctx,changes)
  return {phase,stamp,interactions,...domain?{domain}:{},...pairs.length?{visual:digest(pairs)}:{},receipt:run.receipt.id,reference:reference.receipt.id,score:actual.score,
    coverage:actual.coverage,points:run.records.length,status:'matched',root,folder}
}
async function permission(ctx,selection,changes){
  const {hash,...binding}=await readJSON(join(ctx.work,'decision.json'))
  ensure(hash===selection.hash&&hash===digest(binding)&&hash===digest(selection.binding)&&
    binding.automatic===ctx.access.id&&binding.claim===ctx.access.claim&&binding.plan===digest(ctx.plan)&&
    binding.selection===selection.selection.hash&&binding.qa===selection.approved.approval&&
    binding.source===ctx.tree.id&&digest(binding.files)===digest(selection.item.changes),'Stale or unrelated authority')
  ensure(binding.runtime===ctx.runtime&&ctx.runtime===await implementation(),'Automatic workflow changed')
  const scope=await readJSON(join(ctx.work,'scope.json'))
  ensure(digest(scope.interactions)===digest(binding.interactions)&&digest(scope.delegated)===digest(binding.delegated)&&
    digest(ctx.interactions)===digest(binding.interactions)&&digest(ctx.delegated)===digest(binding.delegated)&&
    scope.id===binding.automatic&&scope.runtime===binding.runtime&&scope.plan===binding.plan&&
    scope.claim===binding.claim&&scope.source===binding.source&&digest(scope.files)===digest(ctx.plan.writable),
    'Changed recovery scope')
  if(binding.optimization||ctx.optimization||scope.optimization){
    ensure(binding.optimization===digest(scope.optimization)&&binding.optimization===digest(ctx.optimization),
      'Changed optimization scope')
    await (await import('./op-live.mjs')).checkSelection(ctx,selection)
  }
  if(binding.adoption||ctx.flagship||scope.flagship){
    ensure(binding.adoption===digest([scope.flagship,scope.guidance])&&binding.adoption===digest([ctx.flagship,ctx.guidance])&&
      digest(selection.item.domain.result)===digest(binding.domain),'Changed domain authority')
    await currentCatalog(ctx.flagship)
    ctx.expectedDomain=binding.domain
  }
  await ctx.access.permit(hash)
  await fence(ctx,changes)
}
export async function rebuild(ctx,changes,expected){
  const view=await render(ctx,(await fence(ctx,changes)).sources)
  if(expected)ensure(buildId(view)===buildId(expected),'Rebuild differs from the candidate')
  if(ctx.service){
    ctx.service.replace(view)
    for(const [path,file] of Object.entries(view.build)){
      const res=await fetch(ctx.service.origin+path,{redirect:'error',signal:AbortSignal.timeout(5000)})
      ensure(res.ok&&view.assets.get(file).equals(Buffer.from(await res.arrayBuffer())),'Loopback returned stale bytes')
    }
  }
  return view
}
export async function projectChecks(ctx,options,phase){
  const required=ctx.tree.rules['package.json']&&
    (await readJSON(join(ctx.root,'package.json'))).scripts
  const tasks=['test','check','typecheck','build'].filter(k=>required?.[k])
  if(tasks.length||options.checks){
    ensure(typeof options.checks==='function','A trusted project check is required')
    const result=await options.checks({root:ctx.root,phase,tasks})
    ensure(result===true,'Project checks failed: '+phase)
  }
}
export async function writeBatches(ctx,pick,options={}){
  const {item,hash,batches}=pick
  const args=serial(ctx)
  const changes={}
  await permission(ctx,pick,changes)
  await clean(ctx.root,ctx.tree.editable)
  await projectChecks(ctx,options,'before')
  const bytes=item.design.files.reduce((n,f)=>n+ctx.tree.sources.get(f).length+item.sources.get(f).length,0)
  await capacity(ctx.root,bytes)
  await capacity(ctx.work,bytes+(ctx.costs.apply+ctx.costs.restore)*64000)
  const {token,deadline}=await mutate(ctx.qa,args,async s=>{
    ensure(s.meta.automatic===ctx.access.id&&!s.events.some(e=>e.kind==='writing'),'Cannot replay an application')
    const cost=ctx.costs.apply+ctx.costs.restore
    ensure(available(s,cost,30000),'Insufficient verification or recovery reserve')
    const token=await charge(s,'verify-and-restore',{screens:cost,modelCalls:ctx.review?2:0})
    const deadline=usage(s).deadline
    await append(s,{kind:'writing',binding:hash,token:token.id})
    return {token,deadline}
  })
  const automatic={id:ctx.access.id,root:ctx.root,binding:hash,reserve:token.id}
  const params={...args,approval:pick.approved.approval,automatic}
  for(const b of batches){
    const preview=await batch(ctx.qa,params,ctx.red,b.id)
    ensure(preview.preview&&preview.changes.every(f=>f.after===item.changes[f.path]&&f.before===ctx.tree.hashes[f.path]),
      'Unexpected source preview')
  }
  const done=[]
  for(const [i,b] of batches.entries()){
    const staged=Object.fromEntries(b.files.map(file=>[file,item.changes[file]]))
    automatic.beforeWrite=async (written=[])=>{
      const active={...changes,...Object.fromEntries(written.map(f=>[f.path,f.after]))}
      await permission(ctx,pick,active)
      ensure(deadline-Date.now()>15000,'Verification deadline')
      const pending=ctx.tree.editable.filter(f=>!(f in active))
      if(pending.length)await clean(ctx.root,pending)
    }
    automatic.rebuild=async()=>{
      Object.assign(changes,staged)
      await rebuild(ctx,changes,i+1===batches.length?item.view:null)
      await projectChecks(ctx,options,b.id)
    }
    await automatic.beforeWrite()
    const result=await batch(ctx.qa,{...params,write:true},ctx.red,b.id)
    ensure(result.result.changed&&result.verification?.status==='passed'&&!result.verification.reviewKeys.length,
      'Batch did not pass all checks: '+b.id)
    done.push(b.id)
    await permission(ctx,pick,changes)
  }
  const proof=await status(await redRun(ctx))
  ensure(proof.verified==='passed'&&!proof.unassigned.length&&!proof.unknown&&proof.active.length===batches.length&&
    !proof.review.some(v=>v.status!=='passed'),'Missing acceptance evidence')
  await projectChecks(ctx,options,'final')
  const trusted=await loadRun(join(ctx.qa,item.name,'qa'),{root:item.path,expected:pick.binding.receipt,currentPlan:ctx.plan})
  const verified=await verifyLive(ctx,changes,trusted,'apply',deadline)
  await permission(ctx,pick,changes)
  ensure(Date.now()<deadline,'Expired final verification')
  await writeNew(ctx.work,{'verified.json':json({id:ctx.access.id,hash,done,verified})})
  return {status:'applied',done,verified}
}
