import {pathToFileURL} from 'node:url'
import {ensure,json} from './spec-model.mjs'
import {routeOptimization} from './op-intent.mjs'

export async function main(args){
  const [cmd,flag,request]=args
  ensure(cmd==='route'&&flag==='--request'&&args.length===3,'Expected route --request MESSAGE')
  return routeOptimization(request)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log(json(await main(process.argv.slice(2))))}
  catch(error){console.error('DesignWeave:',error.message);process.exitCode=2}
}
