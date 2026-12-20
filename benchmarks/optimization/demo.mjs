import {pressTour} from './press-tour.mjs'
import {checkPress} from './press-check.mjs'
import {fixture,request} from './controls.mjs'
import {runOptimization} from '../../skills/designweave/scripts/op-run.mjs'
import {readFile,mkdtemp,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

async function press(){
  const root=await mkdtemp(join(tmpdir(),'designweave-press-'))
  for(const name of ['index.html','visit.html','booking.js','press.css','DESIGN.md']){
    const bytes=await readFile(new URL('press/'+name,import.meta.url))
    await writeFile(join(root,name),bytes,{flag:'wx'})
  }
  return root
}
const args=process.argv.slice(2)
if(args.length&&(args.length!==1||args[0]!=='--press'))throw new Error('Use demo:optimization with optional --press')
const root=args.length?await press():await fixture()
const result=await runOptimization({root,driverRoot:process.cwd(),synthetic:true,request:request+'，先預覽'})
if(args.length&&result.acceptance?.passed){
  result.offlineChecks=await checkPress(root,result.candidate)
  result.comparison=await pressTour(root,result)
}
console.log(JSON.stringify({root,...result},null,2))
if(!result.acceptance?.passed||!result.report||result.files.length)process.exitCode=1
