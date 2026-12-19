// Summarize finished browser evidence only. Keep raw per-scenario text and captures in the private run.
import {strict as assert} from 'node:assert'
import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {baseline,digest} from './protocol.mjs'
import {domains,json} from '../../skills/designweave/scripts/flagship-data.mjs'
import {directory} from '../../skills/designweave/scripts/flagships.mjs'
import {mapping} from './palettes.mjs'
import {original} from './replay.mjs'

// Preserve the G7 and G9 matrices. Only the current gallery receives new measurements.
const file=new URL('./gallery-matrix.json',import.meta.url)
const read=async path=>JSON.parse(await readFile(path))
const trust='tools/flagship-trust.json'
const source=digest(await readFile(trust))
const db=await directory(),manifest=await db.read('flagship-pack.json')
const pack=digest(json(manifest.files))
const [action,evidence,sample,viewport,...extra]=process.argv.slice(2)
const focusSource=digest(await readFile(new URL('./focus.mjs',import.meta.url)))
const all=(found,expected)=>assert.deepEqual(found.map(json).sort(),expected.map(json).sort())
async function verifyFocus(folder,browser,products){
  const raw=await readFile(join(folder,'focus.json'))
  const f=JSON.parse(raw)
  assert.equal(f.schemaVersion,1)
  assert.equal(f.browser,browser)
  assert.equal(f.pack.digest,pack)
  assert.equal(f.pack.version,manifest.version)
  assert.equal(f.pack.status,'verified-files')
  assert.deepEqual(f.failures,[])
  const required=[]
  const sizes=[...baseline.resolutions,[320,640]]
  for(const {details} of products)for(const {task} of details)
    for(const [width,height] of sizes)for(const theme of baseline.themes)required.push([task,width,height,theme])
  all(f.results.map(r=>[r.task,r.width,r.height,r.theme]),required)
  assert.equal(f.passed,required.length)
  assert.equal(f.actions,f.results.reduce((sum,row)=>sum+row.actions.length,0))
  for(const {actions} of f.results){
    assert.equal(actions.at(-1).action,'final')
    for(const a of actions){
      assert.ok(a.view&&a.focused&&a.action)
      assert.deepEqual(a.issues,[])
    }
  }
  return {runs:f.passed,checks:f.actions,sizes,source:focusSource,receipt:digest(raw)}
}
async function build(base,other,viewport){
  const raw=await readFile(join(base,'evidence.json'))
  assert.equal(digest(raw),(await readFile(join(base,'complete.sha256'),'utf8')).trim())
  const r=JSON.parse(raw),c=await read(join(other,'sample.json'))
  assert.equal(r.schemaVersion,2)
  assert.ok(r.browser&&r.browser===c.version)
  assert.equal(c.pack.digest,pack)
  const colors=await mapping(original)
  assert.deepEqual(c.rows,colors.rows)
  assert.deepEqual(c.samples,colors.samples)
  const shots=new Set(),views=[],operations=[],samples=[],images=[],products=[]
  const exceptional={'ops-03':'rejected','admin-02':'locked','work-04':'conflict','cut-04':'invalid-interval','ai-02':'out-of-memory'}
  for(const section of ['workspace.js','workspace.css','icons.js','palettes.js']){
    const name='shared/'+section
    assert.equal(r.source[name],manifest.files[name])
  }
  for(const id of domains){
    const item=await db.product(id)
    assert.equal(r.source[id+'/patterns.json'],digest(JSON.stringify(item)))
    for(const p of ['app.js','index.html','site.css']){
      const name=id+'/site/'+p
      assert.equal(r.source[name],manifest.files[name])
    }
    const tasks=item.patterns.map(t=>t.flow)
    const details=[]
    for(const task of tasks){
      const faults=r.faults.filter(x=>x[0]===task)
      assert.equal(faults.length,1)
      assert.equal(faults[0][1],baseline.flows[task])
      const extra=r.extras.filter(x=>x[0]===task).map(x=>x[1])
      details.push({task,fault:baseline.flows[task],extra})
    }
    for(const [width,height] of baseline.resolutions)for(const mode of baseline.themes){
      for(const name of item.views)views.push([id,name,width,mode])
      for(const key of c.samples)samples.push([id,item.primary,key,mode,width,height])
      for(const task of tasks){
        operations.push([task,width,mode])
        for(const phase of ['before','after',exceptional[task]].filter(Boolean))
          images.push([task,width,height,mode,phase,item.version])
      }
    }
    products.push({id,version:item.version,views:60,operations:30,mappings:240,primary:item.primary,samples:72,details})
  }
  all(r.views,views)
  all(r.flows,operations)
  all(c.runs.map(a=>a.slice(0,6)),samples)
  all(r.images.map(a=>[a.task,a.width,a.height,a.theme,a.phase,a.version]),images)
  assert.deepEqual([r.faults.length,r.extras.length],[25,6])
  const allFaults=[...r.faults,...r.extras]
  assert.equal(new Set(allFaults.map(([k,name])=>k+'-'+name)).size,31)
  for(const [k,name,hash] of allFaults){
    assert.ok(Object.hasOwn(baseline.flows,k)&&/^[a-z-]+$/.test(name))
    assert.equal(digest(await readFile(join(base,k+'-'+name,k.split('-')[0],'site','app.js'))),hash)
  }
  for(const shot of r.images){
    assert.equal(shot.name,[shot.task,shot.width,shot.theme,shot.phase].join('-')+'.png')
    assert.ok(!shots.has(shot.name));shots.add(shot.name)
    const bytes=await readFile(join(base,shot.name))
    assert.equal(digest(bytes),shot.image)
    assert.equal(bytes.readUInt32BE(16),shot.width)
    assert.ok(bytes.readUInt32BE(20)>=shot.height)
    const state=await readFile(join(base,shot.name+'.json'))
    assert.equal(digest(state),shot.state)
    assert.equal(JSON.parse(state).role,shot.role)
    assert.equal(JSON.parse(state).view,shot.view)
  }
  return {schemaVersion:1,catalog:manifest.version,source,pack,browser:r.browser,
    receipts:{browser:digest(raw),colors:digest(await readFile(join(other,'sample.json')))},
    focus:await verifyFocus(viewport,r.browser,products),
    counts:{views:r.views.length,operations:r.flows.length,required:r.faults.length,extra:r.extras.length,
      images:shots.size,mappings:c.rows.length,samples:c.runs.length},palettes:c.samples,products,
    limits:['synthetic data','Chromium','sampled color flows only','does not measure assistant outcomes']}
}
if(action==='--record'){
  assert.ok(evidence&&sample&&viewport&&!extra.length,'Supply the product, palette and focus run directories')
  const report=await build(resolve(evidence),resolve(sample),resolve(viewport))
  await writeFile(file,JSON.stringify(report,null,2)+'\n')
  console.log(report.counts)
}else{
  assert.equal(action,'--check')
  const report=await read(file)
  assert.equal(report.source,source)
  assert.equal(report.pack,pack)
  assert.equal(report.catalog,manifest.version)
  assert.equal(report.focus.source,focusSource)
  assert.deepEqual([report.focus.runs,report.focus.checks],[200,1122])
  assert.deepEqual(report.counts,{views:300,operations:150,required:25,extra:6,images:330,mappings:1200,samples:360})
  console.log('Verified stored matrix identity and counts only',report.catalog,report.counts)
}
