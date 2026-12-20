import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {ensure,json} from './spec-model.mjs'
import {classify} from './auto-intent.mjs'
import {prepare} from './auto-plan.mjs'
import {mapSite} from './sr-map.mjs'
import {explore} from './sr-study.mjs'
import {compareSite} from './sr-match.mjs'
import {planSite} from './sr-plan.mjs'
import {draftSite} from './sr-variants.mjs'
import {runStructural,rehearseStructural} from './sr-run.mjs'
import {restoreStructural} from './sr-transaction.mjs'
import {dispose} from './auto-build.mjs'
import {proposals} from './auto-design.mjs'
import {compare} from './auto-compare.mjs'
import {choose} from './auto-select.mjs'
import {applyVerified,restoreAuto} from './auto-recover.mjs'
import {deliver} from './auto-report.mjs'

export {restoreAuto}
export async function runAuto(options={}){
  const intent=classify(options.request,options.source)
  if(!intent.write)return {status:'not-started',route:intent.route,files:[]}
  ensure(options.structural===undefined||typeof options.structural==='boolean','Choose a supported redesign mode')
  if(options.structural===true)return runStructural(options)
  ensure(!options.assistant,'The local exchange requires structural preview')
  const update=phase=>options.progress?.(phase)
  let ctx,pick,outcome
  try{
    update('baseline')
    ctx=await prepare(options)
    update('compare')
    const variants=await proposals(ctx,undefined,options.layout)
    const result=await compare(ctx,options,variants)
    if(result.reason)outcome={status:'unchanged',reason:result.reason}
    else{
      update('select')
      pick=await choose(ctx,result)
      update('apply')
      outcome=await applyVerified(ctx,pick,options)
    }
  }catch(error){
    outcome={status:pick?'restore-unverified':'unchanged',reason:error.message}
  }
  if(!ctx)return {...outcome,files:[]}
  try{
    let report,reportError
    try{report=await deliver(ctx,pick,outcome)}catch(error){reportError=error.message}
    return {...outcome,...ctx.flagship?{patterns:ctx.flagship.use.map(p=>p.pattern)}:{},choice:pick?.item.id,version:pick?.item.name,work:ctx.work,report,reportError,
      files:outcome.status==='applied'?pick.item.design.files:outcome.remaining||[],
      routes:ctx.plan.routes,rounds:ctx.attempts?.filter(i=>i.parent).length??0}
  }finally{await dispose(ctx)}
}
export async function main(args,onWorkspace){
  const [cmd,...rest]=args
  const methods={run:runAuto,explore,match:compareSite,plan:planSite,draft:draftSite,verify:runStructural,rehearse:rehearseStructural}
  const inspection=['route','restore','map','restore-structural'].includes(cmd)
  ensure(inspection||Object.hasOwn(methods,cmd),'Expected run, route, map, explore, match, plan, draft, verify, rehearse, restore-structural or restore')
  const structural=cmd==='run'?rest.includes('--structural'):!inspection
  const options={onWorkspace},seen=new Set()
  const names={...structural||['map','restore-structural'].includes(cmd)?{parser:'parserRoot'}:{},request:'request',root:'root',work:'work',driver:'driverRoot',toolchain:'toolchain'}
  for(let i=0;i<rest.length;i++){
    const flag=rest[i],key=flag.slice(2)
    ensure(flag.startsWith('--')&&!seen.has(key),'Use each named option once')
    seen.add(key)
    if(key==='structural'&&(cmd==='run'||cmd==='rehearse'))options.structural=true
    else if(key==='assistant'&&structural)options.assistant=true
    else if(key==='no-cases'&&structural)options.skip=true
    else if(key==='synthetic'&&(!inspection||cmd==='restore-structural'))options.synthetic=true
    else if(key==='write'&&['restore','restore-structural'].includes(cmd))options.write=true
    else{
      ensure(Object.hasOwn(names,key)&&rest[i+1]&&!rest[i+1].startsWith('--'),'Missing or unsupported '+flag)
      const value=rest[++i]
      options[names[key]]=key==='request'?value:resolve(value)
    }
  }
  if(cmd==='map'){
    ensure([...seen].every(k=>['root','parser','driver'].includes(k)),'Map is read only')
    return mapSite(options.root||process.cwd(),options)
  }
  if(cmd==='restore-structural')return restoreStructural(options)
  if(cmd==='restore'){
    ensure(options.work&&!options.request,'Provide the private work directory for recovery')
    return restoreAuto(options.work,options)
  }
  ensure(options.request,'Pass the current direct request')
  if(cmd==='route')return classify(options.request)
  const stop=new AbortController()
  let halted=false
  const cancel=()=>{if(stop.signal.aborted)halted=true;stop.abort()}
  process.on('SIGINT',cancel)
  try{
    return await methods[cmd]({...options,signal:stop.signal,allowed:()=>!halted,
      progress:phase=>console.error('DesignWeave · '+phase)})
  }finally{process.off('SIGINT',cancel)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    // Confine Chromium logs and compiler side files to this standalone command's private folder.
    const result=await main(process.argv.slice(2),work=>process.chdir(work))
    console.log(json(result))
    if(result.reportError||result.status&&!(['restore','restore-structural'].includes(process.argv[2])?
      ['restored','preview','unchanged']:['applied','not-started','observed','compared','planned','retained','drafted','preview','rehearsed']).includes(result.status))
      process.exitCode=2
  }catch(error){console.error('DesignWeave:',error.message);process.exitCode=2}
}
