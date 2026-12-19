// Reduce local P8 evidence after independent inspection. No task artifacts or
// target source are added to the installed Skill.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {verify} from './selection.mjs'
const read=async name=>readFile(new URL(name,import.meta.url))
const load=async name=>JSON.parse(await read(name))
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const [action,searchPath,transferPath,...rest]=process.argv.slice(2)
assert.equal(rest.length,0)
const raw=await read('../../skills/designweave/assets/product-cases.json')
const db=JSON.parse(raw)
const inputs=await load('queries.json'),answers=await load('expected.json'),targets=await load('targets.json')
const report=new URL('adoption.json',import.meta.url)
const seed={schemaVersion:1,index:hash(raw),queries:hash(await read('queries.json')),answers:hash(await read('expected.json')),
  targets:hash(await read('targets.json')),catalog:db.catalog,named:db.named}
if(action==='--record'){
  const src=JSON.parse(await readFile(searchPath,'utf8'))
  verify(src)
  assert.ok(src.summary.cli)
  const bytes=await readFile(transferPath)
  const proof=JSON.parse(bytes)
  assert.equal(proof.records.length,86)
  const rows=proof.records.map(r=>{
    const {number,views,binding:b,expected}=r
    const match=src.rows.find(s=>s.number===number)
    const task=targets.find(x=>x.number===number)
    const id=match.first
    const e=db.entries.find(x=>x.id===id)
    assert.deepEqual(b.source,[id,e.version,match.flow,e.layout??e.version])
    assert.equal(b.status,'planned')
    assert.equal(b.verified,false)
    assert.equal(b.purpose,'repair-only')
    assert.deepEqual([b.route,b.component,b.preserve,r.field,r.unit],[task.route,task.component,task.preserve,task.field,task.unit])
    assert.deepEqual(e.keys.map(k=>b.map[k]),task.keys)
    assert.equal(expected.length,e.keys.length+1)
    for(const [v,data] of Object.entries(views)){
      const faults=data.actual.filter((x,i)=>x!==expected[i])
      assert.ok(data.protected&&/^[a-f0-9]{64}$/.test(data.sha256))
      assert.equal(data.actual.length,expected.length)
      assert.equal(faults.length,data.failures.length)
      assert.equal(data.failures.length,{candidate:0,original:expected.length-1,control:expected.length}[v])
    }
    return {number,id,version:e.version,flow:match.flow,usage:match.positiveBytes,excluded:match.negativeBytes,
      binding:b.map,readings:expected.length,receipt:hash(JSON.stringify(r))}
  })
  const entry={...seed,version:(await load('../../package.json')).version,browser:proof.browser,
    search:src.summary,transfer:hash(bytes),width:proof.width,rows,flows:src.flows}
  await writeFile(report,JSON.stringify(entry,null,2)+'\n')
}else assert.equal(action,undefined)
const record=JSON.parse(await readFile(report))
for(const [k,v] of Object.entries(seed))assert.deepEqual(record[k],v,k)
assert.equal(record.width,390)
assert.equal(record.search.cli,true)
assert.equal(new Set(record.rows.map(r=>r.id)).size,86)
assert.equal(record.rows.length,86)
assert.equal(record.flows.length,25)
assert.deepEqual(record.flows.map(f=>f.id).sort(),(await load('../../skills/designweave/assets/flagship-index.json'))
  .entries.flatMap(e=>e.actions.map(a=>a.flow)).sort())
assert.ok(record.flows.every(f=>f.matched&&f.blocked&&f.bytes<=12288))
for(const r of record.rows){
  assert.ok(inputs.some(x=>x.number===r.number))
  const expected=answers.find(x=>x.number===r.number)
  const ref=db.entries.find(x=>x.id===r.id)
  assert.deepEqual([r.id,r.version],[expected.id,ref.version])
  assert.equal(ref.action,expected.action)
  assert.deepEqual(ref.keys.map(k=>r.binding[k]),targets.find(x=>x.number===r.number).keys)
  assert.ok(r.usage<=12288&&r.excluded<=12288&&r.readings===ref.keys.length+1)
  assert.match(r.receipt,/^[a-f0-9]{64}$/)
}
console.log('Verified installed selection and field mapping receipts only',record.version,record.search,
  record.rows.reduce((n,r)=>n+r.readings*3,0),'readings')
