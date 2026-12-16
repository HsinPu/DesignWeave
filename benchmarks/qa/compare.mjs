// Matched task comparison. Model sessions are external to this script and must supply genuine observations.
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {readJSON,writeNew,fresh} from '../../skills/designweave/scripts/spec-io.mjs'
import {json} from '../../skills/designweave/scripts/spec-model.mjs'
import {run} from '../../skills/designweave/scripts/check.mjs'
import {measure} from '../../skills/designweave/scripts/qa-run.mjs'
import {loadRun} from '../../skills/designweave/scripts/qa-evidence.mjs'
import {decide,compare} from '../../skills/designweave/scripts/qa-decision.mjs'
import {packet,validateAnswers} from '../../skills/designweave/scripts/qa-review.mjs'

const [op,folder,newDir]=process.argv.slice(2),demo=resolve(folder),dir=resolve(newDir)
const source=join(demo,'site'),history=await readJSON(join(demo,'demo.json'))
const candidate=join(demo,'session',history.selected,'site')
const plan=await readJSON(join(demo,'plan.json'))
const basic=await loadRun(join(demo,'session','baseline','qa'),{root:source})
assert.deepEqual(basic.errors,[])
plan.tasks[0].goal='接手處理器使用率超過九成的主機'
plan.tasks[0].review={question:'應選哪台主機？只回答畫面上的主機代號。',expected:'db-02',selector:'section'}
if(op==='prepare'){
  await fresh(dir)
  const started=Date.now()
  const exact=await run(plan.check,{root:source,out:join(dir,'original'),mode:'capture',driverRoot:process.cwd()})
  assert.equal(exact.status,'passed')
  await writeNew(dir,{'original.json':json({elapsedMs:Date.now()-started,screens:2*exact.cases.length})})
  for(const [name,root] of [['first',source],['second',candidate]]){
    const data=await measure(plan,{root,out:join(dir,name,'evidence'),driverRoot:process.cwd()})
    await packet(data,join(dir,name,'full'))
  }
  console.log('Prepared two isolated reviews. Use qa.mjs detail after each first pass.')
}else{
  assert.equal(op,'finish')
  async function inspect(name,root){
    const data=await loadRun(join(dir,name,'evidence'),{root})
    assert.deepEqual(data.errors,[])
    const [first,detail]=await Promise.all(['first','second'].map(k=>readJSON(join(dir,name,k+'.json'))))
    validateAnswers(data,detail,first)
    assert.equal(first.kind,'model')
    return {data,decision:decide(data,[{first,detail}]),model:first.model}
  }
  const before=await inspect('first',source),after=await inspect('second',candidate)
  const reference=decide(basic)
  assert.equal(before.data.inputs.source,basic.inputs.source)
  const initial=new Set(reference.findings.filter(f=>f.status==='failed').map(f=>f.rule))
  assert.deepEqual([...initial].sort(),['COL-01','GAP-01','TAP-01'])
  const changed=compare(before.decision,after.decision)
  assert.equal(after.decision.exit,0)
  assert.equal(before.decision.exit,1)
  const totals={screens:0,elapsedMs:0}
  for(const k of ['control',...Array.from({length:history.rounds},(_,i)=>'round-'+(i+1))]){
    const d=await readJSON(join(demo,'session',k,'qa','inputs.json'))
    totals.elapsedMs+=d.elapsedMs
    totals.screens+=d.screens
    if(k===history.selected)assert.equal(d.source,after.data.inputs.source)
  }
  const spend=({inputs})=>({elapsedMs:inputs.elapsedMs,screens:inputs.screens})
  const vision=spend(before.data),final=spend(after.data)
  const result={schemaVersion:1,source:basic.inputs.source,engine:basic.inputs.engine,browser:basic.inputs.browser,
    model:before.model,roles:plan.roles,known:[...initial],limit:3,
    scope:'One synthetic site. Time covers browser collection only. Model use counts actual full and detail answer sets, not tokens.',
    rows:[
      {method:'original',...await readJSON(join(dir,'original.json')),reviews:0,found:0,fixed:0,regressions:0,stop:'inspect-only'},
      {method:'measure',...spend(basic),reviews:0,found:initial.size,fixed:0,regressions:0,stop:'inspect-only'},
      {method:'visual',...vision,reviews:2,found:new Set(before.decision.findings.filter(i=>i.status==='failed').map(i=>i.rule)).size,
        fixed:0,regressions:0,stop:'inspect-only'},
      {method:'repair',elapsedMs:vision.elapsedMs+totals.elapsedMs+final.elapsedMs,
        screens:vision.screens+totals.screens+final.screens,reviews:4,found:initial.size,
        fixed:[...initial].filter(id=>changed.some(c=>c.rule===id&&c.change==='fixed')).length,
        regressions:changed.filter(c=>c.change==='new').length,rounds:history.rounds,stop:'target-met'}]}
  await writeNew(dir,{'summary.json':json(result)})
  console.log(result.rows)
}
