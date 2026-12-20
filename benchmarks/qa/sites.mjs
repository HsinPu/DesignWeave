// Preserve the original operation contracts. Report visual gaps separately from replay success.
import {readFile,mkdtemp,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {snapshot,starter} from '../../skills/designweave/scripts/qa-plan.mjs'
import {measure} from '../../skills/designweave/scripts/qa-run.mjs'
import {copyInputs} from '../../skills/designweave/scripts/qa-session.mjs'
import {report} from '../../skills/designweave/scripts/qa-report.mjs'
import {decide} from '../../skills/designweave/scripts/qa-decision.mjs'
import {writeNew} from '../../skills/designweave/scripts/spec-io.mjs'
import {digest,json} from '../../skills/designweave/scripts/spec-model.mjs'

// A shadow host makes several cells unverified. Keep all target-level findings,
// including a second reason in the same cell, and the measured keyboard path.
function reviewPoint({point,rows,images,gaps,facts}){
  assert.equal(facts.partial,false)
  assert.ok(images.length>0)
  assert.deepEqual(gaps,[])
  const issues={}
  for(const {rule,status,why} of rows)if(status!=='passed'){
    const key=rule+' '+why
    issues[key]=(issues[key]??0)+1
  }
  const targets=rows.map(({rule,status,why,target,actual})=>
    JSON.stringify([rule,status,why,target,why==='tab-traversal'?actual:null])).sort()
  return {size:point.size,stage:point.stage.id,controls:facts.items.length,issues,targets:digest(targets)}
}

await mkdir('.artifacts',{recursive:true})
const dir=await mkdtemp(resolve('.artifacts','qa-examples-'))
console.log('Local reports',dir)
const results=[]
for(const [id,profile,goal] of [
  ['beacon','monitoring','監控篩選、主機詳情與告警確認'],
  ['keyring','login','模擬登入、取消、備用方式與登出'],
  ['claims','admin','核准、退回、依群組篩選與查閱'],
  ['cutline','editor','剪輯、字幕、調整順序與匯出摘要']
]){
  const check=JSON.parse(await readFile('examples/'+id+'/check.json','utf8'))
  const plan={...starter(check),profiles:[profile],data:'synthetic',design:{sampleBackground:true}}
  plan.tasks[0].goal=goal
  const original=await snapshot(plan,process.cwd())
  const root=join(dir,id+'-site'),out=join(dir,id+'-evidence')
  await copyInputs(root,original.assets)
  const run=await measure(plan,{root,out,driverRoot:process.cwd()})
  const judged=decide(run)
  const functional=judged.cells.filter(c=>c.rule==='REG-01')
  const item={id,source:original.id,browser:run.inputs.browser,replay:run.inputs.original,
    required:check.sizes.length*check.cases.length,passed: functional.filter(i=>i.status==='passed').length,
    status:judged.status,counts:judged.counts,rules:[...new Set(judged.findings.map(f=>f.rule))]}
  console.log(item)
  await report(out,join(dir,id+'-report'),{root})
  assert.equal((await snapshot(plan,process.cwd())).id,original.id)
  results.push({...item,points:run.records.map(reviewPoint)})
}
await writeNew(dir,{'cases.json':json(results)})
assert.ok(results.every(r=>r.passed===r.required&&r.replay==='passed'))
// Preserve the observed gaps separately from the original operation gate. A new failure or
// missing measurement must never count as the same result merely because a click still works.
// cases.json remains the original Q9 evidence, before product workbenches shipped.
const expected=JSON.parse(await readFile(new URL('./product-cases.json',import.meta.url),'utf8'))
const outcome=({browser,...result})=>result
assert.deepEqual(results.map(outcome),expected.map(outcome),'Inspect the new private reports against the reviewed examples')
