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
import {json} from '../../skills/designweave/scripts/spec-model.mjs'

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
  results.push(item)
}
await writeNew(dir,{'cases.json':json(results)})
assert.ok(results.every(r=>r.passed===r.required&&r.replay==='passed'))
// Preserve the observed gaps separately from the original operation gate. A new failure or
// missing measurement must never count as the same result merely because a click still works.
const expected=JSON.parse(await readFile(new URL('./cases.json',import.meta.url),'utf8'))
const outcome=({id,source,required,passed,status,counts,rules})=>({id,source,required,passed,status,counts,rules})
assert.deepEqual(results.map(outcome),expected.map(outcome),'Inspect the new private reports against the reviewed examples')
