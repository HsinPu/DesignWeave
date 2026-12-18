import {test} from 'node:test'
import assert from 'node:assert/strict'
import {main} from '../skills/designweave/scripts/auto-spec.mjs'
import {intent} from '../skills/designweave/scripts/auto-spec-intent.mjs'
import {prompt,explicit} from '../benchmarks/auto-spec/protocol.mjs'

test('AS1 | direct natural and explicit requests retain the entire scope',async()=>{
  for(const request of [prompt,explicit,'  使用  DesignWeave 寫 SPEC  ','用designweave寫spec','請使用 DesignWeave 寫規格書',
    'Use DesignWeave to write a spec','使用 DesignWeave 寫 spec，只寫退貨，請勿改站','使用 DesignWeave 寫 spec，只做文件，不要改程式']){
    const a=await main(['intent',request])
    assert.equal(a.request,request)
    assert.equal(a.activate,true,request)
    assert.equal(a.entry,request===explicit?'explicit':'natural')
    assert.equal(a.mode,'create')
    assert.equal(a.update||a.productWrites||a.publish,false)
  }
  assert.equal(intent('使用 DesignWeave 更新這份 spec').update,true)
  assert.equal(intent(prompt+'，同時重構網站').separateTask,true)
  const options=intent(prompt+'，只寫退貨，優先說明事件契約，主版 SP-12，排除 API')
  assert.deepEqual(options.limits,['只寫退貨','優先說明事件契約','主版 SP-12','排除 API'])
  assert.equal(options.priority,'SP-12')
  assert.equal(options.preferred,'SP-12')
  assert.deepEqual(options.exclude,['SP-06'])
  assert.equal(intent(prompt).preferred,undefined)
  assert.equal(intent(prompt).priority,undefined)
})

test('AS1 | never promote quoted, forbidden, partial or unrelated work into a full write',async()=>{
  for(const request of ['「'+prompt+'」是什麼意思？','翻譯「'+prompt+'」',prompt+'，把這句翻成英文',
    '如果'+prompt+'會做什麼','不要'+prompt,prompt+'，先不要寫入任何檔案',prompt+'，只讀',
    prompt+'，不要執行',prompt+'，請先規劃',prompt+'，先看差異','使用 DesignWeave 更新這份 spec，不要覆寫',
    prompt+'，只寫 API',prompt+'，只要流程圖',prompt+'，只產生 Markdown',prompt+'，只寫第三章',
    '使用 DesignWeave 全自動重構網站','只檢查設計','請說明如何'+prompt,'example: '+prompt,
    prompt+' 嗎',prompt+'，SP-01 或 SP-02',prompt+'，SP-17','DesignWeave write specs, read only',
    'DesignWeave write spec, only API','DesignWeave write spec, do not create files','SP-06','寫 spec']){
    const a=intent(request)
    assert.equal(a.activate||a.update||a.productWrites||a.publish,false,request)
  }
  assert.throws(()=>intent(''))
  await assert.rejects(main(['intent',prompt,'--apply']))
})
