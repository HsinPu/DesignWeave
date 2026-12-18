// A spent attempt is never refunded, including exceptions and discarded regressions.
import {digest,ensure,json,sha} from './spec-model.mjs'
import {readJSON,writeNew,directory,stat} from './spec-io.mjs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {privatePath} from './auto-spec-work.mjs'

const issueId=({code,target,expected})=>digest({code,target,expected})
const signatures=r=>new Set(r.issues.map(issueId))
export function progress(before,after){
  const old=signatures(before),next=signatures(after)
  const regressed=[...next].some(x=>!old.has(x))||Object.entries(before.counts).some(([category,group])=>{
    const test=after.counts[category]
    return !test||test.covered<group.covered||test.applicable<group.applicable
  })||before.checked>after.checked||before.screen.views>after.screen.views
  return regressed?'regression':next.size>=old.size?'no-progress':'improved'
}

// The first work directory owns this user's budget, including all subsequent volumes.
export async function budget(job){
  const {owner,requestId}=job.session
  const root=owner?await directory(await privatePath(job.root,owner)):job.work
  const receipt=await readJSON(join(root,'request.json'))
  ensure(receipt.requestId===requestId&&receipt.request===sha(job.scope.action.request),'Wrong request ledger')
  const records=[]
  for(let i=1;i<=3;i++){
    const file=join(root,'attempt-'+i+'.json')
    if(!await stat(file))break
    const started=await readJSON(file)
    const done=await readJSON(join(root,'outcome-'+i+'.json'))
    ensure(started.requestId===requestId&&done.started===digest(started),'Incomplete repair. Keep the last readable candidate.')
    records.push({...started,...done})
  }
  return {used:records.length,records,async reserve(record){
    const index=records.length+1
    ensure(index<=3,'Repair limit reached')
    const started={requestId,index,run:job.session.run,attempt:randomUUID(),...record}
    await writeNew(root,{['attempt-'+index+'.json']:json(started)})
    records.push(started)
    return async result=>{
      const done={started:digest(started),...result}
      await writeNew(root,{['outcome-'+index+'.json']:json(done)})
      Object.assign(started,done)
    }
  }}
}

export async function rounds(initial,ledger,next,check){
  let best=initial,reason='limit'
  const attempts=[],seen=new Set([initial.report.source])
  for(const r of ledger.records)if(r.run===initial.report.run){seen.add(r.before);seen.add(r.after)}
  while(ledger.records.length<3){
    const before=best.report
    if(!before.issues.length){reason='complete';break}
    const plan=await next(best)
    if(!plan){reason='no-supported-change';break}
    const signature=digest({input:before.input,issues:[...signatures(before)].sort(),plan:plan.signature})
    if(ledger.records.some(r=>r.signature===signature)){reason='repeated-fix';break}
    const finish=await ledger.reserve({signature,before:before.source,targets:plan.targets})
    let candidate
    try{
      candidate=await check(best,plan,ledger.records.length)
      const after=candidate.report
      ensure(before.input===after.input&&before.run===after.run,'Changed baseline')
      reason=after.source===before.source?'no-progress':seen.has(after.source)?'cycle':progress(before,after)
      seen.add(after.source)
    }catch{reason='attempt-failed'}
    const result={accepted:reason==='improved',reason,after:candidate?.report.source||null,
      remaining:candidate?.report.issues.length??before.issues.length}
    await finish(result)
    attempts.push({...result,targets:plan.targets})
    if(!result.accepted)break
    best=candidate
    if(!best.report.issues.length){reason='complete';break}
    if(ledger.records.length===3)reason='limit'
  }
  if(!best.report.issues.length)reason='complete'
  return {best,attempts,reason,used:ledger.records.length,remaining:3-ledger.records.length}
}
