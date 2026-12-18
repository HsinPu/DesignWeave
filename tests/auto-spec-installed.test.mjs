import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {manage} from '../tools/install.mjs'
import {audit} from '../skills/designweave/scripts/auto-spec-audit.mjs'
import {localCase,fixture,httpCase} from './auto-spec-fixture.mjs'
import {prompt,explicit} from '../benchmarks/auto-spec/protocol.mjs'
import {intent} from '../skills/designweave/scripts/auto-spec-intent.mjs'
import {inventory,bindFacts} from '../skills/designweave/scripts/auto-spec-scope.mjs'
import {compose} from '../skills/designweave/scripts/auto-spec-author.mjs'

test('AS9 | private writing stops, multiple entries and keyboard alternatives remain distinct',async t=>{
  for(const suffix of ['，不要修改任何檔案','，僅要說明','，只給我草稿','，先提供預覽，不要寫入','，只需要說明','，只做規劃','，僅看差異','，不要動專案','，先不要產生檔案']){
    assert.equal(intent(prompt+suffix).activate,false,suffix)
  }
  const multi=await fixture(t,{'a/index.html':'<button>a</button>','b/index.html':'<button>b</button>','b/extra.js':'run()'})
  assert.equal(multi.scope.status,'choose-entry')
  const known=await inventory(multi.root,prompt,'a/index.html')
  assert.deepEqual(known.files.map(f=>f.source),['a/index.html'])
  const site=await localCase(t)
  const brief=site.brief
  brief.journeys[0].moves.push({from:'展開',to:'收合',actor:'讀者',check:'AC-02',event:'Escape'})
  const {doc,trace}=compose(site.scope,brief)
  assert.equal(doc.flows.length,2)
  assert.ok(doc.flows.every(f=>f.diagram&&f.process))
  assert.equal(trace.views[2].flow,'FL-01-2')
  assert.equal(doc.flows[1].steps[0].event,'Escape')
})
test('AS9 | install in isolation, dispatch both phrases, build without repository modules and keep the candidate on removal',async t=>{
  const c=await localCase(t)
  const {target}=await manage('install',c.root)
  const auto=join(target,'scripts/auto-spec.mjs')
  const call=(...args)=>JSON.parse(execFileSync(process.execPath,[auto,...args],{cwd:c.root,encoding:'utf8',windowsHide:true}))
  for(const [request,entry] of [[prompt,'natural'],[explicit,'explicit']])assert.equal(call('intent',request).entry,entry)
  const scan=call('scan','.',prompt)
  assert.deepEqual(scan.files.map(f=>f.source),['index.html'])
  assert.equal((await readdir(target)).includes('benchmarks'),false)
  assert.equal(call('scan','.',prompt+'？').status,'inactive')
  await c.save({...c.brief,input:scan.input,questions:['說明是否另開？']})
  const before=await readdir(c.parent)
  const check=call('preflight','.',prompt,c.file)
  assert.equal(check.status,'preflight')
  assert.ok(check.issues.some(x=>x.code==='open-question'))
  assert.equal(check.applied,false)
  assert.equal(check.checked,false)
  assert.deepEqual(await readdir(c.parent),before)
  await c.save({...c.brief,input:scan.input})
  assert.deepEqual(call('preflight','.',prompt,c.file).issues,[])
  const draft=call('draft','.',prompt,c.file,c.work)
  assert.equal(draft.layout,'SP-04')
  assert.equal(draft.applied,false)
  const readback=join(c.work,'readback.json')
  const reads=c.brief.rules.flatMap(r=>r.checks.map(a=>({id:a.id,verdict:'match',note:'development check '+a.id})))
  await writeFile(readback,JSON.stringify({input:draft.input,source:draft.source,checks:reads}))
  if(process.env.DW_SPEC_BROWSER==='1'){
    assert.equal(call('doctor','.').status,'available')
    const delivered=call('finish','.',prompt,c.file,c.work)
    assert.equal(delivered.status,'created',JSON.stringify(delivered))
    assert.equal(delivered.screen.views,80)
    assert.equal(delivered.screen.printed,8)
  }
  await manage('remove',c.root)
  assert.ok((await readFile(draft.index,'utf8')).includes('票種詳情切換'))
})

test('AS9 | maintenance files are pinned but never drive product claims or entry selection',async t=>{
  const site=await fixture(t,{'AGENTS.md':'GET /made-up','MEMORY.md':'<button>Saved note</button>'})
  assert.equal(site.scope.status,'need-requirements')
  assert.ok(site.scope.files.every(f=>f.kind==='maintenance'&&!f.hints.length))
  await assert.rejects(inventory(site.root,prompt,'MEMORY.md'))
  assert.throws(()=>bindFacts(site.scope,[{id:'E1',source:'AGENTS.md',line:1,claim:'new endpoint'}]))
  await writeFile(join(site.root,'MEMORY.md'),'Updated')
  assert.notEqual((await inventory(site.root,prompt)).input,site.scope.input)
})

test('AS9 | a local-only journey in a mixed project must explain its absence of messages',async t=>{
  const c=await httpCase(t)
  const {brief}=c
  brief.rules.push({id:'FR-09',title:'開啟本機資訊',facts:['E2'],checks:[
    {id:'AC-09',given:'資訊收合',when:'啟用本機資訊',then:'顯示說明。'}]})
  const local={id:'FL-02',title:'純本機資訊',moves:[{from:'收合',to:'展開',actor:'讀者',check:'AC-09'}]}
  brief.journeys.push(local)
  const check=()=>{
    const item=compose(c.scope,brief)
    return audit({...item,scope:c.scope},item.doc)
  }
  assert.ok(check().issues.some(x=>x.target==='FL-02/sequence'))
  local.noSequence={facts:['E1'],reason:'說明按鈕只操作原地內容。'}
  assert.throws(check,/own checks/)
  local.noSequence.facts=['E2']
  const result=check()
  assert.deepEqual(result.issues,[])
  assert.ok(result.notApplicable.some(x=>x.flow==='FL-02'&&x.kind==='sequence'))
  local.moves[0].messages=[{from:'面板',to:'服務',label:'取得頁面'}]
  assert.throws(check,/cannot exclude/)
  delete local.moves[0].messages
  local.moves[0].check='AC-01'
  assert.throws(check,/cannot exclude/)
})

test('AS9 | verified hash suffixes are metadata but a contact in the document still stops publication',async t=>{
  const c=await localCase(t)
  const input='a'.repeat(54)+'0912345678'
  const scope={...c.scope,input}
  const brief={...c.brief,input}
  assert.equal(compose(scope,brief).doc.title,brief.title)
  assert.throws(()=>compose(scope,{...brief,input:c.scope.input}),/Scope changed/)
  assert.throws(()=>compose(scope,{...brief,title:'連絡電話 0912345678'}),/private data/)
  assert.throws(()=>compose(scope,{...brief,title:input}),/private data/)
})
