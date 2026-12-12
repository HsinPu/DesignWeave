import {test} from 'node:test'
import assert from 'node:assert/strict'
import {search,catalog,terms} from '../skills/designweave/scripts/search.mjs'
import {queries,methods,measure} from '../benchmarks/search.mjs'

test('knowledge entries have applicable tasks, original attribution, aliases and concrete limits',()=>{
  assert.equal(new Set(catalog.map(e=>e.category)).size,9)
  assert.equal(new Set(catalog.map(e=>e.id)).size,catalog.length)
  for(const entry of catalog){
    assert.ok(entry.tasks.length && entry.keywords.length && entry.aliases.length && entry.advice && entry.limit)
    assert.ok(entry.source && entry.license==='MIT' && !Number.isNaN(Date.parse(entry.reviewed)))
    assert.equal(terms(entry).length,entry.keywords.length+entry.aliases.length)
    assert.ok(search(entry.keywords[0]).results.some(r=>r.id===entry.id))
  }
})
test('search: normalized words, no English substring false positives, project rules and limits',()=>{
  assert.equal(search('ＳＯＬＤ    OUT').results[0].id,'unavailable')
  assert.equal(search('stable keyboarding').status,'no-match')
  assert.deepEqual(search('鍵盤',{projectRule:true}),{status:'project-rule',results:[]})
  assert.equal(search('華山').status,'no-match')
  assert.equal(search('主題 焦點 載入 鍵盤 票種 預約 表格').results.length,3)
  assert.throws(()=>search('機'.repeat(161)))
  assert.throws(()=>search('   '))
})
test('bounded aliases improve labelled retrieval and preserve abstentions',()=>{
  for(const group of ['development','reserve']){
    const a=measure(methods.direct,group).counts
    const b=measure(methods.aliases,group).counts
    assert.ok(b.hit>a.hit)
    assert.equal(b.correctAbstention,b.negative)
    assert.ok(b.irrelevant<=1)
  }
  for(const {query,projectRule} of queries){
    for(const fn of Object.values(methods)){
      const r=fn(query,{projectRule})
      assert.ok(r.results.length<=3)
      if(projectRule)assert.equal(r.status,'project-rule')
    }
  }
})
