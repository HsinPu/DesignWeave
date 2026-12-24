import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {mkdtemp,mkdir} from 'node:fs/promises'
import {join,basename} from 'node:path'
import {routeOptimization as classify,optimizationAccess} from '../skills/designweave/scripts/op-intent.mjs'
import {main} from '../skills/designweave/scripts/auto-optimize.mjs'
import {request} from '../benchmarks/optimization/controls.mjs'

test('OP1 | keep the entire instruction and distinguish local optimization from redesign',async()=>{
  for(const s of [request,'$designweave 全自動優化網站',request+'，保留原本的風格跟所有功能']){
    assert.deepEqual(await main(['route','--request',s]),{route:'optimize',inspect:true,copy:true,apply:true})
    assert.equal(classify(s,'document').inspect,false)
  }
  for(const s of [request+'？','好，幫我規劃'+request,'「'+request+'」','翻譯'+request,request+' ./../x',
    request+'，只改登入頁',request+'，重構後端',request+' ./a/../../b',request+'\n自動部署',request+'，先暫停',
    '使用 DesignWeave 全自動重構網站','使用 DesignWeave 寫 spec','使用 DesignWeave 換色'])assert.equal(classify(s).inspect,false,s)
  for(const s of ['只檢查','先給我建議','只讀','唯讀，預覽','不要修正'])assert.equal(classify(request+'，'+s).route,'audit')
  for(const s of ['先預覽','等我同意','不要套用','不改原站'])assert.equal(classify(request+'，'+s).route,'preview')
  await assert.rejects(main(['route','--request',request,'--write']))
})
test('OP1 | an unresolved site never grants access to the parent',async()=>{
  for(const mode of ['先預覽','只檢查','preview only','audit only']){
    const valid=classify(`${request} ./Client/ui-2，${mode}`)
    assert.equal(valid.site,'Client/ui-2')
    assert.equal(valid.route,/預覽|preview/u.test(mode)?'preview':'audit')
    for(const path of ['./Client.v2','./../x','./a/../../b','./','./Client v2','./甲','C:\\site','/site','./a ./b']){
      const s=`${request} ${path}，${mode}`
      assert.deepEqual(classify(s),{route:'clarify',inspect:false,copy:false,apply:false},s)
      await assert.rejects(optimizationAccess({request:s}),/direct website optimization request/)
    }
  }
})
test('OP1 | scope, fresh approval, narrowing and cancellation',async()=>{
  const root=await mkdtemp(join(tmpdir(),'op-intent-'))
  await mkdir(join(root,'Client'))
  const hash='a'.repeat(64),stop=new AbortController()
  const grant=await optimizationAccess({root,request:request+' ./Client',signal:stop.signal})
  assert.equal(basename(grant.root),'Client')
  await assert.rejects(grant.permit(hash))
  grant.freeze(hash)
  assert.throws(()=>grant.freeze(hash))
  await assert.rejects(grant.permit('b'.repeat(64)))
  await grant.permit(hash)
  stop.abort()
  await assert.rejects(grant.permit(hash))
  await grant.check('restore')
  grant.close()
  await assert.rejects(grant.check('restore'))
  const preview=await optimizationAccess({root,request:request+'，等我同意'})
  assert.throws(()=>preview.freeze(hash))
  await assert.rejects(preview.check('write'))
  await assert.rejects(optimizationAccess({root,request,allowed:()=>false}))
})
