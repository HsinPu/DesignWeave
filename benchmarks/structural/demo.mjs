// Reproducible development example. Only the generated temporary site is in scope.
// The host supplies fixed tasks, so this does not measure an assistant's ability to discover them.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {access,readFile} from 'node:fs/promises'
import {host,warehouseAgent} from './sites.mjs'
import {monitorFiles,monitorAgent} from './monitor.mjs'
import {demoPage} from './demo-page.mjs'
import {runAuto} from '../../skills/designweave/scripts/auto-redesign.mjs'

const [kind='static',...extra]=process.argv.slice(2)
assert.ok(['static','react','typed','monitor'].includes(kind)&&!extra.length,'Choose static, react, typed or monitor')
const monitor=kind==='monitor'
const standalone=monitor||kind==='static'
const site=monitor?await host('static',await monitorFiles()):await host(kind)
const before=await site.hash()
const options={...site,assist:monitor?monitorAgent:warehouseAgent,structural:true}
if(standalone)delete options.toolchain
const result=await runAuto(options)
assert.equal(result.writesToInput,false)
assert.deepEqual(result.files,[])
assert.equal(before,await site.hash())
const location=folder=>join(folder,'index.html')
const variants={}
for(const name of result.attempts||[]){
  const folder=join(site.work,'copies',name)
  if(!/^[ABC]$/.test(name))continue
  await access(location(folder))
  variants[name]=standalone?location(folder):folder
}
const interactive=standalone&&result.status==='preview'?await demoPage(result,kind):undefined
console.log(JSON.stringify({
  interactive,fixture:(monitor?'GPU samples':'Synthetic order lines')+' · deterministic task provider',kind,
  original:standalone?location(site.root):site.root,variants,report:result.report,
  status:result.status,reason:result.reason,selection:result.choice,remaining:result.outstanding,
  tasks:result.tasks,references:result.references,usage:result.usage,writesToInput:result.writesToInput
},null,2))
assert.equal(result.status,'preview',result.reason)
assert.equal(result.reportError,undefined)
assert.deepEqual(Object.keys(variants),['A','B','C'])
assert.ok(result.references.some(r=>r.id===(monitor?'ops':'filters')&&r.axes.includes('operation')))
assert.deepEqual(result.tasks,monitor?['node07','node12']:['line01','line02'])
if(monitor){
  assert.equal(result.compared,3*86)
  assert.equal(result.references.length,1)
  assert.equal(result.references[0].flow,'ops-02')
  assert.deepEqual(result.references[0].axes,['operation'])
}
assert.ok(result.outstanding.includes('independent-visual-review'))
const decision=JSON.parse(await readFile(join(site.work,'decision.json')))
assert.ok(decision.attempts.some(a=>a.technical&&a.name===result.choice))
