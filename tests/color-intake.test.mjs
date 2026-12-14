import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {compile,readSources,sha} from '../tools/palette-build.mjs'
import {series,distance} from '../skills/designweave/scripts/color-core.mjs'
const read=p=>JSON.parse(readFileSync(p))
test('reproduce each reviewed intake, total 120 original palettes in twelve families',()=>{
  const [catalog,items]=readSources('library/palettes')
  const {checkpoints}=read('benchmarks/results/color-intake.json')
  for(const row of checkpoints){
    const {index,near}=compile({...catalog,catalogVersion:row.catalogVersion},items.filter(x=>!row.include||row.include.includes(x.id)))
    assert.equal(index.entries.length,row.count)
    const bytes=Buffer.from(JSON.stringify(index)+'\n')
    assert.equal(bytes.length,row.bytes)
    assert.equal(sha(bytes),row.sha256)
    assert.equal(near.length,0)
    for(const key of series)assert.equal(index.entries.filter(e=>e.series===key).length,row.count/12)
    assert.equal(new Set(index.entries.map(e=>e.source.purpose)).size,row.count)
  }
})
test('each binding identifies a reviewed site and two visually distinct controls',()=>{
  const index=read('skills/designweave/assets/cases.json')
  const palettes=read('skills/designweave/assets/palettes.json')
  const files=readdirSync('library/bindings')
  assert.deepEqual(files.sort(),index.entries.map(e=>e.id+'.json').sort())
  let total=0
  for(const item of index.entries){
    const key=item.id
    const source=read('library/cases/'+key+'/case.json')
    const row=read('library/bindings/'+key+'.json')
    assert.equal(row.caseId,key)
    assert.equal(item.source,row.source)
    assert.equal(row.caseVersion,source.version)
    assert.deepEqual(row.states,source.states.map(s=>s.id))
    total+=row.states.length
    assert.ok(['full','partial','none'].includes(row.tier)&&row.scope.trim())
    if(row.tier==='none')continue
    assert.ok(row.anchors.length&&row.components.length)
    const [x,y]=row.samples.map(id=>palettes.entries.find(e=>e.id===id))
    const at=palettes.roles.indexOf('action.fill')
    assert.ok(distance(x.colors[0][at],y.colors[0][at])>.1,'too similar '+key)
  }
  assert.equal(total,391)
})
