import {report} from './qa-report.mjs'
import {apply,batch,undo} from './qa-apply.mjs'
import {startSession,session,summary,clearDeadLock,reserveReview,attachReview} from './qa-session.mjs'
import {repair,selectRound} from './qa-repair.mjs'
import {loadRun} from './qa-evidence.mjs'
import {readReviews,packet} from './qa-review.mjs'
import {decide} from './qa-decision.mjs'
import {measure,observedSummary} from './qa-run.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {ensure,json} from './spec-model.mjs'
import {readJSON} from './spec-io.mjs'
import {capabilities,draft,readPlan,starter,validatePlan} from './qa-plan.mjs'

export async function main(args){
  const [command,...rest]=args
  const params=[],opts=new Map()
  for(let i=0;i<rest.length;i++){
    const k=rest[i]
    if(!k.startsWith('--')){params.push(k);continue}
    ensure(!opts.has(k),'Repeated flag '+k)
    if(k==='--write'||k==='--share'){opts.set(k,true);continue}
    ensure(['--root','--driver','--baseline','--origin','--reviews','--baseline-reviews','--session','--spec'].includes(k)&&rest[i+1]&&!rest[i+1].startsWith('--'),'Invalid flag '+k)
    opts.set(k,rest[++i])
  }
  const root=resolve(opts.get('--root')||'.'),driverRoot=resolve(opts.get('--driver')||root)
  if(command==='report'&&params.length===2&&!opts.has('--origin')&&!opts.has('--write')&&!opts.has('--driver')){
    const result=await report(...params,{root,share:opts.has('--share'),spec:opts.get('--spec'),
      reviews:opts.get('--reviews'),baselineReviews:opts.get('--baseline-reviews'),work:opts.get('--session'),baseline:opts.get('--baseline')})
    process.stdout.write(json(result))
    return result.exit
  }
  ensure(!opts.has('--share')&&!opts.has('--session')&&!opts.has('--spec')&&!opts.has('--baseline-reviews'),'Report-only flag')
  if(['start','auto','try','choose','apply','batch','undo','history','reserve','review','unlock'].includes(command)){
    const [dir,arg,next,extra]=params
    const options={root,driverRoot,write:opts.has('--write'),origin:opts.get('--origin')}
    ensure(!opts.has('--reviews')&&!opts.has('--baseline')&&(!options.write||['apply','batch','undo','unlock'].includes(command))&&
      (!options.origin||command==='try'),'Invalid session flag')
    let result
    if(command==='start'&&params.length===2)result=await startSession(await readPlan(dir),arg,options)
    else if(command==='auto'&&params.length===2)result=await repair(dir,{...options,file:arg})
    else if(command==='try'&&params.length===3)result=await repair(dir,{...options,candidate:arg,reason:next})
    else if(command==='choose'&&params.length===2)result=await selectRound(dir,options,arg)
    else if(command==='apply'&&params.length===2)result=await apply(dir,{...options,approval:arg})
    else if(command==='batch'&&params.length===4)result=await batch(dir,{...options,approval:arg},next,extra)
    else if(command==='undo'&&params.length===1)result=await undo(dir,options)
    else if(command==='history'&&params.length===1)result=summary(await session(dir,{...options,recovery:true}))
    else if(command==='reserve'&&params.length===3)result=await reserveReview(dir,options,arg,Number(next))
    else if(command==='review'&&[3,4].includes(params.length))result=await attachReview(dir,options,arg,next,extra)
    else if(command==='unlock'&&params.length===1)result=await clearDeadLock(dir,options.write,options)
    else throw Error('Invalid session arguments. See references/qa.md')
    process.stdout.write(json(result))
    if(result.stop||result.verified===false||result.applied===false||result.verification&&result.verification.status!=='passed')return 1
    return result.exit??0
  }
  ensure(!opts.has('--write'),'Unexpected write flag')
  if(command==='draft'&&params.length===1&&[...opts.keys()].every(k=>k==='--root')){
    process.stdout.write(json(await draft(params[0],root)))
    return 0
  }
  if(command==='init'&&[1,2].includes(params.length)&&!opts.size){
    const plan=starter(await readJSON(params[0]),params[1]?await readJSON(params[1]):undefined)
    process.stdout.write(json(validatePlan(plan)))
    return 0
  }
  if(!opts.size&&(command==='blind'&&params.length===2||command==='detail'&&params.length===3)){
    const run=await loadRun(params[0])
    const brief=await packet(run,params.at(-1),command==='detail'?await readJSON(params[1],8*1024*1024):undefined)
    process.stdout.write(json({phase:brief.phase,images:brief.items.length}))
    return 0
  }
  if(command==='decide'&&params.length===1&&[...opts.keys()].every(k=>['--root','--reviews'].includes(k))){
    const run=await loadRun(params[0],{root})
    const reviews=opts.has('--reviews')&&!run.errors.length?await readReviews(run,opts.get('--reviews')):[]
    const decision=decide(run,reviews)
    process.stdout.write(json(decision))
    return decision.exit
  }
  if(command==='run'&&params.length===2&&!opts.has('--reviews')){
    const result=await measure(await readPlan(params[0]),{root,driverRoot,out:params[1],
      baseline:opts.get('--baseline'),origin:opts.get('--origin')})
    const summary=observedSummary(result),decision=decide(result)
    Object.assign(summary,{exit:decision.exit,status:decision.status,score:decision.score,counts:decision.counts})
    process.stdout.write(json(summary))
    return summary.exit
  }
  if(command==='plan'&&params.length===1&&!opts.has('--reviews')&&!opts.has('--baseline')&&!opts.has('--origin')){
    const report=await capabilities(await readPlan(params[0]),root,driverRoot)
    process.stdout.write(json(report))
    return report.status==='ready'?0:2
  }
  throw Error('Usage: qa.mjs draft ENTRY | init CHECK [BUILD] | plan PLAN | report RUN NEW [--share] | blind RUN NEW | detail RUN FIRST NEW | decide RUN [--reviews JSON] | run PLAN NEW [--baseline ORIGINAL] [--origin LOOPBACK] [--root SITE] [--driver PROJECT]')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{process.exitCode=await main(process.argv.slice(2))}
  catch(e){console.error('Design QA:',e.message);process.exitCode=2}
}
