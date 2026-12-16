import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {example,good,html} from '../benchmarks/qa/repair.mjs'
import {repair,regression,selectRound} from '../skills/designweave/scripts/qa-repair.mjs'
import {apply,undo} from '../skills/designweave/scripts/qa-apply.mjs'
import {loadRun} from '../skills/designweave/scripts/qa-evidence.mjs'
import {packet} from '../skills/designweave/scripts/qa-review.mjs'
import {report} from '../skills/designweave/scripts/qa-report.mjs'
import {attachReview,clearDeadLock,mutate,startSession,reserveReview} from '../skills/designweave/scripts/qa-session.mjs'
import {measure} from '../skills/designweave/scripts/qa-run.mjs'
import {decide} from '../skills/designweave/scripts/qa-decision.mjs'

test('Q9 | recolor repairs one contrast defect and leaves layout and HTML intact',async()=>{
  const styles=good.replace('#333','#999')
  const c=await example({mode:'recolor',styles})
  await startSession(c.plan,c.work,c)
  const result=await repair(c.work,{...c,file:'ui.css'})
  assert.equal(result.exit,0,JSON.stringify(result))
  assert.equal(result.used.rounds,1)
  const {approval,files}=await selectRound(c.work,c,'best')
  assert.deepEqual(files,['ui.css'])
  assert.equal(await readFile(c.stylePath,'utf8'),styles)
  assert.equal((await apply(c.work,{...c,approval,write:true})).verified,true)
  const edited=await readFile(c.stylePath,'utf8')
  assert.ok(edited.startsWith(styles))
  assert.match(edited.slice(styles.length),/^\s*\/\* DesignWeave COL-01 \*\/\s*#hint \{ color: #000000; \}\s*$/)
  assert.equal(await readFile(join(c.root,'index.html'),'utf8'),html)
  assert.ok((await undo(c.work,{...c,write:true})).verified)
  assert.equal(await readFile(c.stylePath,'utf8'),styles)
})
test('Q9 | background pixels are useful hints but cannot certify complex text',async()=>{
  const c=await example({mode:'audit',styles:good+'#hint{background:linear-gradient(#fff,#eee)}',
    plan:{design:{sampleBackground:true}}})
  const data=await measure(c.plan,c)
  const decision=decide(data)
  assert.equal(decision.status,'unverified')
  assert.equal(decision.score,null)
  assert.ok(data.records.every(r=>r.images.some(i=>i.kind==='background')))
  const row=decision.findings.find(r=>r.target==='#hint'&&r.why==='unknown-backdrop')
  assert.equal(row.status,'unverified')
  assert.equal(row.actual.hintOnly,true)
  assert.ok(row.actual.sample.ratio>4.5)
})
test('Q9 | loss of an applicable text or target check never wins a comparison',()=>{
  const d=status=>({plan:'same',rulesVersion:'1',blocks:[],cells:[{point:'intro',rule:'TAP-01',status}]})
  for(const status of ['passed','failed','unverified'])assert.ok(regression(d(status),d('excluded')))
  assert.ok(!regression(d('excluded'),d('excluded')))
  assert.ok(!regression(d('failed'),d('passed')))
})
test('Q9 | unrelated directories and locks are never mutated',async()=>{
  const c=await example()
  await assert.rejects(mutate(c.root,c,()=>assert.fail('site used as session')))
  const lock=join(c.dir,'mutation.lock')
  const bytes=JSON.stringify({pid:2147483647,token:'another application'})
  await writeFile(lock,bytes)
  await assert.rejects(clearDeadLock(c.dir,true,c))
  assert.equal(await readFile(lock,'utf8'),bytes)
  assert.deepEqual((await readdir(c.root)).sort(),['index.html','ui.css'])
})

test('Q9 | compare both recorded visual reviews, reject substitutions and stale baseline votes',async()=>{
  const c=await example()
  c.plan.tasks[0].review={question:'Which heading is visible?',selector:'#title',expected:'Activity'}
  await startSession(c.plan,c.work,c)
  // Protocol fixtures for the journal and report, never used as observational results.
  async function register(name,choice){
    const run=await loadRun(join(c.work,name,'qa'))
    const region=run.records[0].images.find(i=>i.kind==='detail')
    const answer=(brief,rect)=>({schemaVersion:1,promptVersion:'screen-2',reviewer:'alpha',
      kind:'model',model:'protocol-fixture',phase:brief.phase,answers:[{image:brief.items[0].image,
        verdict:'identified',choice,rect,clue:'fixture',impact:'fixture',confidence:'high',retest:'fixture'}]})
    const first=answer(await packet(run,join(c.dir,name+'-full')),[...region.offset,20,14])
    const detail=answer(await packet(run,join(c.dir,name+'-detail'),first),[0,0,20,14])
    const file=join(c.dir,name+'-reviews.json')
    const pair={first,detail},other=structuredClone(pair)
    other.first.reviewer=other.detail.reviewer='beta'
    await writeFile(file,JSON.stringify([pair,other]))
    const {reservation}=await reserveReview(c.work,c,name,4)
    await attachReview(c.work,c,name,file,reservation)
    return file
  }
  await repair(c.work,{...c,candidate:await c.copy(good),reason:'improve contrast and controls'})
  const file=await register('round-1','Activity')
  await assert.rejects(selectRound(c.work,c,'best'),/verified/)
  const original=await register('baseline','Other')
  const chosen=await selectRound(c.work,c,'best')
  assert.equal(chosen.name,'round-1')
  const current=join(c.work,'round-1','qa')
  const output=join(c.dir,'reviewed')
  const result=await report(current,output,{root:c.root,work:c.work})
  assert.equal(result.exit,0)
  async function visual(dir){
    const list=JSON.parse(await readFile(join(dir,'findings.json'),'utf8'))
    return list.comparison.find(i=>i.rule==='VIS-01')
  }
  assert.equal((await visual(output)).change,'fixed')
  const standalone=join(c.dir,'standalone')
  const options={root:join(c.work,'round-1','site'),baseline:join(c.work,'baseline','qa'),reviews:file,baselineReviews:original}
  assert.equal((await report(current,standalone,options)).exit,0)
  assert.equal((await visual(standalone)).change,'fixed')
  assert.equal((await report(current,standalone+'-invalid',{...options,baselineReviews:file})).exit,2)
  await assert.rejects(report(current,output+'-conflict',{root:c.root,work:c.work,reviews:file}),/session/)
  const events=join(c.work,'events')
  const log=await Promise.all((await readdir(events)).map(async f=>JSON.parse(await readFile(join(events,f),'utf8'))))
  const approval=log.find(e=>e.kind==='review'&&e.name==='baseline')
  await writeFile(join(c.work,'reviews',approval.id+'.json'),'[]')
  assert.equal((await report(current,output+'-stale',{root:c.root,work:c.work})).exit,2)
})
