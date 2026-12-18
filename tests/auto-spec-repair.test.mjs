import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
import {httpCase,localCase} from './auto-spec-fixture.mjs'
import {prepare,reopen} from '../skills/designweave/scripts/auto-spec-work.mjs'
import {repair} from '../skills/designweave/scripts/auto-spec-repair.mjs'
import {rounds,budget} from '../skills/designweave/scripts/auto-spec-rounds.mjs'
import {digest} from '../skills/designweave/scripts/spec-model.mjs'

const sample=(source,n,coverage=4,codes)=>({report:{source,issues:(codes||Array.from({length:n},(_,i)=>'x'+i)).map(code=>({code,target:'P03'})),
  input:'source',run:'same',checked:3,counts:{facts:{applicable:4,covered:coverage}},screen:{views:80}}})
const proposal=()=>({signature:'same edit',targets:['P03']})
const fake=()=>({records:[],async reserve(r){this.records.push(r);return async result=>Object.assign(r,result)}})

test('AS7 | no progress, regression, cycles, exceptions, repeated plans and three attempts',async()=>{
  for(const [name,candidate] of [
    ['no-progress',sample('b',2)],['regression',sample('b',1,3)],['regression',sample('b',1,4,['new'])],
    ['no-progress',sample('a',1)],['attempt-failed',null]
  ]){
    const result=await rounds(sample('a',2),fake(),proposal,async()=>{if(!candidate)throw Error('injected');return candidate})
    assert.equal(result.reason,name)
    assert.equal(result.best.report.source,'a')
    assert.equal(result.used,1)
  }
  const cycle=await rounds(sample('a',3),fake(),proposal,async(_,p,i)=>sample(i===1?'b':'a',3-i))
  assert.equal(cycle.reason,'cycle')
  assert.equal(cycle.best.report.source,'b')
  const ledger=fake()
  const first=await rounds(sample('a',3),ledger,proposal,async()=>sample('b',3))
  const repeated=await rounds(first.best,ledger,proposal,async()=>assert.fail('repeated plan executed'))
  assert.equal(repeated.reason,'repeated-fix')
  const limit=await rounds(sample('a',5),fake(),proposal,async(_,p,i)=>sample('a'+i,5-i))
  assert.equal(limit.remaining,0)
  assert.equal(limit.used,3)
  assert.equal(limit.reason,'limit')
})
test('AS7 | fix an independently evidenced B03 and preserve the initial draft and project bytes',async t=>{
  const c=await httpCase(t)
  c.brief.journeys[0].moves[1].effect='清空搜尋條件後，直接要求下一頁。'
  await c.save(c.brief)
  const first=await prepare(...c.args)
  const before=await readFile(join(c.root,'index.html'))
  const job=await reopen(...c.args)
  const result=await repair({...job,browser:false})
  assert.equal(result.summary.used,1)
  assert.equal(result.summary.attempts[0].accepted,true)
  assert.equal(result.summary.quality,'draft')
  assert.equal(result.summary.unverified,2)
  assert.match(result.best.doc.flows[0].process[2].branch.detail,/保留/)
  assert.ok(result.summary.attempts[0].targets.some(k=>k.includes('B03')))
  assert.deepEqual(before,await readFile(join(c.root,'index.html')))
  assert.equal(digest(JSON.parse(await readFile(join(first.candidate,'data/spec.json')))),first.trace.source)
  const other=await localCase(t)
  const part=await prepare(...other.args,undefined,c.work)
  assert.equal((await budget(part)).used,1)
  const resumed=await reopen(...other.args)
  assert.equal((await budget(resumed)).used,1)
  const missing=await budget(resumed)
  await missing.reserve({before:'partial'})
  await assert.rejects(budget(job),/Missing|Incomplete/)
})
test('AS7 | never repair by deleting requirements, editing receipts or silently accepting a changed input',async t=>{
  const c=await localCase(t)
  const job=await prepare(...c.args)
  const changed=structuredClone(job.doc)
  changed.requirements[0].rule='replace the requirements'
  await writeFile(join(job.candidate,'data/spec.json'),JSON.stringify(changed))
  const r=await repair({...await reopen(...c.args),browser:false})
  assert.equal(r.summary.reason,'no-supported-change')
  assert.ok(r.summary.blocking>0)
  await writeFile(join(c.work,'trace.json'),'{}')
  await assert.rejects(reopen(...c.args),/Frozen/)
  await c.save({...c.brief,title:'different input'})
  await assert.rejects(reopen(...c.args),/frozen brief/)
})
test('AS7 | competing attempts cannot spend the same budget slot',async t=>{
  const c=await localCase(t)
  const job=await prepare(...c.args)
  const ledgers=await Promise.all([budget(job),budget(job)])
  const writes=await Promise.allSettled(ledgers.map(b=>b.reserve({before:'original'})))
  assert.equal(writes.filter(x=>x.status==='fulfilled').length,1)
  await writes.find(x=>x.status==='fulfilled').value({accepted:false,reason:'injected'})
  assert.equal((await budget(job)).used,1)
})
