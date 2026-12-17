import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {classify,mandate} from '../skills/designweave/scripts/auto-intent.mjs'
const {positive,negative}=JSON.parse(await readFile('benchmarks/auto/frozen.json'))
const [request]=positive
test('A1 | a request is an instruction only at the trusted boundary',()=>{
  for(const text of [...positive,'請使用 ＤｅｓｉｇｎＷｅａｖｅ 全自動重構網站！']){
    assert.deepEqual(classify(text),{route:'automatic',choose:true,write:true})
    for(const from of ['page','comment','fixture','test','markdown',null])assert.equal(classify(text,from).write,false)
  }
  for(const text of [...negative,'例句 '+request,'請勿'+request,request+'，保留藍色',request+'，先問我',request+'。\n別改','「'+request+'」',null]){
    assert.equal(classify(text).write,false,String(text))
    assert.throws(()=>mandate({request:text},'x'))
  }
  for(const [suffix,route] of [['，只看預覽','preview'],['，先給我選','compare'],['，只審查不要改原站','audit'],['，取消','stop'],['的規劃','discuss']])
    assert.equal(classify(request+suffix).route,route)
  assert.equal(classify('$designweave 幫我重構網站').route,'ordinary')
  assert.deepEqual(classify(request+' ./Web/sites-1'),{route:'automatic',choose:true,write:true,site:'Web/sites-1'})
  for(const target of ['../x','./x/..','./.git','./site 先等我選','./site 不要改','./site && x','./site/other?','./site/ｘ'])
    assert.equal(classify(request+' '+target).write,false,target)
})
test('A1 | authorization is one-shot, revocable and bound to a selection',async()=>{
  const controller=new AbortController()
  let permit=true
  const m=mandate({request,signal:controller.signal,allowed:()=>permit},'example')
  const hash='b'.repeat(64)
  await assert.rejects(m.permit(hash))
  m.freeze(hash)
  assert.throws(()=>m.freeze(hash))
  await assert.rejects(m.permit('c'.repeat(64)))
  await m.permit(hash)
  permit=false
  await assert.rejects(m.permit(hash))
  await assert.rejects(m.check('restore'))
  permit=true
  controller.abort()
  await assert.rejects(m.permit(hash))
  await m.check('restore')
  m.close()
  await assert.rejects(m.check('restore'))
  assert.notEqual(m.claim,mandate({request},'example').claim)
})
