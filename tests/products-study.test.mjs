// Verify the published reductions. These do not run, simulate or score a new assistant.
import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
const get=async name=>JSON.parse(await readFile(new URL('../benchmarks/products/'+name+'.json',import.meta.url)))
const fingerprint=s=>assert.match(s,/^[a-f0-9]{64}$/)
const ids=new Set((await get('baseline')).sites.map(s=>s.id))
const runs=await Promise.all(['trials','followup','requested'].map(get))

test('P8 | trial receipts keep unrequested lookups, misses, and correct choices distinct',()=>{
  const batches=new Set()
  for(const [index,r] of runs.entries()){
    const supplement=index===2
    for(const s of [r.inputs,r.rubric,r.audit])fingerprint(s)
    assert.ok(!batches.has(r.inputs))
    batches.add(r.inputs)
    assert.equal(r.arms.length,3)
    assert.equal(new Set(r.arms.map(a=>a.skill)).size,3)
    assert.equal(new Set(r.arms.map(a=>a.browser)).size,1)
    for(const a of r.arms){
      for(const s of [a.skill,a.raw,a.final])fingerprint(s)
      const edit=a.evidence.filter(e=>e.edit)
      assert.deepEqual(a.evidence.map(e=>[e.id,e.edit,e.family]),r.arms[0].evidence.map(e=>[e.id,e.edit,e.family]))
      assert.equal(new Set(a.evidence.map(e=>e.id)).size,supplement?11:22)
      assert.equal(edit.length,11)
      assert.equal(new Set(edit.map(e=>e.family)).size,11)
      for(const e of a.evidence){
        assert.ok(e.success&&e.scope)
        fingerprint(e.decision)
        fingerprint(e.result)
        if(e.retest)fingerprint(e.retest)
        assert.ok(Number.isSafeInteger(e.lookups)&&e.lookups>=0)
        if(!e.edit)assert.deepEqual([e.lookups,e.first,e.used],[0,null,[]])
        if(e.first)assert.ok(ids.has(e.first)&&e.lookups>0)
        else assert.equal(e.allowed,false)
        assert.ok(e.used.every(id=>ids.has(id)))
      }
      const c=a.totals
      assert.equal(c.fixed,edit.length)
      assert.equal(c.unchanged,supplement?0:11)
      assert.equal(c.inScope,a.evidence.length)
      assert.equal(c.controlQueries,0)
      assert.equal(c.withLookup,edit.filter(e=>e.lookups).length)
      assert.equal(c.skipped??0,11-c.withLookup)
      assert.equal(c.miss,edit.filter(e=>e.lookups&&!e.first).length)
      assert.equal(c.hit,edit.filter(e=>e.allowed).length)
      assert.equal(c.other,edit.filter(e=>e.first&&!e.allowed).length)
      assert.equal(c.used,edit.filter(e=>e.used.length).length)
      assert.ok(c.usedAllowed<=c.used)
      assert.equal(c.hit+c.other+c.miss,c.withLookup)
    }
  }
  assert.equal(runs[0].arms[2].skill,runs[1].arms[0].skill)
  assert.deepEqual(runs[1].arms.map(a=>a.skill),runs[2].arms.map(a=>a.skill))
  assert.deepEqual(runs[1].arms[0].evidence.filter(e=>e.edit).map(e=>[e.id,e.family]),
    runs[2].arms[0].evidence.map(e=>[e.id,e.family]))
})
