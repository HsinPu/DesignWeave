import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {captured,sample,site,brief} from './redesign-helper.mjs'
import {openRun} from '../skills/designweave/scripts/redesign-inventory.mjs'
import {baseline,based} from '../skills/designweave/scripts/redesign-evidence.mjs'
import {run as browserRun} from '../skills/designweave/scripts/check.mjs'

test('baseline captures two sizes twice and proves the same-total counterexample fails at the intended check',async t=>{
  const {base,work,root,run}=await captured(t)
  assert.equal(base.status,'passed')
  assert.deepEqual(base.counterexamples,[{flow:'ack',status:'passed'}])
  const ctx=await openRun(work,root)
  const verified=await based(ctx)
  const {reference,baselineDir}=verified
  assert.equal(reference.rows.length,4)
  assert.equal((await readdir(baselineDir)).filter(n=>n.endsWith('.png')).length,8)
  assert.deepEqual(verified.base.variable,[])
  await assert.rejects(run('baseline',work),/immutable/)
  const file=join(baselineDir,'ack-390x844-before.png')
  const image=await readFile(file)
  await writeFile(file,image.subarray(0,60))
  await assert.rejects(based(ctx),/Changed screenshot/)
  const damaged=await based(ctx,{tolerant:true})
  assert.deepEqual(damaged.reference.rows.map(r=>r.status),['unverified','passed','passed','passed'])
})
test('a wrong object can fail the intended assertion and its event payload together',async t=>{
  const s=sample()
  s.plan.cases[0].events={saved:['one']}
  const {root,work,put,run}=await site(t,brief,s)
  const page='site/index.html'
  const src=await readFile(join(root,page),'utf8')
  await put(page,src.replace("b.disabled=true","document.dispatchEvent(new CustomEvent('saved',{detail:b.id}));b.disabled=true"))
  await run('guard',work,'contract.json')
  const result=await run('baseline',work)
  assert.equal(result.status,'passed')
  const ctx=await based(await openRun(work,root))
  const file=join(work,ctx.base.negatives[0].ref.path,'report.json')
  const actual=JSON.parse(await readFile(file,'utf8'))
  for(const row of actual.cases)assert.deepEqual(row.issues.map(x=>x.reason),['step-3-text','event-mismatch'])
})
test('an unrunnable counterexample cannot certify an outcome check',async t=>{
  const s=sample()
  s.plan.sizes=[[390,844]]
  s.flows[0].counter.instead=['click','#missing']
  const {work,root,run}=await site(t,brief,s)
  await run('guard',work,'contract.json')
  const result=await baseline(await openRun(work,root))
  assert.equal(result.status,'failed')
  assert.equal(result.counterexamples[0].status,'failed')
  assert.ok(!(await readdir(work)).includes('baseline.json'))
})
test('changed fixtures stop capture and a missing resource stays unverified',async t=>{
  const s=sample()
  s.plan.files.pop()
  s.plan.sizes=[[390,844]]
  const {work,root,put,run}=await site(t,brief,s)
  await run('guard',work,'contract.json')
  const ctx=await openRun(work,root)
  const result=await baseline(ctx)
  assert.equal(result.status,'unverified')
  await put('site/index.html','changed')
  await assert.rejects(baseline(ctx),/Source changed/)
  assert.ok(!(await readdir(work)).includes('baseline.json'))
})
test('a target may change in a candidate but cannot drift during the original repeat',async t=>{
  const {root,put}=await site(t)
  const {plan}=sample()
  plan.sizes=[[390,844]]
  const out=join(root,'original')
  assert.equal((await browserRun(plan,{mode:'capture',root,out})).status,'passed')
  await put('site/ui.css','button{padding:18px}')
  const repeat=await browserRun(plan,{root,out:join(root,'repeat'),baseline:out,repeat:true})
  assert.equal(repeat.status,'failed')
  assert.equal(repeat.cases[0].protected,false)
  assert.ok(repeat.cases[0].issues.some(i=>i.reason==='protected-image'))
  assert.equal((await browserRun(plan,{root,out:join(root,'candidate'),baseline:out})).status,'passed')
})
