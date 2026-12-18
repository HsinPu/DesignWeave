import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rank,signals,supportedTopics,select} from '../skills/designweave/scripts/auto-spec-select.mjs'
import {intent} from '../skills/designweave/scripts/auto-spec-intent.mjs'
import {examples} from '../skills/designweave/scripts/spec-render.mjs'
import {prompt} from '../benchmarks/auto-spec/protocol.mjs'

const fact=(id,attributes,other={})=>({id,attributes,source:id+'.ts',line:1,kind:'service',hash:id,
  independent:id,type:'current',claim:'已確認行為 '+id,...other})
const score=(facts,opts={},conflicts=[])=>rank({facts,conflicts},opts)
const http={method:'GET',path:'/queue',parameters:'offset',success:'200 rows',failure:'410 expired'}
const state={initial:'query',event:'410',result:'wait',recovery:'confirm then restart'}
const example={input:'expired token',when:'410',then:'keep query'}
test('AS3 | every format has independent eligibility and breaks on missing essentials',async()=>{
  for(const [id,[required,extra]] of Object.entries(signals)){
    const data=Object.fromEntries((required+' '+extra).split(' ').map(k=>[k,http[k]||'value for '+k]))
    const f=fact('doc',data)
    const actual=score([f],{topics:[id]})
    assert.equal(actual.rows.length,16)
    assert.equal(actual.primary,id)
    assert.equal(actual.mode,'ranked')
    assert.equal(actual.rows.find(r=>r.id===id).score,4)
    if(Number(id.slice(-2))>8)assert.equal(score([f]).mode,'fallback')
    for(const key of required.split(' ')){
      assert.equal(score([{...f,attributes:{...data,[key]:'未知'}}],{topics:[id]}).rows.find(r=>r.id===id).eligible,false)
    }
  }
  for(const d of await examples())if(Number(d.layout.slice(-2))>8)assert.ok(supportedTopics(d.writing,d.acceptance).includes(d.layout))
  assert.throws(()=>supportedTopics([{type:'event'}]))
})
test('AS3 | stable ties, focus, reference independence, low evidence and ambiguity',()=>{
  const a=fact('request',http),b=fact('flow',state)
  const first=score([a,b])
  assert.equal(first.primary,'SP-05')
  assert.deepEqual(first,score([b,a]))
  assert.equal(score([a,b],{previous:'SP-06'}).primary,'SP-06')
  assert.equal(score([a,b],{action:intent(prompt+'，優先 API')}).primary,'SP-06')
  assert.equal(score([a,b],{action:intent(prompt+'，排除 API')}).rows.find(r=>r.id==='SP-06').eligible,false)
  assert.equal(score([a,b],{action:intent(prompt+'，版型 SP-06')}).mode,'explicit')
  assert.equal(score([a,b],{action:intent(prompt+'，版型 SP-16')}).mode,'fallback')
  assert.equal(score([a,b,{...a,id:'copy',source:'copy.ts'}]).primary,first.primary)
  assert.equal(score([a,b,fact('other',http,{independent:a.independent})]).primary,first.primary)
  assert.equal(score([a,b,fact('api',{}, {claim:'API '.repeat(300)})]).primary,first.primary)
  assert.equal(score([a,b,fact('tests',http,{counterexample:example})]).rows.find(r=>r.id==='SP-06').score,6)
  assert.equal(score([a,b],{},[['request','conflict']]).primary,'SP-05')
  assert.equal(score([]).mode,'clarify')
  assert.equal(score([fact('x',{method:'PATCH',path:'/a'})]).mode,'fallback')
  assert.equal(score([fact('x',{method:'PATCH',path:'/a'})],{action:intent(prompt+'，排除 SP-07')}).mode,'clarify')
  assert.throws(()=>score([fact('x',{fiction:'sample'})]))
})
test('AS3 | two supplements must answer distinct questions with concrete links',()=>{
  const facts=[fact('http',http,{counterexample:example}),fact('state',state),
    fact('widget',{component:'query',behavior:'fold',keyboard:'escape'}),
    fact('screen',{screen:'queue',region:'top',annotation:'filters'})]
  const extras=['SP-04','SP-05','SP-01'].map((layout,i)=>({layout,question:'what '+i,requirements:['R'+i],acceptance:['A'+i]}))
  const a=score(facts,{extras})
  assert.equal(a.primary,'SP-06')
  assert.deepEqual(a.secondary,['SP-01','SP-04'])
  assert.deepEqual(a,score(facts.reverse(),{extras:extras.reverse()}))
  assert.equal(score(facts,{extras:extras.map(e=>({...e,question:'same'}))}).secondary.length,1)
  assert.throws(()=>score(facts,{extras:[{layout:'SP-01',question:'no proof'}]}))
  const scope={action:intent(prompt),files:[{source:'http.ts',lines:1,hash:'hash',kind:'service'}]}
  const result=select(scope,{facts:[{source:'http.ts',id:'s',line:1,claim:'supports requests',attributes:http}]})
  assert.equal(result.primary,'SP-06')
  assert.ok(!JSON.stringify(result.patterns).includes('/queue'))
})
