// Only a freshly generated disposable sibling can be interrupted here.
import {rehearseStructural} from '../skills/designweave/scripts/sr-run.mjs'
const [root,work]=process.argv.slice(2)
const r=await rehearseStructural({root,work,driverRoot:process.cwd(),synthetic:true,
  request:'使用 DesignWeave 全自動重構網站',rehearsalStep:({stage,index})=>{
    // The new child is on disk, the completed event has deliberately not been recorded.
    if(stage==='published'&&index===0)process.exit(75)
  }})
throw Error(JSON.stringify(r))
