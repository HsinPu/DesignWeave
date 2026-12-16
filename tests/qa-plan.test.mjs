import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {link,writeFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {site,planFor,labels} from '../benchmarks/qa/site.mjs'
import {capabilities,readPlan,matrix,separate,validatePlan,snapshot} from '../skills/designweave/scripts/qa-plan.mjs'

test('Q1 | refuse inconsistent, empty, ambiguous or unsafe inputs before launch',async()=>{
  const {dir,file,root}=await site()
  for(const patch of [{mode:'lookup'},{mode:'spec'},{rulesVersion:'0.1.0'},{schemaVersion:2},{score:100},
    {profiles:[]},{roles:[]},{tasks:[]},{themes:['light','light']},{stress:['zoom']},{writable:['index.html']},
    {mode:'fix',writable:['a.css','A.css']},{budget:{rounds:4}},{budget:{reset:true}},{design:{gap:-2}}])
    assert.throws(()=>matrix({...planFor(),...patch}),JSON.stringify(patch))
  for(const path of ['../x','x//y','C:/private','%2e/','CON.js','.env','abc./x','node_modules/f']){
    const p=planFor()
    p.check.files.push(path)
    assert.throws(()=>validatePlan(p))
  }
  for(const patch of [{role:'admin'},{name:'x'},{target:{...labels(),at:2}},{stages:[{id:'before',after:0,ready:'a'}]}]){
    const p=planFor()
    Object.assign(p.tasks[0],patch)
    assert.throws(()=>matrix(p))
  }
  await writeFile(file,'{"mode":"audit","m\\u006fde":"fix"}')
  await assert.rejects(readPlan(file),/duplicate/)
  assert.throws(()=>separate(root,dir))
  assert.throws(()=>separate(root,join(root,'out')))
  await link(join(root,'index.html'),join(dir,'alias'))
  await assert.rejects(snapshot(planFor(),root),/linked/)
})
test('Q1 | preserve case identity, role, query and phase across the complete matrix',()=>{
  const p=planFor()
  p.check.cases[0].query={data:'n'}
  p.themes=['light','dark'];p.inputs=['pointer','touch'];p.stress=['normal','spacing','zoom']
  p.tasks[0].target=labels()
  p.tasks[0].stages=[{id:'busy',after:1,ready:'[aria-busy]'}]
  p.profiles=['monitoring','login']
  const m=matrix(p)
  assert.equal(m.points.length,72)
  assert.equal(new Set(m.points.map(i=>i.id)).size,72)
  assert.equal(new Set(m.points.map(i=>i.session)).size,24)
  assert.deepEqual(m.priority,['COL','TXT','A11Y','INT'])
  assert.deepEqual(m,matrix(structuredClone(p)))
  p.check.cases[0].query.data='other'
  assert.notEqual(matrix(p).points[0].id,m.points[0].id)
})
test('Q1 | CLI capability check and unassigned coverage, including a missing driver',async()=>{
  const {plan,file,root}=await site({'index.html':'<html></html>','extra.html':'<main>Another route</main>'})
  const cli='skills/designweave/scripts/qa.mjs'
  const {stdout}=await promisify(execFile)(process.execPath,[cli,'plan',file,'--root',root,'--driver','.'])
  const report=JSON.parse(stdout)
  assert.equal(report.status,'ready')
  assert.ok(report.browser)
  assert.equal(report.coverage.unassigned[0].path,'extra.html')
  plan.roles.push('owner')
  plan.routes.push('missing.html')
  plan.data='confirm'
  const missing=await capabilities(plan,root)
  assert.equal(missing.status,'unverified')
  assert.deepEqual(missing.coverage.missing.map(m=>m.kind),['route','role','role-proof','data','browser'])
})

test('Q9 | no prior browser plan, draft only declared static assets and require data confirmation',async()=>{
  const {draft}=await import('../skills/designweave/scripts/qa-plan.mjs')
  const {root}=await site({'index.html':'<head><link href="a.css" rel="stylesheet"></head><body><h1>Title</h1><a href="other.html">Other</a></body>',
    'other.html':'<h1>Private</h1>','a.css':'h1{background:url(sample.png)}','sample.png':'fixture'})
  const p=await draft('index.html',root)
  assert.deepEqual(p.check.files,['index.html','a.css','sample.png'])
  assert.equal(p.data,'confirm')
  assert.equal(p.mode,'audit')
  assert.equal(matrix(p).points.length,6)
  await assert.rejects(draft('../index.html',root))
})
