import {readFile,writeFile,mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {strict as assert} from 'node:assert'
import {measure} from '../../skills/designweave/scripts/qa-run.mjs'
import {decide} from '../../skills/designweave/scripts/qa-decision.mjs'
import {digest,json} from '../../skills/designweave/scripts/spec-model.mjs'
import {rules,weights} from '../../skills/designweave/scripts/qa-rules.mjs'
import {pair} from './reserve.mjs'
import {site} from './site.mjs'

const load=async name=>JSON.parse(await readFile(new URL(name,import.meta.url),'utf8'))
const config=await load('reserve.json'),vision=await load('vision-results.json')
const folder=await mkdtemp(join(tmpdir(),'dw-reserve-'))
console.log('Local receipt directory',folder)
const ids=config.pairs.map(p=>p[0])
assert.equal(new Set(ids).size,24)
assert.equal(new Set(config.pairs.map(p=>p[1])).size,8)
for(const code of Object.keys(weights))assert.equal(config.pairs.filter(p=>rules[p[2]].category===code).length,2)
const tasks=config.pairs.flatMap(p=>[true,false].map(bad=>({p,bad})))
const disjoint=tasks.filter(t=>t.p[2]!=='VIS-01').map(({p,bad})=>digest(pair(p,bad).files))
assert.equal(new Set(disjoint).size,disjoint.length)
const lock={pairs:digest(config),fixtures:digest(disjoint),visual:vision.receipt}
await writeFile(join(folder,'lock.json'),json(lock),{flag:'wx'})
let engine,browser
async function attempt({p,bad},index){
  const [name,profile,rule]=p
  const key=name+(bad?'-fault':'-normal')
  if(rule==='VIS-01'){
    const at=vision.images.findIndex(i=>i.profile===profile&&i.broken===bad)
    assert.ok(at>=0)
    const consensus=vision.passes.slice(0,2).every(pass=>pass.outcomes[at].result===vision.passes[2+index].outcomes[at].result)
    const result=consensus?vision.passes[2+index].outcomes[at].result:'unverified'
    return {key,rule,bad,result,exit:result==='passed'?0:result==='failed'?1:2,states:digest([vision.images[at],result])}
  }
  const {files,plan}=pair(p,bad)
  const ctx=await site(files,plan)
  const run=await measure(plan,ctx)
  const decision=decide(run)
  engine??=run.inputs.engine
  browser??=run.inputs.browser
  assert.equal(engine,run.inputs.engine)
  assert.equal(browser,run.inputs.browser)
  const cells=decision.cells.filter(c=>c.rule===rule)
  const failed=cells.some(c=>c.status==='failed')
  const result=failed?'failed':cells.length&&cells.every(c=>c.status==='passed')?'passed':'unverified'
  const states=digest(decision.cells.map(c=>[c.point,c.rule,c.status]).concat([decision.exit]))
  const item={key,rule,bad,result,exit:decision.exit,states}
  if(bad!==failed||!bad&&decision.exit!==0){
    console.log('Review',item,decision.findings.map(i=>[i.rule,i.why]),ctx.dir)
  }
  await writeFile(join(folder,index+'-'+key+'.json'),json({item,location:ctx.dir,receipt:run.receipt.id}),{flag:'wx'})
  return item
}
const results=[]
for(let i=0;i<config.runs;i++){
  const round=[]
  for(let j=0;j<tasks.length;j+=3)
    round.push(...await Promise.all(tasks.slice(j,j+3).map(t=>attempt(t,i))))
  results.push(round)
  console.log('Round',i+1,digest(round))
}
const rows=results[0],categories={}
for(const code of Object.keys(weights)){
  const group=rows.filter(r=>rules[r.rule].category===code)
  const hits=group.filter(r=>r.bad&&r.result==='failed').length
  const misses=group.filter(r=>r.bad&&r.result!=='failed').length
  const falseAlarms=group.filter(r=>!r.bad&&r.result==='failed').length
  const blocked=group.filter(r=>!r.bad&&r.exit!==0).length
  categories[code]={hits,misses,falseAlarms,blocked}
}
const sum=k=>Object.values(categories).reduce((n,row)=>n+row[k],0)
const precision=sum('hits')/(sum('hits')+sum('falseAlarms'))||0,recall=sum('hits')/(sum('hits')+sum('misses'))||0
const p0Misses=rows.filter(r=>r.bad&&rules[r.rule].level==='P0'&&(r.result!=='failed'||r.exit!==1)).length
const stable=results.every(r=>digest(r)===digest(rows))
const report={schemaVersion:1,lock,engine,browser,platform:process.platform,method:'22 live browser pairs and 2 pairs from the recorded blind image trials',
  units:'one predeclared rule per normal or fault fixture',rounds:results.map(digest),stable,precision,recall,p0Misses,categories,rows}
await writeFile(join(folder,'results.json'),json(report))
console.log({precision,recall,p0Misses,stable,blocked:sum('blocked'),folder})
assert.ok(precision>=config.minimumPrecision&&recall>=config.minimumRecall&&!p0Misses&&stable&&!sum('blocked'))
