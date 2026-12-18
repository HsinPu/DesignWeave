import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {json} from './spec-model.mjs'
import {inventory} from './auto-spec-scope.mjs'
import {intent} from './auto-spec-intent.mjs'

const usage=`Usage: node auto-spec.mjs
  intent "ORIGINAL REQUEST"
  scan PROJECT "ORIGINAL REQUEST" [RELATIVE-ENTRY]
  Use only for an explicit user request. No application commands are run.`

export async function main([op,...args]){
  if(!op||op==='--help')return {usage}
  if(op==='intent'&&args.length===1)return intent(args[0])
  if(op==='scan'&&[2,3].includes(args.length))return inventory(...args)
  throw Error(usage)
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const result=await main(process.argv.slice(2))
    process.stdout.write(result.usage?result.usage+'\n':json(result))
  }catch(e){
    console.error('Auto Spec: '+e.message)
    process.exitCode=2
  }
}
