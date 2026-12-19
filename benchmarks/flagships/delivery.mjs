// Check the historical decision without opening private prompts, contacting a provider or publishing.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {directory} from '../../skills/designweave/scripts/flagships.mjs'
import {domains,json} from '../../skills/designweave/scripts/flagship-data.mjs'
import {verifyRuntime,fingerprint,pinned,revision,seal,successor} from './freeze.mjs'
import {audit} from './evaluate.mjs'
import {digest} from './protocol.mjs'

const read=file=>readFile(new URL(file,import.meta.url))
const parse=async file=>JSON.parse(await read(file))
const historical=async(file,sha)=>{
  const raw=await read(file)
  assert.equal(digest(raw),sha,'Changed evidence '+file)
  return JSON.parse(raw)
}

export async function checkDelivery(){
  const runtime=await verifyRuntime()
  const prior=await historical('./release-matrix.json',revision.matrix)
  assert.equal(prior.catalog,revision.catalog)
  const matrix=await historical('./gallery-matrix.json',successor.products.matrix)
  assert.notEqual(prior.pack,matrix.pack)
  assert.notEqual(prior.source,matrix.source)
  assert.deepEqual(prior.counts,matrix.counts)
  const pilot=await historical('./pilot.json','2b5a45c850f3926a2e64bce7fb6be60a21c80dc8ced2a59cb6c2207043ff9b46')
  const legacy=await historical('./legacy.json','a17eb8fc398a2cb8421c85b56ef7d02ff44b8dab973bc2e252e1d2a931e44c3c')
  assert.equal(pilot.freeze,fingerprint)
  assert.equal(pilot.candidate,pinned.version)
  assert.notEqual(pilot.freeze,runtime.fingerprint)
  assert.equal(pilot.scope,'exploratory-only')
  assert.equal(pilot.publication,'unverified')
  assert.deepEqual(pilot.formal,{runs:0,limitations:0,natural:0,completeTasks:0,netWins:null})
  const db=await directory()
  const pack=await db.read('flagship-pack.json')
  assert.equal(matrix.source,digest(await read('../../tools/flagship-trust.json')))
  assert.equal(matrix.pack,digest(json(pack.files)))
  assert.equal(matrix.catalog,pack.version)
  assert.equal(matrix.catalog,successor.products.catalog)
  assert.deepEqual(matrix.counts,{views:300,operations:150,required:25,extra:6,images:330,mappings:1200,samples:360})
  assert.deepEqual(matrix.products.map(p=>p.id),domains)
  assert.equal(matrix.focus.source,digest(await read('./focus.mjs')))
  assert.match(matrix.focus.receipt,/^[a-f0-9]{64}$/)
  assert.deepEqual([matrix.focus.runs,matrix.focus.checks],[200,1122])
  assert.deepEqual(pack.sites,domains)
  assert.deepEqual(db.index.entries.map(e=>e.id),domains)
  const sizes={}
  for(const k of ['index',...domains]){
    sizes[k]=(await read('../../skills/designweave/assets/flagship-'+k+'.json')).length
    assert.ok(sizes[k]<=65536)
  }
  for(const row of matrix.products){
    const product=await db.product(row.id)
    assert.equal(row.version,product.version)
    assert.equal(product.views.length,10)
    assert.equal(product.patterns.length,5)
    assert.deepEqual(row.details.map(d=>d.task),product.patterns.map(p=>p.flow))
    for(const [k,v] of Object.entries({views:60,operations:30,mappings:240,samples:72}))assert.equal(row[k],v)
  }
  const names=Object.keys(pack.files)
  assert.equal(names.length,44)
  assert.equal(names.filter(k=>k.endsWith('.webp')).length,20)
  const cases=await parse('../../skills/designweave/assets/cases.json')
  assert.deepEqual(legacy.sites.map(s=>s.id).sort(),cases.entries.map(c=>c.id).sort())
  assert.equal(legacy.sites.length,81)
  assert.equal(legacy.replays,208)
  assert.ok(legacy.sites.every(s=>s.qa==='untested'&&s.write==='untested'))
  const restricted=legacy.sites.filter(s=>!s.scanned).length
  assert.equal(restricted,11)
  const stage=await parse('./progress.json')
  assert.equal(stage.stage,'G9')
  for(const [lang,file] of [['en','README.md'],['zh','README.zh-TW.md']]){
    const doc=String(await read('../../'+file))
    assert.ok(doc.includes(stage[lang])&&doc.includes('**'+runtime.version+'**'))
    const linked=new Set([...doc.matchAll(/\(library\/flagships\/([a-z]+\/previews\/[a-z]+\.webp)\)/g)].map(m=>m[1]))
    assert.deepEqual([...linked].sort(),names.filter(k=>k.endsWith('.webp')).sort())
  }
  return {version:runtime.version,catalog:matrix.catalog,historicalCatalog:prior.catalog,candidate:runtime.candidate,scope:'stored-evidence-only',
    products:domains,counts:matrix.counts,viewport:{runs:matrix.focus.runs,checks:matrix.focus.checks},
    textBytes:sizes,legacy:{sites:81,replays:208,restricted},
    pilotSessions:Object.keys(pilot.pilot.sessions).length,
    formal:pilot.formal,required:{runs:seal.comparisons,limitations:seal.limits,natural:seal.discovery},
    publication:pilot.publication}
}

// An eligible result on the original candidate is still a historical result.
export function qualifies(report){
  return report.version===revision.version&&report.external?.candidate===revision.version&&
    report.external.publication==='eligible'
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const {values}=parseArgs({options:{'require-publication':{type:'boolean'},
    ledger:{type:'string'},hash:{type:'string'},holdout:{type:'string'},'release-seal':{type:'string'}}})
  const report=await checkDelivery()
  const supplied=[values.ledger,values.hash,values.holdout]
  if(supplied.some(v=>v!==undefined)||values['release-seal']!==undefined){
    assert.ok(supplied.every(Boolean),'Supply --ledger, --hash and --holdout together')
    const result=await audit(...supplied,values['release-seal'])
    report.external={candidate:result.candidate,freeze:result.freeze,observed:result.observed,
      gates:result.gates,publication:result.publication}
  }
  console.log(JSON.stringify(report,null,2))
  if(values['require-publication']&&!qualifies(report)){
    console.error('Publication blocked. The pilot and replay results cannot qualify a release.')
    process.exitCode=2
  }
}
