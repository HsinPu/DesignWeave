import {pathToFileURL} from 'node:url'
import {ensure,json} from './spec-model.mjs'
import {resolve,join} from 'node:path'
import {readJSON} from './spec-io.mjs'
import {restoreAuto} from './auto-recover.mjs'
import {runOptimization,rehearseOptimization} from './op-run.mjs'
export {runOptimization,rehearseOptimization}
import {inspectStyle} from './op-style.mjs'
import {inspectSite} from './op-scope.mjs'
import {routeOptimization} from './op-intent.mjs'

export function parseOptions(rest,command){
  const names={root:'root',driver:'driverRoot',parser:'parserRoot',work:'work',toolchain:'toolchain',request:'request'}
  if(command==='rehearse')names.disposable='disposable'
  const options={},seen=new Set()
  for(let i=0;i<rest.length;i++){
    const flag=rest[i],key=flag.slice(2)
    ensure(flag.startsWith('--')&&!seen.has(key),'Expected a unique named option')
    seen.add(key)
    if(key==='write'&&command==='restore')options.write=true
    else if(key==='synthetic')options.synthetic=true
    else{
      ensure(Object.hasOwn(names,key)&&rest[i+1]&&!rest[i+1].startsWith('--'),'Unsupported or incomplete '+flag)
      const value=rest[++i]
      options[names[key]]=['request','disposable'].includes(key)?value:resolve(value)
    }
  }
  if(command==='restore')ensure(options.root&&options.work&&options.driverRoot&&options.synthetic&&!options.request,'Pass the exact target, private work directory and host to restore')
  else ensure(options.request,'Pass the original request')
  return options
}
export async function main(args){
  if(args[0]==='rehearse')return rehearseOptimization(parseOptions(args.slice(1),'rehearse'))
  if(args[0]==='restore'){
    const options=parseOptions(args.slice(1),'restore')
    ensure((await readJSON(join(options.work,'scope.json'))).optimization,'Use the matching optimization workspace')
    return restoreAuto(options.work,options)
  }
  if(args[0]==='run')return runOptimization(parseOptions(args.slice(1)))
  if(args[0]==='style')return inspectStyle(parseOptions(args.slice(1)))
  if(args[0]==='map')return inspectSite(parseOptions(args.slice(1)))
  const [cmd,flag,request]=args
  ensure(cmd==='route'&&flag==='--request'&&args.length===3,'Expected route --request MESSAGE')
  return routeOptimization(request)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log(json(await main(process.argv.slice(2))))}
  catch(error){console.error('DesignWeave:',error.message);process.exitCode=2}
}
