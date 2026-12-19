import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const load=async path=>JSON.parse(await readFile(path))
const base=await load('benchmarks/products/baseline.json')
const flows=await load('library/extended/workflows.json')
test('P0 | keep the 1.95.0 observations separate from product acceptance',async()=>{
  assert.equal(base.version,'1.95.0')
  const {sites}=base
  assert.equal(sites.length,86)
  const named=['ops','admin','work','cut','ai']
  assert.deepEqual(sites.map(s=>s.id).sort(),[...flows.map(f=>f.id),...named].sort())
  assert.equal(new Set(sites.map(s=>s.family)).size,11)
  assert.deepEqual([2,3,4,5,6,7].map(n=>sites.filter(s=>s.stage==='P'+n).length),[6,21,13,16,17,13])
  assert.equal(sites.reduce((n,s)=>n+s.views.length,0),432)
  assert.deepEqual(base.widths,[1440,390])
  assert.equal(base.profile.samples,5)
  assert.equal(base.runs.original,208)
  assert.equal(base.runs.workbench,162)
  assert.equal(base.runs.workspace,50)
  assert.equal(base.runs.itemMismatches,12)
  assert.equal(base.runs.qtyMismatches,11)
  for(const s of sites){
    const multi=named.includes(s.id)
    assert.equal(s.entry,multi?'library/flagships/'+s.id+'/site/index.html':'examples/'+s.id+'/index.html')
    if(multi)assert.deepEqual(s.flows,(await load('library/flagships/'+s.id+'/patterns.json')).patterns.map(p=>p.flow))
    else assert.deepEqual(s.flows,[s.id+'#workbench'])
    for(const k of ['journey','exception','expected','protected','observed'])assert.ok(s[k]?.trim(),s.id+' '+k)
    assert.match(s.screensHash,/^[0-9a-f]{64}$/)
    assert.equal(new Set(s.views).size,s.views.length)
    for(const w of base.widths){
      const m=s.measurements[w]
      assert.ok(m.length===4 && m.every(Number.isFinite) && m[1]>=m[0] && m[3]>=m[2],s.id)
    }
  }
})
