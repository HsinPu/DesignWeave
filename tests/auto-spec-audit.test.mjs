import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {audit} from '../skills/designweave/scripts/auto-spec-audit.mjs'
import {compose} from '../skills/designweave/scripts/auto-spec-author.mjs'
import {prepare} from '../skills/designweave/scripts/auto-spec-work.mjs'
import {verify,checkExports} from '../skills/designweave/scripts/auto-spec-verify.mjs'
import {renderSpec,examples} from '../skills/designweave/scripts/spec-render.mjs'
import {httpCase,localCase} from './auto-spec-fixture.mjs'

test('AS6 | trace the first divergence across behavior, graph, sequence and error keys',async t=>{
  const c=await httpCase(t),job=await prepare(...c.args)
  const ok=audit(job,job.doc)
  assert.deepEqual(ok.issues,[])
  for(const row of Object.values(ok.counts))assert.equal(row.covered,row.applicable)
  const change=fn=>{
    const copy=structuredClone(job.doc)
    fn(copy,copy.flows[0])
    const result=audit(job,copy)
    assert.ok(result.issues.length)
    return result
  }
  const b=change((s,f)=>{f.process[2].branch.detail='清空搜尋條件後，直接要求下一頁。'})
  const issue=b.issues.find(r=>r.target.endsWith('/B03/detail'))
  assert.equal(issue.code,'process-mismatch')
  assert.deepEqual(issue.evidence,['FR-07','AC-07','E3'])
  assert.match(issue.expected,/保留/)
  assert.match(issue.actual,/清空/)
  assert.ok(change((s,f)=>{f.steps[1].error='SNAPSHOT_GONE'}).issues.some(r=>r.code==='cross-view'))
  assert.ok(change((s,f)=>{f.sequence.messages.splice(3,2,...f.sequence.messages.slice(3,5).reverse())})
    .issues.some(r=>r.code==='message-order'))
  assert.ok(change(s=>{s.api[0].contract.returns[1].required=false}).issues.some(r=>r.target.endsWith('next/required')))
  assert.ok(change(s=>{s.acceptance[2].then='直接重查'}).issues.some(r=>r.code==='fact-effect'))
  assert.equal(change((s,f)=>{delete f.diagram}).counts.diagrams.covered,ok.counts.diagrams.applicable-1)
  change((s,f)=>{f.steps.splice(2,1)})
  change(s=>{s.requirements=[];s.acceptance=[];s.flows=[];s.api=[]})
  assert.deepEqual(audit(job,job.doc).issues,[])
})
test('AS6 | coverage comes from the independent inventory and skipped checks never pass',async t=>{
  const c=await localCase(t),job=await prepare(...c.args)
  assert.deepEqual(audit(job,job.doc).issues,[])
  const report=await verify(job,job.candidate,{browser:false})
  assert.equal(report.status,'draft')
  assert.equal(report.product,'not-run')
  assert.equal(report.screen.views,0)
  assert.equal(report.unverified,2)
  assert.equal(report.notApplicable.length,2)
  assert.equal(report.blocking,0)
  const brief=structuredClone(c.brief)
  brief.facts[0].line=2;brief.facts[0].end=2
  const missing=compose(c.scope,brief)
  const report2=audit({...missing,scope:c.scope},missing.doc)
  assert.ok(report2.issues.some(i=>i.code==='unexamined-interaction'))
  await assert.rejects(verify(job,job.candidate,{browser:false,review:{input:'stale'}}),/different source/)
  const html=join(job.candidate,'index.html')
  await writeFile(html,(await readFile(html,'utf8')).replace('</body>','<img src="https://invalid.test"></body>'))
  await assert.rejects(verify(job),/Edited generated file/)
})
test('AS6 | independently decode all emitted contracts, decision files, outlines and schemas',async()=>{
  for(const doc of await examples()){
    const html=renderSpec(doc)
    const pages={api:html['api.html'],index:html['index.html']}
    assert.deepEqual(checkExports(doc,pages).issues,[],doc.layout)
    if(pages.api.includes('data-openapi')){
      const damaged={...pages,api:pages.api.replace('data-openapi','data-hidden')}
      assert.ok(checkExports(doc,damaged).issues.length)
    }
    if(pages.index.includes('data-attachment')){
      const damaged={...pages,index:pages.index.replace('data-attachment','data-missing')}
      assert.ok(checkExports(doc,damaged).issues.length)
    }
  }
})
test('AS6 | real offline browser, keyboard, links, both themes, every width and eight A4 chapters',
  {skip:process.env.DW_SPEC_BROWSER!=='1'?'Run with DW_SPEC_BROWSER=1 on a host with system Chromium':false},async t=>{
  for(const produce of [httpCase,localCase]){
    const c=await produce(t),job=await prepare(...c.args)
    const review={input:job.scope.input,source:job.trace.source,
      checks:job.doc.acceptance.map(a=>({id:a.id,verdict:'match',note:'fixture expectation '+a.id}))}
    const report=await verify(job,job.candidate,{review})
    assert.deepEqual(report.issues,[])
    assert.equal(report.status,'complete')
    const s=report.screen
    assert.equal(s.views,80)
    assert.equal(s.printed,8)
    assert.equal(s.keyboard,8)
    for(const n of ['links','boxes','contrast','controls'])assert.ok(s[n]>0)
    assert.ok(s.pages.every(p=>p.count>0))
  }
})

test('AS9 | catch a single nested field regression even if the public path and success status are intact',async t=>{
  const c=await httpCase(t)
  const opt={name:'badge',type:'object',nullable:true,required:true,rule:'未指派則為 null。',fields:[
    {name:'alias',type:'string',required:true,example:'Cedar',rule:'顯示名稱'}]}
  c.brief.operations[0].returns.push(opt)
  const {doc}=compose(c.scope,c.brief)
  const page=renderSpec(doc)
  const pages={api:page['api.html'],index:page['index.html']}
  assert.deepEqual(checkExports(doc,pages).issues,[])
  const damaged=pages.api.replace(/(<script type="application\/json" data-openapi>)(.*?)(<\/script>)/s,(_,start,source,end)=>{
    const data=JSON.parse(source)
    data.paths['/items'].get.responses[200].content['application/json'].schema.properties.badge.required=[]
    return start+JSON.stringify(data)+end
  })
  const result=checkExports(doc,{...pages,api:damaged})
  assert.ok(result.issues.some(x=>x.target==='API-01/badge/alias/required'))
})
