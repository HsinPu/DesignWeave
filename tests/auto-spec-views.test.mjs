import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {arrange,compileViews} from '../skills/designweave/scripts/auto-spec-views.mjs'
import {prepare} from '../skills/designweave/scripts/auto-spec-work.mjs'
import {compose} from '../skills/designweave/scripts/auto-spec-author.mjs'
import {openAPI} from '../skills/designweave/scripts/spec-contract.mjs'
import {renderSpec} from '../skills/designweave/scripts/spec-render.mjs'
import {messageSpec,recordSchema} from '../skills/designweave/scripts/spec-writing.mjs'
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
  assert.deepEqual(new Set(f.diagram.flat().filter(Boolean)),new Set(['等待','清單','確認重查']))
  assert.deepEqual(f.sequence.messages.map(m=>m.kind),['call','call','exception','call','call','reply'])
  assert.deepEqual(trace.views.filter(x=>x.check==='AC-07').map(x=>x.messages),[[3],[4,5]])
  const stop=doc.flows.find(x=>x.id==='FL-08')
  assert.deepEqual(stop.sequence.messages.map(m=>m.kind),['call','call','exception'])
  assert.equal(stop.sequence.messages.at(-1).error,'SNAPSHOT_GONE')
  assert.equal(stop.steps.at(-1).to,'停止')
  assert.deepEqual(new Set(stop.diagram.flat().filter(Boolean)),new Set(['清單','等待','停止']))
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

test('AS9 | nullable HTTP objects retain field paths and JSON structure without changing array semantics',async t=>{
  const c=await httpCase(t)
  const op=c.brief.operations[0]
  const entry={name:'agent',type:'string',example:'Desk',required:true,rule:'顯示名稱。'}
  const details={name:'details',type:'object',required:true,nullable:true,rule:'尚未分配時為 null。',fields:[entry]}
  op.returns.push(details,{name:'records',type:'array',required:false,rule:'歷次分配',fields:[details]})
  await c.save(c.brief)
  const job=await prepare(...c.args)
  const response=openAPI(job.doc).paths['/items'].get.responses[200].content['application/json']
  assert.deepEqual(response.example.details,{agent:'Desk'})
  assert.deepEqual(response.example.records,[{details:{agent:'Desk'}}])
  assert.deepEqual(response.schema.properties.details.type,['object','null'])
  assert.deepEqual(response.schema.properties.details.required,['agent'])
  assert.equal(response.schema.properties.records.items.properties.details.properties.agent.type,'string')
  const html=await readFile(join(job.candidate,'api.html'),'utf8')
  assert.ok(html.includes('records[].details.agent'))
  const copy=structuredClone(job.doc)
  const contract=copy.api[0].contract
  contract.returns[2].example=null
  assert.equal(openAPI(validateSpec(copy)).paths['/items'].get.responses[200].content['application/json'].example.details,null)
  contract.returns[2].nullable=false
  assert.throws(()=>validateSpec(copy),/nullable/)
  contract.returns[2].nullable=true
  contract.parameters.push({...details,in:'query'})
  assert.throws(()=>validateSpec(copy),/invalid parameter/)
  contract.parameters.pop()
  copy.api[0].method='POST'
  contract.parameters.push({...details,in:'body'})
  const body=openAPI(validateSpec(copy)).paths['/items'].post.requestBody.content['application/json']
  assert.deepEqual(body.example.details,{agent:'Desk'})
  contract.parameters[1].fields=[{...details,fields:[{...details,fields:[details]}]}]
  assert.throws(()=>validateSpec(copy),/depth/)
})
test('AS9 | textual fallback retains error codes and blocks completion without dangling API error links',async t=>{
  const c=await httpCase(t)
  c.brief.api=[{id:'API-01',title:'素材',method:'GET',path:'/items',request:'查詢游標',response:'僅有文字',errors:'失效時確認後重查'}]
  assert.throws(()=>compose(c.scope,c.brief),/unique ID/)
  delete c.brief.operations
  await c.save(c.brief)
  const job=await prepare(...c.args)
  assert.equal(job.trace.textOnly.length,2)
  assert.equal(c.brief.rules[1].checks[0].error,'CURSOR_EXPIRED')
  const ac=job.doc.acceptance.find(a=>a.id==='AC-07')
  assert.equal(ac.error,undefined)
  assert.match(ac.when,/CURSOR_EXPIRED/)
  assert.deepEqual(openAPI(job.doc).paths,{})
  assert.ok(job.doc.questions.some(q=>q.includes('CURSOR_EXPIRED')))
  const html=await readFile(join(job.candidate,'workflows.html'),'utf8')
  assert.ok(!html.includes('href="api.html#API-01-CURSOR_EXPIRED"'))
  assert.ok(html.includes('href="api.html#API-01"'))
  assert.ok(job.doc.flows[0].sequence.messages.some(m=>m.kind==='exception'&&m.api==='API-01'))
  const mixed=await httpCase(t)
  mixed.brief.api=[{...c.brief.api[0],id:'API-90',path:'/other'}]
  const result=compose(mixed.scope,mixed.brief)
  assert.equal(result.doc.api.length,2)
  assert.deepEqual(Object.keys(openAPI(result.doc).paths),['/items'])
  assert.ok(result.doc.questions.some(x=>x.includes('API-90')))
})

test('AS9 | crossing transitions receive different midpoints without editing the supplied grid or behavior',()=>{
  const grid=[['one','two'],['three','four']]
  const steps=[{from:'one',to:'four'},{from:'four',to:'three'},{from:'three',to:'two'}]
  const brief={flows:[{id:'FL-01',steps,diagram:grid}]}
  const changed=compileViews(brief,[],[]).flows[0]
  assert.notDeepEqual(changed.diagram,grid)
  assert.deepEqual(changed.steps,steps)
  assert.deepEqual(grid,[['one','two'],['three','four']])
  const coord=new Map()
  changed.diagram.forEach((r,y)=>r.forEach((name,x)=>coord.set(name,[x,y])))
  const centers=new Set(steps.map(({from,to})=>coord.get(from).map((n,i)=>n+coord.get(to)[i]).join(',')))
  assert.equal(centers.size,3)
  const single=[['one','four','three','two']]
  assert.deepEqual(compileViews({flows:[{steps,diagram:single}]},[],[]).flows[0].diagram,single)
})
test('AS9 | nested event object fields, typed examples and record exports retain their hierarchy',async t=>{
  const c=await localCase(t)
  const {doc}=compose(c.scope,c.brief),refs=['AC-01']
  const fields=[{name:'topicId',type:'string',required:true,rule:'Correlation',example:'r1'},
    {name:'meta',type:'object',required:true,nullable:true,rule:'Optional metadata',fields:[
      {name:'parts',type:'array',required:true,rule:'Available parts',fields:[
        {name:'id',type:'integer',required:true,rule:'Identifier',example:7}]}]}]
  const event={id:'EV-1',type:'event',title:'Receipt',intent:'Independent test',refs,channel:'receipts.new',
    name:'Receipt',action:'receive',correlation:'topicId',fields,retry:'Manually retried',
    deliveries:[{eventId:'e1',revision:1,result:'received',reason:'first',refs}]}
  const record={id:'REC-1',type:'record',title:'Receipt record',intent:'Local storage',refs,fields,source:'Source',
    destination:'Store',retention:'One day',mappings:fields.map(({name})=>({name,origin:'field',transform:'identity',invalid:'reject',refs}))}
  for(const topic of [event,record]){
    const spec={...doc,writing:[topic]}
    validateSpec(spec)
    const html=renderSpec(spec)
    assert.ok(html['index.html'].includes('meta.parts[].id'))
    const raw=topic===event?messageSpec(doc,topic).channels.stream.messages.Receipt.payload:recordSchema(topic)
    const example=topic===event?messageSpec(doc,topic).channels.stream.messages.Receipt.examples[0].payload:raw.examples[0]
    assert.equal(example.meta.parts[0].id,7)
    assert.deepEqual(raw.properties.meta.type,['object','null'])
    assert.equal(raw.properties.meta.properties.parts.items.properties.id.type,'integer')
    assert.equal(Object.hasOwn(raw.properties.meta,'items'),false)
  }
})
