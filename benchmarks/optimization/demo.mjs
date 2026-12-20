import {fixture,request} from './controls.mjs'
import {runOptimization} from '../../skills/designweave/scripts/op-run.mjs'

const root=await fixture()
const result=await runOptimization({root,driverRoot:process.cwd(),synthetic:true,request:request+'，先預覽'})
console.log(JSON.stringify({root,...result},null,2))
if(!result.acceptance?.passed||!result.report||result.files.length)process.exitCode=1
