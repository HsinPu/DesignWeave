import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {arrange,compileViews} from '../skills/designweave/scripts/auto-spec-views.mjs'
import {prepare} from '../skills/designweave/scripts/auto-spec-work.mjs'
import {compose} from '../skills/designweave/scripts/auto-spec-author.mjs'
import {openAPI} from '../skills/designweave/scripts/spec-contract.mjs'
import {messageSpec} from '../skills/designweave/scripts/spec-writing.mjs'
import {validateSpec} from '../skills/designweave/scripts/spec-model.mjs'
import {httpCase,localCase} from './auto-spec-fixture.mjs'

test('AS5 | same checks power process, map, sequence, distinct errors and read-back OpenAPI',async t=>{
  const c=await httpCase(t)
  const {trace,doc,candidate}=await prepare(...c.args)
  const f=doc.flows[0],a=doc.api[0]
  assert.equal(doc.layout,'SP-06')
  assert.equal(f.process[2].branch.id,'B03')
  assert.equal(f.process[2].branch.returnTo,'P02')
  assert.match(f.process[2].branch.detail,/保留搜尋條件與清單/)
  assert.equal(f.steps.find(s=>s.from==='確認重查').to,'等待')
  assert.equal(f.sequence.messages[3].label,'確認重查')
  assert.match(f.sequence.messages[4].label,/省略/)
  assert.equal(trace.views.filter(x=>x.check==='AC-07').length,2)
  assert.equal(f.sequence.messages.at(-1).kind,'reply')
  assert.equal(f.sequence.messages[2].error,'CURSOR_EXPIRED')
  assert.equal(a.contract.failures[0].recover,f.process[2].branch.detail)
  assert.deepEqual(new Set(f.diagram.flat().filter(Boolean)),new Set(['等待','清單','確認重查','停止']))
  const html=await readFile(join(candidate,'api.html'),'utf8')
  const spec=JSON.parse(html.match(/data-openapi>(.*?)<\/script>/s)[1])
  assert.deepEqual(spec,openAPI(doc))
  const get=spec.paths['/items'].get
  assert.deepEqual(get['x-requirements'],['FR-01','FR-07','FR-08'])
  assert.equal(get.parameters[0].required,false)
  const json=get.responses[200].content['application/json']
  assert.ok(json.schema.required.includes('next'))
  assert.deepEqual(json.schema.properties.next.type,['string','null'])
  assert.deepEqual(Object.keys(get.responses[410].content['application/problem+json'].examples),['CURSOR_EXPIRED','SNAPSHOT_GONE'])
  const altered=structuredClone(doc)
  altered.api[0].contract.failures[0].status=429
  assert.equal(openAPI(altered).paths['/items'].get.responses[429].headers,undefined)
  assert.throws(()=>compose(c.scope,{...c.brief,operations:[{...c.brief.operations[0],facts:['E2']}]}),/Caller-only/)
})
test('AS5 | local behavior, cancellation, redelivery and unsupported formats stay distinct',async t=>{
  const {scope,brief}=await localCase(t)
  const {doc}=compose(scope,brief)
  assert.deepEqual(doc.api,[])
  assert.ok(doc.flows[0].diagram)
  assert.equal(doc.flows[0].sequence,undefined)
  const plain={id:'API-08',title:'取消批次',method:'DELETE',path:'/batch',request:'無內容',response:'204 No Content',errors:'請求失敗需核對批號'}
  const check={id:'AC-03',requirements:['FR-01'],given:'批次執行中',when:'按取消',then:'未開始的步驟不再啟動。'}
  const result=compileViews({api:[plain],journeys:[{id:'FL-02',title:'取消',moves:[
    {from:'執行中',to:'已取消',check:check.id,actor:'管理員'}]}]},[check],[])
  assert.ok(result.questions.some(q=>q.includes('API-08')))
  assert.equal(result.flows[0].steps[0].to,'已取消')
  assert.deepEqual(openAPI({...doc,api:result.api}).paths,{})
  const refs=['AC-01']
  const topic={id:'EV-01',type:'event',title:'進度',intent:'同一 revision 僅計一次',refs,channel:'jobs.progress',
    name:'Progress',action:'receive',correlation:'job',fields:[{name:'job',type:'string',required:true,rule:'作業代號',example:'job1'}],
    deliveries:[{eventId:'J1',revision:1,result:'加一',reason:'首筆',refs},{eventId:'J1',revision:1,result:'不變',reason:'重送',refs}],
    retry:'接收者依照 job 和 revision 去重。'}
  validateSpec({...doc,writing:[topic]})
  const event=JSON.parse(JSON.stringify(messageSpec(doc,topic)))
  assert.ok(JSON.stringify(event).includes('$message.payload#/job'))
  assert.throws(()=>validateSpec({...doc,writing:[{...topic,deliveries:[topic.deliveries[0],{...topic.deliveries[1],revision:2}]}]}))
})
test('AS5 | reject unreachable, self, excessive edges and invented recovery routes',()=>{
  const edge=(from,to)=>({from,to})
  assert.equal(arrange([edge('a','a')]),undefined)
  assert.equal(arrange([edge('a','b'),edge('c','b')]),undefined)
  assert.equal(arrange(Array(3).fill(edge('a','b'))),undefined)
  assert.equal(arrange(Array.from({length:9},(_,i)=>edge('a',String(i)))),undefined)
  const chain=Array.from({length:10},(_,i)=>edge(String(i),String(i+1)))
  assert.equal(arrange(chain).flat().filter(Boolean).length,11)
  const moves=[{from:'a',to:'b',actor:'x',check:'A'},{from:'b',to:'c',actor:'x',check:'A',recoveryOf:'B09'}]
  assert.throws(()=>compileViews({journeys:[{id:'F',title:'View',moves}]},[{id:'A',given:'x',when:'y',then:'z'}],[]),/recovery/)
})
