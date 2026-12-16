import {loadRun} from './qa-evidence.mjs'
import {packet} from './qa-review.mjs'
import {measure,observedSummary} from './qa-run.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {ensure,json} from './spec-model.mjs'
import {readJSON} from './spec-io.mjs'
import {capabilities,readPlan,starter,validatePlan} from './qa-plan.mjs'

export async function main(args){
  const [command,...rest]=args
  const params=[],opts=new Map()
  for(let i=0;i<rest.length;i++){
    const k=rest[i]
    if(!k.startsWith('--')){params.push(k);continue}
    ensure(!opts.has(k),'Repeated flag '+k)
    ensure(['--root','--driver','--baseline','--origin'].includes(k)&&rest[i+1]&&!rest[i+1].startsWith('--'),'Invalid flag '+k)
    opts.set(k,rest[++i])
  }
  const root=resolve(opts.get('--root')||'.'),driverRoot=resolve(opts.get('--driver')||root)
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
  if(command==='run'&&params.length===2){
    const result=await measure(await readPlan(params[0]),{root,driverRoot,out:params[1],
      baseline:opts.get('--baseline'),origin:opts.get('--origin')})
    const summary=observedSummary(result)
    process.stdout.write(json(summary))
    return summary.exit
  }
  if(command==='plan'&&params.length===1&&!opts.has('--baseline')&&!opts.has('--origin')){
    const report=await capabilities(await readPlan(params[0]),root,driverRoot)
    process.stdout.write(json(report))
    return report.status==='ready'?0:2
  }
  throw Error('Usage: qa.mjs init CHECK [BUILD] | plan PLAN | run PLAN NEW [--baseline ORIGINAL] [--origin LOOPBACK] [--root SITE] [--driver PROJECT]')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{process.exitCode=await main(process.argv.slice(2))}
  catch(e){console.error('Design QA:',e.message);process.exitCode=2}
}
