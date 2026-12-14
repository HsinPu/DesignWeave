// Seal a developer-reviewed matrix. A partial scope must never become a recommendation.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const sha=v=>createHash('sha256').update(v).digest('hex')
const read=async path=>JSON.parse(await readFile(path))
const dir='skills/designweave/assets/'
const root='.artifacts/colors/c6/'
const result=await read(root+'cells.json')
const index=await read(dir+'palettes.json')
const cases=await read(dir+'cases.json')
const siteHash=sha(await readFile(dir+'cases.json'))
const paletteHash=sha(await readFile(dir+'palettes.json'))
const preview=JSON.parse((await readFile('dist/colors/catalog.js','utf8')).replace(/^window\.dwCatalog=/,''))
for(const [path,expected] of Object.entries(preview.manifest)){
  assert.match(path,/^(?:[a-z.-]+|sites\/[a-z0-9-]+\/(?:preview\.html|binding\.css|binding\.js|reader\.js))$/)
  assert.equal(sha(await readFile('dist/colors/'+path)),expected,'changed overlay '+path)
}
const runtime=sha(JSON.stringify(preview.manifest))
const keys=cases.entries.map(c=>c.id)
const sampleById=new Map(index.entries.map(x=>[x.id,x]))
const meta=preview
const map=new Map(result.rows.map(r=>[r.ref.join('/'),r]))
assert.equal(result.rows.length,map.size)
assert.equal(result.total,map.size)
assert.equal(result.phase,'c6')
assert.equal(result.digest,sha(JSON.stringify(result.rows)))
assert.deepEqual(result.errors,[])
assert.deepEqual(result.failures,[])
assert.equal(result.paletteHash,paletteHash)
assert.equal(result.runtime,runtime)
assert.equal(result.engineVersion,index.engineVersion)
assert.equal(result.catalogVersion,index.catalogVersion)
assert.equal(index.entries.length,120)
assert.equal(keys.length,81)
assert.equal(Object.keys(meta.cases).length,keys.length)
assert.equal(result.slices.length,keys.length*2)
const detail=[],eligible=[],limitations={}
const {environment,digest,engineVersion,catalogVersion}=result
const header={schemaVersion:1,catalogVersion,engineVersion,siteHash,paletteHash,runtime,digest,environment}
for(const row of cases.entries){
  const id=row.id, binding=await read('library/bindings/'+id+'.json')
  const states=row.states.map(x=>x.id)
  assert.equal(binding.source,row.source)
  assert.equal(binding.caseVersion,row.version)
  assert.equal(meta.cases[id].bindingHash,sha(JSON.stringify(binding)))
  let tested=0,passed=0,manual=0,pairs=0,targets=0
  const exceptions=[]
  const slices=result.slices.filter(s=>s.id===id)
  assert.deepEqual(slices.map(s=>s.width),[1440,390])
  const palettes=slices[0].palettes
  assert.ok(binding.samples.every(p=>palettes.includes(p)))
  for(const slice of slices){
    assert.equal(slice.bindingHash,meta.cases[id].bindingHash)
    assert.equal(slice.source,row.source)
    assert.equal(slice.version,row.version)
    assert.equal(slice.tier,binding.tier)
    assert.deepEqual(slice.palettes,palettes)
    assert.deepEqual(slice.states,binding.states)
    assert.deepEqual([...states].sort(),[...binding.states].sort())
    for(const palette of palettes){
      assert.ok(sampleById.has(palette))
      for(const mode of ['light','dark'])for(const state of states){
        const ref=[id,state,slice.width,palette,mode].join('/')
        const item=map.get(ref)
        assert.ok(item,ref)
        map.delete(ref)
        pairs+=item.pairs
        if(item.pairs>0)targets++
        tested++
        if(item.status==='pass'){
          assert.ok(binding.tier==='full'&&item.actual===mode&&item.pairs>0)
          passed++
        }else{
          assert.equal(item.status,'manual')
          if(binding.tier==='full')exceptions.push([state,slice.width,palette,mode,item.actual])
          manual++
        }
      }
    }
  }
  const identity={id,version:row.version,source:row.source,bindingVersion:binding.bindingVersion,
    bindingHash:slices[0].bindingHash,states,palettes}
  if(binding.tier==='full')eligible.push({...identity,exceptions,scope:binding.scope})
  detail.push({...identity,tier:binding.tier,tested,passed,manual,targets,pairs})
}
assert.equal(map.size,0)
for(const item of result.manualItems){
  for(const issue of item.issues)limitations[issue]=(limitations[issue]||0)+1
}
const total=detail.reduce((n,s)=>n+s.states.length*120*4,0)
const tested=detail.reduce((n,s)=>n+s.tested,0)
const passed=detail.reduce((n,s)=>n+s.passed,0)
const pending=detail.reduce((n,s)=>n+s.manual,0)
const pilots=detail.filter(x=>['beacon','cove'].includes(x.id))
assert.equal(pilots.reduce((n,s)=>n+s.passed,0),4800)
assert.equal(total,187680)
assert.equal(tested,passed+pending)
assert.equal(result.pass,passed)
assert.equal(result.manual,pending)
const stats={total,tested,untested:total-tested,passed,failed:0,manual:pending,pairs:result.pairs,limitations,
  full:eligible.length,partial:detail.length-eligible.length,targets:detail.reduce((n,s)=>n+s.targets,0)}
const data=JSON.stringify({...header,eligible})+'\n'
const manifest={schemaVersion:1,bytes:Buffer.byteLength(data),sha256:sha(data),runtime,siteHash,paletteHash}
const report={...header,stats,notes:['Only sampled scopes at 1440x900 and 390x844. No blanket WCAG claim.',
  'Partial bindings and native conflicts are excluded from pass counts. Counts cover distinct tuples.'],detail}
const artifacts={
  [dir+'color-evidence.json']:data,
  [dir+'color-evidence-lock.json']:JSON.stringify(manifest,null,2)+'\n',
  'benchmarks/results/colors-c6.json':JSON.stringify(report,null,2)+'\n'
}
for(const [name,content] of Object.entries(artifacts)){
  if(process.argv[2]==='--seal')await writeFile(name,content)
  else assert.equal(sha(await readFile(name)),sha(content),'Unreviewed matrix for '+name)
}
console.log(stats,manifest)
