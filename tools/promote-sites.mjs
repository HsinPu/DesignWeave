// Dry-run by default. A reviewed batch is promoted together or rolled back.
import {readFile,writeFile,unlink,realpath} from 'node:fs/promises'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {devices,json,sha,environment} from '../benchmarks/colors/replay.mjs'
import {validateShard} from '../benchmarks/colors/site-cells.mjs'
import {artifactDir,identityFor,scopeFor,sources} from '../benchmarks/colors/site-sources.mjs'

const [phase,action,...extra]=process.argv.slice(2)
assert.match(phase||'',/^F[2-6]$/)
assert.ok(!extra.length&&(action===undefined||action==='--apply'))
const compile=(...flags)=>execFileSync('python',['-B','-X','utf8','tools/color_preview.py',...flags],
  {stdio:'inherit',windowsHide:true})
compile('--verify','--candidate',phase)
const dir='.artifacts/colors/'+phase+'/preview'
const {catalog,baseline,build,ids,palette}=await sources(dir)
const sites=baseline.inventory.filter(i=>i.phase===phase)
assert.ok(sites.length)
const browser=await chromium.launch()
const env=environment(browser)
await browser.close()
const screens=artifactDir(build.runtime,'screens')
const data=await json(screens+'/checks.json')
assert.equal(data.runtime,build.runtime)
assert.equal(data.palette,'deep-tide')
assert.deepEqual(data.environment,env)
assert.equal(data.rows.length,sites.length*devices.length)
const families=new Map()
for(const row of palette.entries)if(!families.has(row.series))families.set(row.series,row.id)
const navigation=await json(artifactDir(build.runtime,'navigation')+'/'+phase+'.json')
assert.equal(navigation.runtime,build.runtime)
assert.deepEqual(navigation.environment,env)
assert.deepEqual(navigation.rows.map(row=>row.id),sites.map(site=>site.id))
for(const row of navigation.rows){
  assert.ok(row.history!=='home'&&catalog.cases[row.id].routes.includes(row.history))
  assert.match(row.print,/^[a-f0-9]{64}$/)
}
const files=[]
let cells=0
for(const item of sites){
  const {id,priority}=item
  assert.match(id,/^[a-z0-9-]+$/)
  const entry=catalog.cases[id]
  const scope=await scopeFor(item,entry,true)
  const file='library/bindings/'+id+'.json',pending='library/site-colors/'+id+'/candidate.json'
  for(const path of [file,pending])assert.equal(await realpath(path),resolve(path))
  const old=await readFile(file),next=await readFile(pending)
  assert.equal(sha(JSON.stringify(JSON.parse(old))),item.originalBinding,'Original binding drift '+id)
  assert.equal(JSON.parse(old).tier,'partial')
  assert.equal(entry.tier,'full')
  assert.equal(sha(JSON.stringify(JSON.parse(next))),entry.bindingHash)
  files.push({file,old,pending,next})
  for(const [width] of devices){
    for(const [step,keys] of [['smoke',entry.samples],['series',[...families.values()]],['all',ids]]){
      const input=await json(artifactDir(build.runtime,step)+'/'+id+'-'+width+'.json')
      validateShard(input,identityFor(build,env,entry,width,keys),item,keys)
      if(step==='all')cells+=input.rows.length
    }
    const screen=data.rows.find(r=>r.id===id&&r.width===width)
    assert.ok(screen&&screen.priority===priority&&screen.view===scope.states[priority])
    const {shots,diff}=screen
    assert.notEqual(shots.light.sha256,shots.dark.sha256)
    for(const mode of ['original','light','dark','restored']){
      const {file,sha256,bytes}=shots[mode]
      assert.equal(file,id+'-'+width+'-'+mode+'.png')
      const image=await readFile(screens+'/'+file)
      assert.equal(sha(image),sha256)
      assert.equal(image.length,bytes)
      assert.ok(diff.ok&&diff.different<=Math.min(96,image.readUInt32BE(16)*image.readUInt32BE(20)/10000)&&diff.delta<=2)
    }
    assert.equal(screen.same,shots.original.sha256===shots.restored.sha256)
  }
}
console.log(phase,files.length,'sites,',cells,'cells,',data.rows.length*4,'captures reviewed')
if(action==='--apply'){
  const written=[]
  try{
    for(const f of files){
      assert.ok((await readFile(f.file)).equals(f.old))
      written.push(f)
      await writeFile(f.file,f.next)
    }
    compile()
    assert.equal(sha(await readFile('dist/colors/catalog.js')),sha(await readFile(dir+'/catalog.js')))
    assert.equal((await sources('dist/colors')).build.runtime,build.runtime)
  }catch(e){
    for(const f of written)await writeFile(f.file,f.old)
    compile()
    throw e
  }
  for(const f of files){
    if((await readFile(f.pending)).equals(f.next))await unlink(f.pending)
  }
  console.log('Promoted. Run the cumulative matrix before sealing evidence.')
}
