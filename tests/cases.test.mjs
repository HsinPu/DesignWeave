import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawnSync} from 'node:child_process'
import {lookup,loadIndex,rank,interpret,textBudget} from '../skills/designweave/scripts/cases.mjs'
const {catalog}=await loadIndex()
const brief='手機版陶藝工作坊報名，按地點篩選，查詢失敗可重試，選場時辨識額滿，核對材料費，返回保留選擇，淺色'
const ask=text=>lookup({text})

test('workshop: text and structured requests agree, with six distinct reasons',async()=>{
  const out=await ask(brief)
  assert.equal(out.access,'summary-only')
  assert.deepEqual(out.items.map(i=>[i.id,i.score]),[['exhibition',13],['market-cart',10],['filters',9]])
  assert.deepEqual(out.items.flatMap(i=>i.adds),['choose-slot','show-full','restore-choice','fee-breakdown','filter-list','retry'])
  assert.deepEqual(out.uncovered,[])
  const q=interpret({text:brief},catalog.taxonomy)
  assert.deepEqual(await lookup({...q,schemaVersion:1,mode:'create'}),out)
  assert.deepEqual((await lookup({...q,limit:1})).uncovered,['filter-list','retry','fee-breakdown'])
  for(const item of out.items){
    assert.ok(item.adds.every(k=>item.states.some(s=>s.actions.includes(k))))
    assert.equal(Object.values(item.points).reduce((a,b)=>a+b),item.score)
  }
})
test('normalization, phrase boundaries, exclusions and abstention',async()=>{
  assert.equal((await ask('ＭＯＢＩＬＥ：ＳＯＬＤ　ＯＵＴ，額滿')).items[0].score,5)
  for(const s of ['mobile RETRYING','手機 淺色 海報','mobile no retry','不需要篩選的手機頁','手機端不要顯示額滿','mobile no checkout but show subtotal','行動版篩選，不要重試']){
    assert.equal((await ask(s)).status,'no-match',s)
  }
  const english=await ask('admin filter mobile try again')
  assert.deepEqual(english.items[0].adds,['filter-list','retry'])
  assert.equal((await lookup({text:brief,excludeActions:['retry']})).items.length,2)
  for(const mode of ['fix','audit','memory'])assert.equal((await lookup({mode,text:brief})).status,'skipped')
  assert.equal((await lookup({mode:'audit',compare:true,text:brief})).status,'matched')
  assert.equal((await lookup({skip:true})).status,'skipped')
  assert.equal((await lookup({projectRule:true},{index:'missing'})).status,'project-rule')
  assert.equal((await lookup({text:brief},{index:'package.json'})).status,'index-unavailable')
})
test('explicit unknowns, invalid shape and overlong queries fail closed',async()=>{
  for(const value of [{text:'😀'.repeat(161)},{schemaVersion:0},{tags:[]},{mode:'x'},{actions:['x']},{primaryDevice:'tv'},
    {excludeActions:[1]},{industry:'unlisted'},{skip:1},{limit:0},{limit:6},{limit:1.1},null,'x']){
    assert.equal((await lookup(value)).status,'invalid-query')
  }
  assert.equal((await ask('😀'.repeat(160))).status,'no-match')
  for(const [input,code] of [[JSON.stringify({text:brief}),0],['{',2],['x'.repeat(8193),2]]){
    const cli=spawnSync(process.execPath,['skills/designweave/scripts/cases.mjs','--json'],{input,encoding:'utf8'})
    assert.equal(cli.status,code,cli.stderr)
    assert.equal(JSON.parse(cli.stdout).status,code?'invalid-query':'matched')
  }
})
test('stable ID tie-breaking, hard gates, distinct families, 5-case limit and text budget',()=>{
  const sample=catalog.entries[0]
  const actions=['a','b','c','d','e','f','g','h','i']
  const entries=actions.map((action,i)=>({...sample,id:action,family:i===1?'a':action,
    devices:i===2?[]:['mobile'],states:[{id:'start',actions:[action]}]})).reverse()
  const q={actions,excludeActions:[],requiredDevices:['mobile'],primaryDevice:'mobile',style:[],limit:5}
  const temp={...catalog,entries,revoked:['d']}
  const result=rank(temp,q)
  assert.deepEqual(result.items.map(x=>x.id),['a','e','f','g','h'])
  assert.deepEqual(result.uncovered,['b','c','d','i'])
  assert.deepEqual(rank({...temp,entries:entries.toReversed()},q),result)
  for(const e of entries)e.task='字'.repeat(2500)
  const bounded=rank(temp,q)
  assert.equal(bounded.truncated,true)
  assert.ok(Buffer.byteLength(JSON.stringify(bounded))<=textBudget)
  assert.ok(bounded.uncovered.includes('g'))
})
test('runtime catalog contains only reviewed state references',()=>{
  assert.ok(!catalog.entries.some(e=>['ledger','memory','review'].includes(e.id)))
  assert.equal(new Set(catalog.entries.map(e=>e.id)).size,catalog.entries.length)
  assert.ok(!JSON.stringify(catalog.entries).includes('benchmarks/'))
})
