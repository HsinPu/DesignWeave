import test from 'node:test'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {inventory} from '../skills/designweave/scripts/auto-spec-scope.mjs'
import {preflight,prepare,draftSummary} from '../skills/designweave/scripts/auto-spec-work.mjs'
import {verify} from '../skills/designweave/scripts/auto-spec-verify.mjs'
import {audit} from '../skills/designweave/scripts/auto-spec-audit.mjs'
import {fixture,localCase,httpCase} from './auto-spec-fixture.mjs'

test('AS9 | prose delimiters do not alter literal routes, parameters or actions',async t=>{
  const c=await fixture(t,{
    'README.md':'GET /v2/widgets: read\nPOST /v2/widgets:preview: inspect\nDELETE /teams/:item.\n`HEAD /ready:`\nOPTIONS /teams：查詢',
    'server/routes.js':'router.get("/literal:", inspect)\nrouter.post("/report.csv", exportFile)'
  })
  const paths=f=>c.scope.files.find(r=>r.source===f).hints.filter(h=>h.kind==='http').map(h=>[h.method,h.path])
  assert.deepEqual(paths('README.md'),[['GET','/v2/widgets'],['POST','/v2/widgets:preview'],
    ['DELETE','/teams/:item'],['HEAD','/ready:'],['OPTIONS','/teams']])
  assert.deepEqual(paths('server/routes.js'),[['GET','/literal:'],['POST','/report.csv']])
})

test('AS9 | the same cited toggle needs both directions for each documented keyboard input',async t=>{
  const c=await localCase(t)
  await writeFile(join(c.root,'BEHAVIOR.md'),'Enter or Space toggles the panel through native activation.')
  const scope=await inventory(c.root,c.request)
  const brief=structuredClone(c.brief)
  brief.input=scope.input
  brief.facts.push({id:'E2',source:'BEHAVIOR.md',line:1,claim:'Enter 和空白鍵均可來回切換。'})
  brief.rules[0].facts.push('E2')
  const checks=brief.rules[0].checks
  await c.save(brief)
  const problem=await preflight(c.root,c.request,c.file)
  assert.equal(problem.issues.filter(i=>i.code==='key-directions').length,2)
  assert.equal(problem.checked,false)
  assert.equal(problem.transitions[1].path,'FL-01#2')
  assert.equal(problem.transitions[1].guard,checks[1].given)
  checks[1].when='再按空白鍵'
  await c.save(brief)
  assert.equal((await preflight(c.root,c.request,c.file)).counts.keyboard.covered,0)
  checks[0].when='按 Enter 或空白鍵'
  checks[1].when='再按 Enter 或空白鍵'
  await c.save(brief)
  const after=await preflight(c.root,c.request,c.file)
  assert.deepEqual(after.issues,[])
  assert.deepEqual(after.counts.keyboard,{covered:2,applicable:2})
})

const readback=job=>({input:job.scope.input,source:job.trace.source,
  checks:job.doc.acceptance.map(a=>({id:a.id,verdict:'match',note:'Fixture only '+a.id}))})
const proof=(prompt,n,note)=>({id:prompt.id,...prompt.paths[n],verdict:'match',note})
test('AS9 | operations checks require two distinct traced paths, notes and matching acceptance IDs',async t=>{
  const c=await localCase(t),refs=['AC-01','AC-02']
  c.brief.writing=[{id:'OPS-1',type:'playbook',title:'分支驗證',intent:'驗證交付條件',refs,owner:'值班',
    signal:'開啟率',window:'一輪',target:95,total:20,bad:1,steps:[{check:'確認',evidence:'記錄',act:'展開',stop:'收合',refs}],
    escalation:'停止',resolve:'驗證'}]
  await c.save(c.brief)
  const job=await prepare(...c.args)
  const plan=draftSummary(job).probes
  assert.deepEqual(plan.map(p=>p.id),['OPS-1/release','OPS-1/stop'])
  const review=readback(job)
  const run=()=>verify(job,job.candidate,{browser:false,review})
  const first=await run()
  assert.equal(first.issues.filter(i=>i.code==='path-review').length,2)
  assert.deepEqual(first.counts.probes,{covered:0,applicable:2})
  review.probes=[proof(plan[0],0,'First path'),proof(plan[1],0,'Different note')]
  assert.equal((await run()).counts.probes.covered,1)
  review.probes[1]=proof(plan[1],1,'First path')
  assert.equal((await run()).counts.probes.covered,1)
  review.probes[1]=proof(plan[1],1,'Second path')
  review.probes[1].check='AC-01'
  assert.equal((await run()).counts.probes.covered,1)
  review.probes[1].check='AC-02'
  const last=await run()
  assert.deepEqual(last.counts.probes,{covered:2,applicable:2})
  assert.equal(last.status,'draft')
  assert.deepEqual(last.issues.map(i=>i.code),['browser'])
  review.probes[1].verdict='unknown'
  assert.equal((await run()).counts.probes.covered,1)
  review.probes[0].id=review.probes[1].id
  await assert.rejects(run(),/duplicate probe/)
})

test('AS9 | paired event directions require separate policy and delivery evidence tied to messages',async t=>{
  const c=await httpCase(t),refs=['AC-01','AC-07']
  const topic={id:'EVENT-IN',type:'event',title:'請求',intent:'收到查詢工作',refs,channel:'catalog.read',
    name:'Read',action:'receive',correlation:'job',fields:[{name:'job',type:'string',required:true,rule:'工作代號',example:'jr1'}],
    deliveries:[{eventId:'J1',revision:1,result:'取得',reason:'首次請求',refs}],retry:'送件端先重查'}
  const reply={...topic,id:'EVENT-OUT',action:'send',channel:'catalog.report',name:'Report',title:'送出結果'}
  c.brief.writing=[topic,reply]
  await c.save(c.brief)
  const inspect=()=>preflight(c.root,c.request,c.file)
  assert.ok((await inspect()).issues.some(i=>i.code==='event-direction'))
  reply.retry='送出端回報失敗後不重寫'
  await c.save(c.brief)
  assert.ok((await inspect()).issues.some(i=>i.code==='event-direction'))
  reply.deliveries=[{eventId:'J2',revision:1,result:'回報',reason:'通知訂閱者',refs}]
  await c.save(c.brief)
  const preview=await inspect()
  assert.ok(!preview.issues.some(i=>i.code==='event-direction'))
  assert.equal(preview.transitions[1].messages[0].label,'410 CURSOR_EXPIRED')
  const job=await prepare(...c.args)
  assert.deepEqual(audit(job,job.doc).counts.directions,{covered:1,applicable:1})
  const plan=draftSummary(job).probes
  assert.equal(plan.length,2)
  const review=readback(job)
  review.probes=[proof(plan[0],0,'Successful action'),proof(plan[1],1,'Separate failure')]
  assert.deepEqual((await verify(job,job.candidate,{browser:false,review})).counts.probes,{covered:2,applicable:2})
  review.probes[1].note='user@example.org'
  await assert.rejects(verify(job,job.candidate,{browser:false,review}),/private data/)
})
