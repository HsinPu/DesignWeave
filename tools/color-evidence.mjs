// Only complete, locally verified site matrices can contribute public state evidence.
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {devices,sha,json,environment} from '../benchmarks/colors/replay.mjs'
import {scopeFor,sources,identityFor,artifactDir} from '../benchmarks/colors/site-sources.mjs'
import {summarize,validateShard} from '../benchmarks/colors/site-cells.mjs'

const dir='skills/designweave/assets/'
const {catalog,baseline,ids,build}=await sources('dist/colors')
const target=artifactDir(build.runtime,'all')
const browser=await chromium.launch()
const env=environment(browser)
await browser.close()
const roots=[],detail=[],eligible=[]
const aggregate=()=>({total:0,passed:0,blocked:0,failed:0,manual:0,pairs:0})
const sums={route:aggregate(),state:aggregate()}
const add=(out,row)=>{for(const key of Object.keys(out))out[key]+=row[key]}
for(const item of baseline.inventory){
  const id=item.id,entry=catalog.cases[id]
  const scope=await scopeFor(item,entry,false)
  if(!scope)continue
  const evidence={id,version:item.version,source:item.source,bindingVersion:entry.bindingVersion,
    bindingHash:entry.bindingHash,coverageHash:entry.coverageHash,states:entry.states,scope:entry.scope}
  const found={route:aggregate(),state:aggregate()},excluded=[]
  for(const [width] of devices){
    const data=await json(target+'/'+id+'-'+width+'.json')
    validateShard(data,identityFor(build,env,entry,width,ids),item,ids)
    roots.push([id,width,data.digest])
    for(const type of ['route','state']){
      const subset=data.rows.filter(r=>r[0]===type)
      add(found[type],summarize(subset))
      for(const [,key,palette,requested,actual,status] of subset){
        if(status==='blocked'){
          assert.ok(type==='state'&&id==='filters'&&key==='dark'&&requested==='light'&&actual==='dark')
          excluded.push([key,width,palette,requested,actual])
        }
      }
    }
  }
  for(const type of ['route','state'])add(sums[type],found[type])
  assert.equal(found.route.total,item.routes.length*ids.length*4)
  assert.equal(found.state.total,entry.states.length*ids.length*4)
  // A group exclusion is emitted only when every palette has that same exclusion.
  const excludedModes=[...new Set(excluded.map(([k,w,,m,a])=>[k,w,m,a].join('/')))].map(s=>{
    const [state,width,theme,actual]=s.split('/')
    const subset=excluded.filter(([k,w,,m,a])=>state===k&&Number(width)===w&&theme===m&&actual===a)
    assert.deepEqual(subset.map(r=>r[2]).sort(),[...ids].sort())
    return [state,Number(width),theme,actual]
  })
  eligible.push({...evidence,excludedModes})
  detail.push({...evidence,routes:item.routes,phase:item.phase,excludedModes,...found})
}
assert.equal(roots.length,eligible.length*2)
assert.ok(eligible.length>0)
const stats=aggregate()
add(stats,sums.route)
add(stats,sums.state)
assert.equal(stats.total,stats.passed+stats.blocked)
const coverage={full:eligible.length,partial:baseline.inventory.length-eligible.length,
  routes:detail.reduce((n,e)=>n+e.routes.length,0),states:detail.reduce((n,e)=>n+e.states.length,0)}
const possible=baseline.inventory.reduce((n,e)=>n+e.routes.length+Object.keys(e.states).length,0)*ids.length*4
const header={schemaVersion:2,...build,digest:sha(JSON.stringify(roots)),environment:env}
const report={...header,coverage,possible,untested:possible-stats.total,stats,...sums,detail}
if(coverage.partial===0)assert.equal(report.untested,0)
const data=JSON.stringify({...header,paletteSet:ids,eligible})+'\n'
const bytes=Buffer.byteLength(data)
assert.ok(bytes<=131072,'State evidence exceeds the portable reader budget')
const lock={schemaVersion:2,bytes,sha256:sha(data),runtime:build.runtime,siteHash:build.siteHash,paletteHash:build.paletteHash}
const artifacts={
  [dir+'color-evidence.json']:data,
  [dir+'color-evidence-lock.json']:JSON.stringify(lock,null,2)+'\n',
  'benchmarks/results/site-colors.json':JSON.stringify(report,null,2)+'\n'
}
const mode=process.argv[2]
assert.ok(mode===undefined||mode==='--seal'||mode==='--review')
console.log(JSON.stringify({coverage,stats,untested:report.untested,bytes,digest:header.digest}))
if(mode!=='--review')for(const [name,content] of Object.entries(artifacts)){
  if(mode==='--seal')await writeFile(name,content)
  else assert.equal(sha(await readFile(name)),sha(content),'Unreviewed matrix for '+name)
}
