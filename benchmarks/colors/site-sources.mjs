import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {json,sha} from './replay.mjs'
import {layouts} from '../flagships/layouts.mjs'
import {portableIndex} from '../../skills/designweave/scripts/colors.mjs'

const assets='skills/designweave/assets/'
const digestFile=async name=>sha(await readFile(name))
export async function sources(dir){
  const raw=await readFile(dir+'/catalog.js','utf8')
  const catalog=JSON.parse(raw.replace(/^window\.dwCatalog=/,''))
  const baseline=await json('benchmarks/fixtures/site-colors.json')
  const palette=await portableIndex()
  assert.equal(catalog.runtime,sha(JSON.stringify(catalog.manifest)))
  for(const [file,digest] of Object.entries(catalog.manifest)){
    assert.match(file,/^(?:[a-z.-]+|sites\/(?:index\.html|site\.js)|sites\/[a-z0-9-]+\/(?:preview\.html|binding\.css|binding\.js|reader\.js))$/)
    assert.equal(await digestFile(dir+'/'+file),digest,'Overlay drift '+file)
  }
  const paletteHash=await digestFile(assets+'palettes.json')
  const siteHash=await digestFile(assets+'cases.json')
  const released=await layouts()
  assert.equal(baseline.sourceHash,sha(released.historical))
  baseline.inventory=released.inventory(baseline.inventory)
  assert.equal(baseline.paletteHash,paletteHash)
  assert.equal(catalog.lock.sha256,paletteHash)
  assert.equal(sha(catalog.raw),paletteHash)
  assert.deepEqual(JSON.parse(catalog.raw),palette)
  const ids=palette.entries.map(e=>e.id)
  assert.equal(ids.length,120)
  assert.equal(new Set(ids).size,ids.length)
  assert.deepEqual(Object.keys(catalog.cases).sort(),baseline.inventory.map(c=>c.id).sort())
  const tests=['benchmarks/fixtures/site-colors.json','benchmarks/colors/layout-revisions.json','benchmarks/flagships/layouts.mjs','benchmarks/colors/replay.mjs','benchmarks/colors/site-cells.mjs',
    'benchmarks/colors/site-matrix.mjs','benchmarks/colors/audit.mjs','benchmarks/colors/site-sources.mjs',
    'skills/designweave/scripts/check.mjs']
  const runner=sha(JSON.stringify(await Promise.all(tests.map(digestFile))))
  const build={siteHash,paletteHash,engineVersion:palette.engineVersion,catalogVersion:palette.catalogVersion,
    runtime:catalog.runtime,runner}
  return {catalog,baseline,palette,ids,build}
}
export async function scopeFor(item,entry,candidate){
  const {id}=item
  const dir='library/site-colors/'+id
  const binding=await json(candidate?dir+'/candidate.json':'library/bindings/'+id+'.json')
  assert.equal(sha(JSON.stringify(binding)),entry.bindingHash)
  assert.equal(binding.caseId,id)
  assert.equal(entry.caseVersion,item.version)
  assert.equal(binding.caseVersion,item.version)
  assert.equal(entry.source,item.source)
  assert.equal(binding.source,item.source)
  assert.equal(binding.tier,entry.tier)
  assert.equal(binding.bindingVersion,entry.bindingVersion)
  assert.equal(binding.scope,entry.scope)
  assert.equal(await digestFile('library/cases/'+id+'/approval.json'),item.approval)
  assert.deepEqual(binding.states,Object.keys(item.states))
  assert.deepEqual(entry.states,binding.states)
  assert.deepEqual(binding.protected,entry.protected)
  if(entry.tier!=='full')return null
  const profile=await json(dir+'/coverage.json')
  assert.equal(sha(JSON.stringify(profile)),entry.coverageHash)
  assert.equal(profile.bindingHash,entry.bindingHash)
  assert.deepEqual(profile.routes,item.routes)
  assert.deepEqual(entry.routes,item.routes)
  assert.deepEqual(profile.states,item.states)
  assert.equal(profile.phase,item.phase)
  return profile
}

export const identityFor=(build,environment,entry,width,ids)=>({
  ...build,environment,id:entry.id,version:entry.caseVersion,source:entry.source,
  bindingVersion:entry.bindingVersion,bindingHash:entry.bindingHash,coverageHash:entry.coverageHash,
  width,palettes:ids
})
export const artifactDir=(runtime,mode)=>'.artifacts/colors/sites/'+runtime+'/'+mode
