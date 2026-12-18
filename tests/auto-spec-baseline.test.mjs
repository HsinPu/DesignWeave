import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {main} from '../skills/designweave/scripts/spec.mjs'
import {prompt,schedule,assess,scoreLayouts,layouts} from '../benchmarks/auto-spec/protocol.mjs'

test('AS0 | reproduce the manual tool boundary without changing its authoring contract',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dw-as0-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  assert.equal((await main(['list'])).length,16)
  assert.equal((await main(['list']))[0].id,'SP-07')
  assert.deepEqual(await main(['list',prompt]),[])
  for(const sample of [false,true]){
    const dir=join(root,sample?'search':'empty'),file=join(dir,'data/spec.json')
    await main(sample?['example','SP-06',dir]:['init',dir])
    const doc=JSON.parse(await readFile(file))
    assert.deepEqual((await main(['check',dir])).uncovered,[])
    if(sample){
      const branch=doc.flows[0].process.find(n=>n.id==='P03').branch
      assert.equal(branch.id,'B03')
      assert.equal(doc.acceptance.find(a=>a.error==='CURSOR_EXPIRED').id,'AC-07')
      branch.detail='清空搜尋條件後，直接要求下一頁。'
    }else{
      assert.equal(doc.requirements.length,0)
      doc.requirements.push({id:'FR-01',priority:'P0',title:'預約',rule:'每人限訂一席。'})
    }
    await writeFile(file,JSON.stringify(doc))
    await main(['build',dir])
    const checked=await main(['check',dir])
    assert.equal(checked.consistent,true)
    assert.deepEqual(checked.uncovered,sample?[]:['FR-01'])
  }
})
test('AS0 | scoring refuses replay, repeated runs, missing classes and accidental wins',()=>{
  const runs=schedule()
  assert.equal(runs.length,36)
  assert.equal(new Set(runs.map(r=>r.key)).size,36)
  assert.equal(assess([],'host').natural,false)
  assert.equal(assess(runs,'host').stats.natural.passed,0)
  assert.throws(()=>assess([runs[0],runs[0]],'host'))
  const answers=layouts.flatMap(primary=>[1,2].map(n=>({key:primary+n,primary,acceptable:[primary],required:[]})))
  const rows=answers.map(({primary,key})=>({key,mode:'ranked',stable:true,primary,secondary:[]}))
  assert.equal(scoreLayouts(answers,rows).passed,true)
  rows[0].mode='fallback'
  rows[1].primary='SP-02'
  assert.equal(scoreLayouts(answers,rows).hits,30)
  assert.equal(scoreLayouts(answers,rows).passed,false)
  assert.throws(()=>scoreLayouts(answers,[...rows.slice(1),rows[1]]))
  assert.throws(()=>scoreLayouts(answers,rows.slice(1)))
})
