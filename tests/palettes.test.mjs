import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compile,readSources,sha} from '../tools/palette-build.mjs'
import {modes,roles,validatePalette,measure} from '../skills/designweave/scripts/color-core.mjs'

const [catalog,items]=readSources('library/palettes')
const originals=items.filter(x=>['cedar-sand','deep-tide','dusk-iris'].includes(x.id))
const base={...catalog,distinctions:[]}
test('author sources reproducibly rebuild both artifacts and retain all ordered values',()=>{
  const {index}=compile(catalog,items),bytes=readFileSync('skills/designweave/assets/palettes.json')
  const lock=JSON.parse(readFileSync('skills/designweave/assets/palettes-lock.json'))
  assert.equal(lock.sha256,sha(bytes))
  assert.equal(lock.bytes,bytes.length)
  assert.equal(index.entries.length,lock.count)
  assert.ok(bytes.length<=256*1024)
  assert.equal(bytes.toString(),JSON.stringify(index)+'\n')
  assert.deepEqual(index,compile(catalog,[...items].reverse()).index)
  for(const item of items){
    if(item.review.status!=='approved'||catalog.revoked.includes(item.id))continue
    const row=index.entries.find(r=>r.id===item.id)
    const values=validatePalette(item)
    modes.forEach((mode,i)=>{
      assert.deepEqual(row.colors[i],roles.map(k=>values[mode][k]))
      assert.ok(measure(values[mode]).pass)
    })
  }
  assert.equal(originals.length,3)
  assert.equal(validatePalette(originals[0]).light['action.fill'],'#1C5144')
})
test('withdrawal wins over approval and a draft cannot be queried',()=>{
  const copy=structuredClone(originals)
  copy[1].review.status='draft'
  const {index}=compile({...base,revoked:[copy[0].id]},copy)
  assert.deepEqual(index.entries.map(x=>x.id),[copy[2].id])
  copy[0].review.status='withdrawn'
  assert.throws(()=>compile(base,copy),/withdrawal/)
})
test('name collisions, identical and close palettes cannot silently ship',()=>{
  const copy=structuredClone(originals)
  copy[1].name=copy[2].name
  assert.throws(()=>compile(base,copy),/collision/)
  copy[1].name='Test'
  copy[1].modes=structuredClone(copy[2].modes)
  assert.throws(()=>compile(base,copy),/duplicate palette/)
  const {base:colors,roles:map}=copy[1].modes.dark
  colors[map['border.subtle']]='#897654'
  assert.throws(()=>compile(base,copy),/Review similar/)
  const distinction={ids:[copy[1].id,copy[2].id],reason:'fixture comparison'}
  assert.equal(compile({...base,distinctions:[distinction]},copy).near.length,1)
  assert.throws(()=>compile({...base,distinctions:[distinction]},originals),/expired distinctions/)
  assert.throws(()=>compile({...base,roles:[...roles].reverse()},copy),/catalog/)
  assert.throws(()=>compile(base,[...originals,originals[0]]),/duplicate id/)
})
