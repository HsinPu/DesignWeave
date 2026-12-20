import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {rm,readFile,appendFile,writeFile} from 'node:fs/promises'
import {checkEvidence} from '../skills/designweave/scripts/op-report.mjs'
import {writeNew} from '../skills/designweave/scripts/spec-io.mjs'
import {digest,json,sha} from '../skills/designweave/scripts/spec-model.mjs'
import {readTree} from '../skills/designweave/scripts/auto-source.mjs'
import {request,fixture,css,source} from '../benchmarks/optimization/controls.mjs'
import {openOptimization,discover,declaredScope} from '../skills/designweave/scripts/op-scope.mjs'
import {projectTrial,passCriteria,projectResults} from '../skills/designweave/scripts/op-verify.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'

const scripts={typecheck:'do-not-run',build:'do-not-run'}
const inputs={'package.json':JSON.stringify({scripts}),'DESIGN.md':'Required pages: index.html, delivery.html'}
test('Optimization | check both exact copies through a trusted host, never through project scripts',async t=>{
  const root=await fixture(inputs),before=await source(root),phases=[]
  t.after(()=>rm(root,{recursive:true,force:true}))
  const opts={request,root,synthetic:true,driverRoot:process.cwd(),checks:async p=>{
    phases.push([p.phase,p.tasks])
    assert.notEqual(resolve(p.root),resolve(root))
    const body=await readFile(join(p.root,'desk.css'),'utf8')
    if(p.phase==='original')assert.equal(body,css)
    else await appendFile(join(p.root,'desk.css'),'/* stale */')
    return {phase:p.phase,source:p.source,results:p.tasks.map(name=>({kind:'task',name,exitCode:0}))}
  }}
  const ctx=await openOptimization(opts)
  t.after(async()=>{await dispose(ctx);await rm(ctx.work,{recursive:true,force:true})})
  ctx.scope=await discover(ctx,opts)
  assert.ok(ctx.scope.missing.includes('declared-page-required:delivery.html'))
  assert.deepEqual(ctx.scope.tasks,['typecheck','build'])
  const a=await projectTrial(ctx,'original',ctx.tree.sources)
  const copies=new Map(ctx.tree.sources)
  copies.set('desk.css',Buffer.from(css.replace('gap:2px','gap:8px')))
  const b=await projectTrial(ctx,'preview',copies)
  assert.equal(a.passed,true)
  assert.equal(b.passed,false)
  assert.notEqual(a.source,b.source)
  assert.deepEqual(phases,[['original',['typecheck','build']],['preview',['typecheck','build']]])
  assert.deepEqual(await source(root),before)
  const qa={missing:[],coverage:1,blocks:[],exit:0,cells:[{point:'p',rule:'GAP-01',status:'passed'}]}
  const ok={passed:true,total:3}
  const criteria={source:true,scope:[],stable:ok,behavior:ok,style:ok,pixels:ok,goals:true,baseline:qa,decision:qa}
  assert.deepEqual(passCriteria({...criteria,project:{before:a,after:b}}).blockers,['project-checks-required'])
})
test('Optimization | a boolean does not count as a trusted project test runner',async t=>{
  const root=await fixture(inputs),opts={root,request,driverRoot:process.cwd(),synthetic:true,checks:true}
  const ctx=await openOptimization(opts)
  t.after(async()=>{await dispose(ctx);for(const p of [root,ctx.work])await rm(p,{recursive:true,force:true})})
  ctx.scope=await discover(ctx,opts)
  assert.ok(ctx.scope.missing.includes('project-checks-required'))
  assert.equal((await projectTrial(ctx,'original',ctx.tree.sources)).passed,false)
})
test('Optimization | project notes can require more pages or roles but never grant file access',()=>{
  const rules=declaredScope([{text:[
    '- Required pages: index.html, /shop/cart.html, shop/cart.html#promo',
    '此共用元件需驗證： /checkout.html、receipt.htm',
    'Example pages: demo.html', 'Optional pages: retired.html',
    'Required: ../outside.html', 'Shared pages: https://example.invalid/pay.html',
    '- 必要角色： 店員、會計'
  ].join('\n')}])
  assert.deepEqual(rules.pages,['index.html','shop/cart.html','shop/cart.html#promo','checkout.html','receipt.htm'])
  assert.deepEqual(rules.roles,['店員','會計'])
})
test('Optimization | evidence validation rejects changed round notes and missing focus captures before handoff',async t=>{
  const root=await fixture(),opts={root,request,driverRoot:process.cwd(),synthetic:true}
  const ctx=await openOptimization(opts)
  t.after(async()=>{await dispose(ctx);for(const p of [root,ctx.work])await rm(p,{recursive:true,force:true})})
  ctx.tree=await readTree(root)
  const evidence={receipt:'approved',source:ctx.tree.id,better:true,goal:true,reasons:[]}
  const round={...evidence,name:'round-1',evidence:digest(evidence)}
  ctx.rounds=[round]
  const image=Buffer.from('fixture-only'),hash=sha(image)
  ctx.proof={pixels:{results:[{state:'focus',before:hash,after:hash}]}}
  const file='rounds/round-1.json'
  await writeNew(ctx.work,{[file]:json(evidence),'verification.json':json(ctx.proof),['focus/'+hash+'.png']:image})
  await checkEvidence(ctx)
  await writeFile(join(ctx.work,file),json({...evidence,goal:false}))
  await assert.rejects(checkEvidence(ctx),/Changed repair/)
  await writeFile(join(ctx.work,file),json(evidence))
  const png=join(ctx.work,'focus',hash+'.png')
  await appendFile(png,'mismatch')
  await assert.rejects(checkEvidence(ctx),/Changed keyboard/)
  await rm(png)
  await assert.rejects(checkEvidence(ctx))
})

test('Optimization | reject a modified, expanded, renamed or incomplete delivered site even when receipts are intact',async t=>{
  const root=await fixture(),opts={root,request,driverRoot:process.cwd(),synthetic:true},ctx=await openOptimization(opts)
  t.after(async()=>{await dispose(ctx);for(const p of [root,ctx.work])await rm(p,{recursive:true,force:true})})
  const path=join(ctx.qa,'round-1','site')
  const assets=new Map([['index.html',Buffer.from('Welcome')],['styles/read.css',Buffer.from('p{color:#123456}')]])
  ctx.item={name:'round-1',path,view:{assets}}
  await writeNew(path,Object.fromEntries(assets))
  await checkEvidence(ctx)
  const css=join(path,'styles','read.css'),newFile=join(path,'styles','added.css')
  await appendFile(css,'/* changed */')
  await assert.rejects(checkEvidence(ctx),/Preview bytes changed/)
  await writeFile(css,assets.get('styles/read.css'))
  await writeFile(newFile,'/* extra */')
  await assert.rejects(checkEvidence(ctx),/Preview contents changed/)
  await rm(css)
  await assert.rejects(checkEvidence(ctx),/Preview contents changed/)
  await rm(newFile)
  await assert.rejects(checkEvidence(ctx),/Preview contents changed/)
})

test('Optimization | project results bind all required checks to the exact phase and snapshot',()=>{
  const proof={tasks:['typecheck','build'],tests:['test/valid.test.js'],phase:'original',source:'copy-a'}
  const results=[{kind:'task',name:'typecheck',exitCode:0},{kind:'task',name:'build',exitCode:0},
    {kind:'test',name:'test/valid.test.js',exitCode:0}]
  const receipt={phase:proof.phase,source:proof.source,results}
  const check=r=>projectResults(proof,r)
  assert.deepEqual(check({...receipt,results:[...results].reverse()}),results)
  for(const r of [true,null,{}, {...receipt,phase:'preview'},{...receipt,source:'copy-b'},
    {...receipt,results:results.slice(1)},{...receipt,results:[results[0],...results.slice(0,2)]},
    {...receipt,results:[...results.slice(0,2),{...results[2],exitCode:'0'}]}])assert.equal(check(r),null)
  const withLogs=results.map(row=>({...row,output:'private trace'}))
  assert.deepEqual(check({...receipt,results:withLogs}),results)
  const failure=check({...receipt,results:[results[0],{...results[1],exitCode:2},results[2]]})
  assert.equal(failure[1].exitCode,2)
})

test('Optimization | capture non-authorizing bounds without raw commands, workstation paths or private data',async t=>{
  const root=await fixture(),budget={rounds:1,seconds:33}
  const ctx=await openOptimization({request:request+'，只檢查',root,budget})
  t.after(async()=>{ctx.access.close();await dispose(ctx);for(const p of [root,ctx.work])await rm(p,{recursive:true,force:true})})
  const file=join(ctx.work,'request.json')
  const bytes=await readFile(file,'utf8'),record=JSON.parse(bytes)
  assert.deepEqual(record,ctx.request)
  assert.ok(!bytes.includes(request)&&!bytes.includes(JSON.stringify(resolve(root)).slice(1,-1)))
  assert.equal(record.mode,'audit')
  assert.equal(record.relative,'.')
  assert.equal(record.data,'unconfirmed')
  assert.equal(record.limits.rounds,1)
  assert.equal(record.dynamic,true)
  assert.equal(record.limits.screens,5000)
  budget.seconds=999
  assert.equal(ctx.deadline-ctx.started,33000)
  await checkEvidence(ctx)
  await writeFile(file,json({...record,mode:'optimize'}))
  await assert.rejects(checkEvidence(ctx),/Stale request.json/)
  await assert.rejects(ctx.access.check('write'),/read only/)
  await assert.rejects(openOptimization({request,root,budget:{seconds:'private'}}),/Invalid optimization budget/)
  await assert.rejects(openOptimization({request,root,budget:{rounds:4}}),/Invalid optimization budget/)
  const next=await openOptimization({request,root,budget:{screens:120},synthetic:true})
  t.after(async()=>{next.access.close();await dispose(next);await rm(next.work,{recursive:true,force:true})})
  assert.equal(next.request.limits.screens,120)
  assert.equal(next.request.dynamic,false)
  assert.equal(next.request.data,'synthetic')
  assert.notEqual(record.claim,next.request.claim)
  assert.notEqual(record.site,next.request.site)
})
