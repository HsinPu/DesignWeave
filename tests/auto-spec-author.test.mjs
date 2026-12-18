import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {compose} from '../skills/designweave/scripts/auto-spec-author.mjs'
import {main} from '../skills/designweave/scripts/auto-spec.mjs'
import {openProject,checkProject} from '../skills/designweave/scripts/spec-project.mjs'
import {fixture,localCase} from './auto-spec-fixture.mjs'
import {prompt} from '../benchmarks/auto-spec/protocol.mjs'

test('AS4 | eight chapters, private trace, independent facts and pending product checks',async t=>{
  const c=await localCase(t)
  assert.equal((await main(['select',...c.args.slice(0,3)])).primary,'SP-04')
  const draft=await main(['draft',...c.args])
  assert.equal(draft.applied,false)
  assert.equal(draft.product,'not-run')
  assert.deepEqual(await readdir(c.root),['index.html'])
  const folder=join(c.work,'candidate')
  assert.equal((await readdir(folder)).filter(n=>n.endsWith('.html')).length,8)
  assert.match(await readFile(join(folder,'api.html'),'utf8'),/操作只更新本機 DOM/)
  const {data}=await openProject(folder)
  assert.equal(data.requirements[0].basis,'現況 · E1')
  assert.equal(data.phase,'draft')
  assert.deepEqual((await checkProject(folder)).uncovered,[])
  const trace=JSON.parse(await readFile(join(c.work,'trace.json')))
  assert.equal(trace.input,c.scope.input)
  assert.deepEqual(trace.items[0].checks,['AC-01','AC-02'])
  assert.deepEqual(trace.items[0].screens,[{id:'UI-01',region:1}])
  assert.ok(!JSON.stringify(data).includes(c.scope.input))
  for(const name of ['scope','facts','selection'])assert.equal(JSON.parse(await readFile(join(c.work,name+'.json'))).run,trace.run)
  await assert.rejects(main(['draft',...c.args]),/new folder/)
})
test('AS4 | missing, stale, unsafe, ungrounded and conflicting authoring input',async t=>{
  const {scope,brief,root,args}=await localCase(t)
  const build=patch=>compose(scope,{...brief,...patch})
  for(const bad of [{rules:[]},{facts:[]},{questions:['alice@example.test']},{architecture:[]},{input:'stale'},
    {rules:[{...brief.rules[0],checks:[]}]},{facts:[{...brief.facts[0],line:100}]},{goals:[]},{approved:true},
    {notApplicable:{api:{facts:[],reason:'no'}}}])assert.throws(()=>build(bad))
  const conflict=build({facts:[{...brief.facts[0],subject:'initial',value:'open'},
    {...brief.facts[0],id:'E2',subject:'initial',value:'closed'}]})
  assert.ok(conflict.doc.questions.some(q=>q.includes('E1、E2')))
  assert.ok(conflict.trace.items.some(i=>!i.rules.length))
  const previous=build({}).doc
  previous.acceptance.push({...previous.acceptance[0],id:'AC-legacy'})
  const next=compose(scope,brief,previous)
  assert.deepEqual(next.trace.omitted,['acceptance / AC-legacy'])
  assert.equal(next.doc.changes.length,1)
  await assert.rejects(main(['draft',...args.slice(0,3),join(root,'private')]),/independent/)
  await writeFile(join(root,'index.html'),'new')
  await assert.rejects(main(['draft',...args]),/Scope changed/)
})
test('AS4 | empty project plus an explicit proposal remains a draft',async t=>{
  const {brief}=await localCase(t)
  const c=await fixture(t,{},prompt+'，購票詳情預設收合')
  assert.throws(()=>compose(c.scope,brief))
  const facts=[{id:'E1',source:'@request',claim:'購票詳情預設收合',type:'request'}]
  const result=compose(c.scope,{...brief,input:c.scope.input,facts})
  assert.equal(result.selection.mode,'fallback')
  assert.match(result.doc.questions.join(','),/僅有使用者要求/)
  assert.match(result.doc.requirements[0].basis,/使用者要求/)
})
