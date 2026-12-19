import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {mkdir,mkdtemp,copyFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {colors,verifiedScope} from '../skills/designweave/scripts/colors.mjs'
import {checkRows,validateShard,summarize} from '../benchmarks/colors/site-cells.mjs'
const parse=p=>JSON.parse(readFileSync(p))
const sha=x=>createHash('sha256').update(x).digest('hex')
const root='skills/designweave/assets/'
const proof=parse(root+'color-evidence.json')
const report=parse('benchmarks/results/site-colors.json')
const inventory=parse('benchmarks/fixtures/site-colors.json').inventory
const scope={caseId:'beacon',caseVersion:'1.0.0',state:'start',theme:'dark',device:'desktop'}
const run=(id,fields={})=>colors({op:'search',schemaVersion:1,verifiedOnly:true,id,scope:{...scope,...fields}})
test('published evidence is bound to the exact case, device, mode, source and palette',async()=>{
  const found=await run('deep-tide')
  assert.equal(found.status,'matched')
  assert.equal(found.matches[0].evidence.width,1440)
  assert.equal(found.matches[0].theme,'dark')
  assert.equal(found.matches[0].evidence.matrix,proof.digest)
  for(const patch of [{caseVersion:'9.9.9'},{state:'fake'},{caseId:'absent'}]){
    assert.equal((await run('deep-tide',patch)).status,'no-match')
  }
  const filters=proof.eligible.find(e=>e.id==='filters')
  const special={caseId:filters.id,caseVersion:filters.version,state:'dark',device:'mobile'}
  assert.equal((await run('deep-tide',{...special,theme:'light'})).status,'no-match')
  assert.equal((await run('deep-tide',{...special,theme:'dark'})).status,'matched')
  assert.equal((await run('polar-node',{...special,theme:'dark'})).status,'matched')
  assert.equal((await run('polar-node',{...special,theme:'light',device:'desktop'})).status,'no-match')
})
test('every complete grid has the exact page/state product with no unresolved measurements',()=>{
  assert.equal(proof.schemaVersion,2)
  assert.equal(proof.digest,report.digest)
  assert.equal(report.possible,371040)
  assert.equal(report.stats.total+report.untested,report.possible)
  assert.equal(report.stats.passed+report.stats.blocked,report.stats.total)
  assert.equal(report.stats.failed+report.stats.manual,0)
  assert.equal(report.stats.blocked,240)
  assert.equal(sha(readFileSync(root+'palettes.json')),report.paletteHash)
  assert.equal(sha(readFileSync(root+'cases.json')),report.siteHash)
  const source=parse(root+'cases.json')
  const ids=parse(root+'palettes.json').entries.map(e=>e.id)
  assert.deepEqual(proof.paletteSet,ids)
  assert.equal(ids.length,120)
  const lock=parse(root+'color-evidence-lock.json')
  const raw=readFileSync(root+'color-evidence.json')
  assert.ok(lock.bytes===raw.length&&lock.bytes<=131072&&lock.sha256===sha(raw))
  let pass=0
  for(const c of source.entries){
    const binding=parse('library/bindings/'+c.id+'.json')
    const item=proof.eligible.find(x=>x.id===c.id)
    const slice=report.detail.find(e=>e.id===c.id)
    assert.equal(!!item,binding.tier==='full')
    assert.equal(!!slice,!!item)
    if(!item)continue
    const original=inventory.find(e=>e.id===c.id)
    const profile=parse('library/site-colors/'+c.id+'/coverage.json')
    assert.equal(sha(JSON.stringify(profile)),item.coverageHash)
    assert.equal(sha(JSON.stringify(binding)),item.bindingHash)
    assert.equal(slice.source,c.source)
    assert.deepEqual(item.states,binding.states)
    assert.deepEqual(profile.states,original.states)
    assert.deepEqual(slice.routes,original.routes)
    assert.equal(slice.route.passed,original.routes.length*480)
    assert.equal(item.states.length*480-item.excludedModes.length*120,slice.state.passed)
    pass+=slice.route.passed+slice.state.passed
  }
  assert.equal(pass,report.stats.passed)
  assert.equal(proof.eligible.length,report.coverage.full)
})
test('legacy evidence remains readable and incomplete or damaged evidence is rejected',async()=>{
  await mkdir('.artifacts',{recursive:true})
  const tmp=await mkdtemp(resolve('.artifacts/proof-'))
  const base=pathToFileURL(tmp+'/')
  for(const file of ['cases.json','cases-lock.json','palettes.json'])await copyFile(root+file,new URL(file,base))
  async function use(p){
    const raw=JSON.stringify(p)+'\n'
    await writeFile(new URL('color-evidence.json',base),raw)
    await writeFile(new URL('color-evidence-lock.json',base),JSON.stringify({
      schemaVersion:p.schemaVersion,bytes:Buffer.byteLength(raw),sha256:sha(raw),
      siteHash:p.siteHash,paletteHash:p.paletteHash,runtime:p.runtime}))
    return async s=>(await verifiedScope(s,base))?.({id:'deep-tide'})??null
  }
  const prior=parse('benchmarks/fixtures/color-evidence-v1.json')
  // A v1 receipt must fail with the current catalog and work with its original index.
  const read=await use(prior)
  assert.equal(await read(scope),null)
  for(const name of ['cases.json','cases-lock.json'])
    await copyFile('benchmarks/flagships/g0/'+name,new URL(name,base))
  assert.equal((await read(scope)).matrix,prior.digest)
  assert.equal(await read({...scope,caseId:'foldform'}),null)
  for(const name of ['cases.json','cases-lock.json'])await copyFile(root+name,new URL(name,base))
  assert.equal((await (await use(proof))(scope)).matrix,proof.digest)
  for(const mutate of [
    p=>p.paletteSet.pop(),p=>p.paletteSet.push(p.paletteSet[0]),
    p=>p.eligible.push(p.eligible[0]),p=>p.eligible.find(e=>e.id==='beacon').states.pop(),
    p=>p.eligible.find(e=>e.id==='beacon').source='stale',
    p=>p.eligible.find(e=>e.id==='beacon').scope='x'.repeat(131072),
    p=>p.schemaVersion=77
  ]){
    const copy=structuredClone(proof)
    mutate(copy)
    assert.equal(await (await use(copy))(scope),null)
  }
  const copy=structuredClone(proof)
  copy.eligible.find(e=>e.id==='filters').excludedModes=[]
  assert.equal(await (await use(copy))({...scope,caseId:'filters',caseVersion:copy.eligible.find(e=>e.id==='filters').version,state:'dark',theme:'light'}),null)
})
test('shards reject missing or duplicated measurements, wrong mode and stale identity',()=>{
  const site={id:'sample',routes:['home'],states:{start:'home'}},ids=['a']
  const rows=['route','state'].flatMap((type,i)=>['light','dark'].map(m=>
    [type,i?'start':'home','a',m,m,'pass',3,5,3.5,1]))
  const identity={runtime:'example'}
  const data={identity,rows,stats:summarize(rows),issues:[],digest:sha(JSON.stringify(rows))}
  validateShard(data,identity,site,ids)
  assert.throws(()=>validateShard(data,{runtime:'other'},site,ids))
  assert.throws(()=>validateShard({...data,digest:'bad'},identity,site,ids))
  for(const corrupt of [r=>r.pop(),r=>r[1]=r[0],r=>r[1][4]='light',r=>r[2][5]='manual',r=>r[3][9]=0,r=>r[0][7]=4.499]){
    const broken=structuredClone(rows)
    corrupt(broken)
    assert.throws(()=>checkRows(broken,site,ids))
  }
})
