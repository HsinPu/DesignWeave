import assert from 'node:assert/strict'
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {manage} from '../../tools/install.mjs'
import {monitor} from './monitor.mjs'
import {directions} from './directions.mjs'

// A new local sandbox every time. Never use a caller's project as the demo target.
await mkdir('.artifacts',{recursive:true})
const project=await mkdtemp(resolve('.artifacts','beacon-redesign-'))
console.log('Local demo:',project)
const {target,version}=await manage('install',project)
const {main}=await import(pathToFileURL(join(target,'scripts','redesign.mjs')))
const {main:spec}=await import(pathToFileURL(join(target,'scripts','spec.mjs')))
const {css,contract}=await monitor(project)
const expected=contract.plan.cases.length*contract.plan.sizes.length
process.chdir(project)
const work='.artifacts/review'
const run=(op,...params)=>main([op,work,...params])
const original=await readFile(css)
await run('init','brief.json')
await run('guard','contract.json')
const base=await run('baseline')
console.log('Baseline:',base)
assert.equal(base.status,'passed')
assert.equal(base.checks,expected)
assert.deepEqual(base.counterexamples,[{flow:'ack-db',status:'passed'}])
const proposal=await run('propose',await directions(project))
console.log('Comparison:',proposal.index,proposal.options)
assert.equal(proposal.status,'passed')
assert.deepEqual(proposal.options.map(o=>o.id),['A','B','C'])
const decision={schemaVersion:1,proposal:proposal.id,hash:proposal.hash,choice:'C',by:'assistant',scope:'site',
  reason:'本機示範指定核對資料庫。C 讓這台主機與讀值優先顯示，其餘事件仍然可以操作。',
  rules:['確認按鈕鄰近主機與原因','分開表示健康狀態與事件確認結果'],
  questions:['更多告警是否適合密集清單？','切換任務時如何選出主要主機？']}
await writeFile('decision.json',JSON.stringify(decision,null,2)+'\n',{flag:'wx'})
await run('select','decision.json')
assert.equal((await run('apply','pilot')).preview,true)
assert.deepEqual(await readFile(css),original)
let verification
for(const op of ['apply','undo','apply']){
  assert.equal((await run(op,'pilot','--write')).changed,true)
  assert.equal((await readFile(css)).equals(original),op==='undo')
  verification=await run('verify')
  console.log(op,verification.status,verification.checks,verification.report)
  assert.equal(verification.status,'passed')
  assert.equal(verification.checks,expected)
}
const state=await run('status')
assert.deepEqual(state.unassigned,[])
assert.equal(state.unknown,0)
assert.equal(state.verified,'passed')
const check=await spec(['check',join(work,'spec'),'--plan',join(work,'checks.json')])
assert.ok(check.consistent)
assert.equal(check.layout,'SP-07')
assert.equal(check.acceptance,contract.flows.length)
assert.deepEqual(check.uncovered,[])
assert.equal(check.record.status,'passed')
const report=await run('report')
const summary=await run('report','--share','.artifacts/counts')
assert.equal(report.status,'passed')
assert.equal(report.total,expected)
assert.deepEqual(summary.counts,report.counts)
console.log(JSON.stringify({version,baseline:base.checks,compared:expected*proposal.options.length,
  verified:report.counts,requirements:check.requirements,uncovered:check.uncovered,
  comparison:proposal.index,spec:verification.spec,report:report.path,
  summary:summary.path,demo:join(project,'examples/beacon/index.html')+'#alerts'},null,2))
