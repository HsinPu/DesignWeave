import {pathToFileURL} from 'node:url'
import {ensure,json} from './spec-model.mjs'
import {resolve} from 'node:path'
import {runOptimization} from './op-run.mjs'
export {runOptimization}
import {inspectStyle} from './op-style.mjs'
import {inspectSite} from './op-scope.mjs'
import {routeOptimization} from './op-intent.mjs'

export function parseOptions(rest){
  const names={root:'root',driver:'driverRoot',parser:'parserRoot',work:'work',toolchain:'toolchain',request:'request'}
  const options={},seen=new Set()
  for(let i=0;i<rest.length;i++){
    const flag=rest[i],key=flag.slice(2)
    ensure(flag.startsWith('--')&&!seen.has(key),'Expected a unique named option')
    seen.add(key)
    if(key==='synthetic')options.synthetic=true
    else{
      ensure(Object.hasOwn(names,key)&&rest[i+1]&&!rest[i+1].startsWith('--'),'Unsupported or incomplete '+flag)
      const value=rest[++i]
      options[names[key]]=key==='request'?value:resolve(value)
    }
  }
  ensure(options.request,'Pass the original request')
  return options
}
export async function main(args){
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
