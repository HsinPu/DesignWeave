import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {colors} from '../skills/designweave/scripts/colors.mjs'
const parse=p=>JSON.parse(readFileSync(p))
const sha=x=>createHash('sha256').update(x).digest('hex')
const root='skills/designweave/assets/'
const proof=parse(root+'color-evidence.json')
const report=parse('benchmarks/results/colors-c6.json')
const scope={caseId:'beacon',caseVersion:'1.0.0',state:'start',theme:'dark',device:'desktop'}
const run=(id,fields={})=>colors({op:'search',schemaVersion:1,verifiedOnly:true,id,scope:{...scope,...fields}})
test('published evidence is bound to the exact case, device, mode, source and palette',async()=>{
  const found=await run('deep-tide')
  assert.equal(found.status,'matched')
  assert.equal(found.matches[0].evidence.width,1440)
  assert.equal(found.matches[0].theme,'dark')
  assert.equal(found.matches[0].evidence.matrix,proof.digest)
  for(const patch of [{caseVersion:'9.9.9'},{state:'fake'},{caseId:'foldform'}]){
    assert.equal((await run('deep-tide',patch)).status,'no-match')
  }
  const filters=proof.eligible.find(e=>e.id==='filters')
  const special={caseId:filters.id,caseVersion:filters.version,state:'dark',device:'mobile'}
  assert.equal((await run('deep-tide',{...special,theme:'light'})).status,'no-match')
  assert.equal((await run('deep-tide',{...special,theme:'dark'})).status,'matched')
  assert.equal((await run('polar-node',{...special,theme:'dark'})).status,'no-match')
})
test('no partial or stale binding can receive a verified result',()=>{
  assert.equal(proof.digest,report.digest)
  assert.equal(report.stats.total,187680)
  assert.equal(report.stats.passed+report.stats.manual+report.stats.failed,report.stats.tested)
  assert.equal(report.stats.failed,0)
  assert.equal(sha(readFileSync(root+'palettes.json')),report.paletteHash)
  assert.equal(sha(readFileSync(root+'cases.json')),report.siteHash)
  const source=parse(root+'cases.json')
  let pass=0
  for(const slice of report.detail){
    const c=source.entries.find(e=>e.id===slice.id)
    const binding=parse('library/bindings/'+slice.id+'.json')
    assert.equal(sha(JSON.stringify(binding)),slice.bindingHash)
    assert.equal(slice.source,c.source)
    const item=proof.eligible.find(x=>x.id===slice.id)
    assert.equal(!!item,binding.tier==='full')
    if(!item){assert.equal(slice.passed,0);continue}
    assert.deepEqual(item.states,binding.states)
    assert.deepEqual(item.palettes,slice.palettes)
    assert.equal(item.states.length*item.palettes.length*4-item.exceptions.length,slice.passed)
    pass+=slice.passed
  }
  assert.equal(pass,report.stats.passed)
})
