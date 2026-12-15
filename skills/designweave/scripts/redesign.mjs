import {pathToFileURL} from 'node:url'
import {ensure,json} from './spec-model.mjs'
import {input,scope} from './redesign-core.mjs'

const usage=`node SKILL/scripts/redesign.mjs
  scope BRIEF.json                  classify intent, no writes
Use - for a JSON request on stdin.`
export async function main(args){
  const [cmd,...rest]=args
  if(!cmd||cmd==='--help')return usage
  if(cmd==='scope'){
    ensure(rest.length===1,usage)
    return scope(await input(rest[0]))
  }
  throw Error(usage)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const result=await main(process.argv.slice(2))
    process.stdout.write(typeof result==='string'?result+'\n':json(result))
    if(result?.status==='failed')process.exitCode=1
    if(result?.status==='unverified'||result?.status==='stale')process.exitCode=2
  }catch(error){
    console.error('redesign:',error.message)
    process.exitCode=2
  }
}
