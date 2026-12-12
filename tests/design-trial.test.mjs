import {chromium} from 'playwright'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {briefs,fields,behavior,order} from '../benchmarks/design/prompt.mjs'
import {conditions} from '../benchmarks/design/criteria.mjs'
import {assess} from '../benchmarks/design/assess.mjs'
import {baselines,inspect,launchOptions} from '../benchmarks/design/browser.mjs'

function reference(task){
  const initial=values=>Object.fromEntries(Object.entries(values).map(([k,v])=>[k,conditions[task.id][k]||v[0]]))
  return {title:task.topic,lead:'請先閱讀以下說明，再選擇需要處理的項目。',hint:'操作期間可以返回確認。',cta:'繼續操作',
    ...initial(fields),ink:'#1e2b3a',paper:'#ffffff',accent:task.accent||'#13462b',flow:initial(behavior[task.family]),
    use:[],note:'測試用的本機元件，依簡報確認。'}
}
const evaluate=(task,spec)=>assess(task,{read:{sources:[]},ms:1000,completion:300,output:JSON.stringify(spec)})

test('counterbalanced pairings and strict declarative outputs',()=>{
  const trials=order()
  assert.equal(trials.length,72)
  assert.equal(new Set(trials.map(t=>t.task.id+t.seed+t.mode)).size,72)
  for(const mode of ['A','B','C'])for(const position of [0,1,2])
    assert.equal(trials.filter((t,i)=>t.mode===mode&&i%3===position).length,8)
  const task=briefs[1], spec=reference(task)
  assert.ok(evaluate(task,{...spec,ink:'red; font:foo'}).errors.includes('invalid-component'))
  assert.ok(evaluate(task,{...spec,face:'sans'}).conflicts.includes('face'))
  assert.ok(evaluate(task,{...spec,ink:'#eeeeee'}).errors.includes('text-contrast'))
  assert.ok(evaluate(task,{...spec,title:'小暑花房'}).flags.includes('copy-title'))
  assert.ok(evaluate(task,{...spec,use:['unknown/detail']}).warnings.length)
  assert.ok(!Object.hasOwn(evaluate(task,{...spec,onload:'unknown'}).spec,'onload'))
})
test('twelve controls pass and six independent faults are visible',async()=>{
  const browser=await chromium.launch(launchOptions)
  try{
    const bases=await baselines(browser)
    for(const task of briefs){
      const {spec,errors,conflicts}=evaluate(task,reference(task))
      assert.deepEqual(errors,[],task.id)
      assert.deepEqual(conflicts,[],task.id)
      const checks=await inspect(browser,task,spec,bases)
      assert.ok(checks.every(c=>!c.issues.length&&c.protected==='passed'),task.id+JSON.stringify(checks))
    }
    for(const [i,key,value] of [[0,'back','clear'],[1,'focus','first'],[2,'invalid','reset'],
      [3,'switch','forget'],[4,'draft','clear'],[5,'retry','lastSuccess']]){
      const task=briefs[i], spec=reference(task)
      spec.flow[key]=value
      const checks=await inspect(browser,task,spec,bases)
      assert.ok(checks.every(c=>c.issues.length>0&&c.protected==='passed'),task.id+JSON.stringify(checks))
    }
  }finally{await browser.close()}
})
test('anonymous order, ties, vetoes, cost and denominator are independent gates',async()=>{
  const {decide,median,preference}=await import('../benchmarks/design/report.mjs')
  assert.equal(preference('BAC','2>1=3','B','A'),-1)
  assert.equal(preference('CAB','1=3>2','C','B'),0)
  assert.equal(preference('BCA','1>2>3','C','A'),1)
  assert.throws(()=>preference('CAB','1>1>3','A','C'))
  assert.equal(median([1,4,8,3]),3.5)
  assert.equal(median([1,null,3]),null)
  const a={ms:400,tokens:800,protected:48,conflicts:0,copyFlags:0,unverified:0,success:20}
  const b={...a,ms:500,tokens:1000,success:22}
  assert.equal(decide(a,b,0).promote,true)
  assert.equal(decide(a,a,7).promote,false)
  assert.equal(decide(a,a,8).promote,true)
  for(const override of [{success:19},{tokens:null},{ms:501},{tokens:1001},{protected:47},
    {conflicts:1},{copyFlags:1},{unverified:1}]){
    assert.equal(decide(a,{...b,...override},12).promote,false)
  }
})

test('published trial is replayable without prompts or model outputs',async()=>{
  const {summarize}=await import('../benchmarks/design/report.mjs')
  const report=JSON.parse(await readFile('benchmarks/results/design-trial.json','utf8'))
  assert.deepEqual(summarize(report,report.votes),report.summary)
  for(const row of report.results){
    for(const key of ['output','messages','prompt','headers','authorization'])assert.ok(!Object.hasOwn(row,key))
    assert.ok(row.read.caseBytes<=12*1024)
    if(row.mode==='C'){
      const light=report.results.find(v=>v.mode==='B'&&v.task===row.task&&v.repeat===row.repeat)
      assert.deepEqual(row.read.sources.map(({line,excerpt,...rest})=>rest),light.read.sources)
      assert.equal(row.read.images.length,row.read.sources.length)
    }else assert.deepEqual(row.read.images,[])
  }
})
