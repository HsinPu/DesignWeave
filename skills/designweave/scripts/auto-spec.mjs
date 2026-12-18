import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {json} from './spec-model.mjs'
import {finish} from './auto-spec-deliver.mjs'
import {recover} from './auto-spec-transaction.mjs'
import {correct} from './auto-spec-repair.mjs'
import {trial} from './auto-spec-verify.mjs'
import {preflight,prepare,draftSummary} from './auto-spec-work.mjs'
import {select} from './auto-spec-select.mjs'
import {readJSON} from './spec-io.mjs'
import {browserSession} from './auto-spec-chrome.mjs'
import {inventory,local,projectPath,publicData,sensitive} from './auto-spec-scope.mjs'
import {intent} from './auto-spec-intent.mjs'

const usage=`Usage: node auto-spec.mjs
  intent "ORIGINAL REQUEST"
  doctor PROJECT
  scan PROJECT "ORIGINAL REQUEST" [RELATIVE-ENTRY]
  select PROJECT "ORIGINAL REQUEST" BRIEF.json [RELATIVE-ENTRY]
  preflight PROJECT "ORIGINAL REQUEST" BRIEF.json [RELATIVE-ENTRY]
  draft PROJECT "ORIGINAL REQUEST" BRIEF.json NEW-WORK [RELATIVE-ENTRY]
  review PROJECT "ORIGINAL REQUEST" BRIEF.json NEW-WORK [RELATIVE-ENTRY]
  repair PROJECT "ORIGINAL REQUEST" BRIEF.json WORK [RELATIVE-ENTRY]
  draft and review also accept --share FIRST-WORK after the last argument.
  finish PROJECT "ORIGINAL REQUEST" BRIEF.json WORK [RELATIVE-ENTRY]
  recover PROJECT WORK
  Use only for an explicit user request. No application commands are run.`

export async function main([op,...args]){
  if(!op||op==='--help')return {usage}
  if(op==='intent'&&args.length===1){
    publicData(args)
    return intent(args[0])
  }
  if(op==='doctor'&&args.length===1){
    const root=await projectPath(args[0])
    try{
      const browser=await browserSession(root,async({product,evaluate})=>await evaluate(()=>document.readyState)?product:null)
      if(browser)return {browser,status:'available'}
      return {status:'unverified',reason:'No supported system Chrome, Chromium or Edge installation was found.'}
    }catch{
      return {status:'unverified',reason:'Headless browser startup failed. If a sandbox blocks the browser, request host approval to repeat this local check. Keep protections enabled.'}
    }
  }
  if(op==='scan'&&[2,3].includes(args.length))return inventory(...args)
  if(op==='select'&&[3,4].includes(args.length)){
    const scope=await inventory(args[0],args[1],args[3])
    if(scope.status!=='ready')return {status:scope.status,entries:scope.entries}
    return select(scope,await readJSON(local(args[2])))
  }
  if(op==='preflight'&&[3,4].includes(args.length))return preflight(...args)
  if(op==='recover'&&args.length===2)return recover(...args)
  if(op==='finish'&&[4,5].includes(args.length))return finish(args)
  if(op==='repair'&&[4,5].includes(args.length))return correct(args)
  if(['draft','review'].includes(op)){
    const share=args.at(-2)==='--share'?args.splice(-2)[1]:undefined
    if(![4,5].includes(args.length))throw Error(usage)
    const input=[...args.slice(0,4),args[4],share]
    return op==='draft'?draftSummary(await prepare(...input)):trial(input)
  }
  throw Error(usage)
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const result=await main(process.argv.slice(2))
    if(process.argv[2]==='doctor'&&result.status!=='available')process.exitCode=2
    process.stdout.write(result.usage?result.usage+'\n':json(result))
  }catch(e){
    console.error('Auto Spec: '+(sensitive(e.message)?'Check the private inputs and local paths.':e.message))
    process.exitCode=2
  }
}
