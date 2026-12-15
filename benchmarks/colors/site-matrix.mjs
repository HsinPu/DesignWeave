import {chromium} from 'playwright'
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises'
import {parseArgs} from 'node:util'
import assert from 'node:assert/strict'
import {auditBatch} from './audit.mjs'
import {sha,devices,environment,pool,walk} from './replay.mjs'
import {scopeFor,sources,identityFor,artifactDir} from './site-sources.mjs'
import {summarize,validateShard,checkRows} from './site-cells.mjs'
import {resolveEntry} from '../../skills/designweave/scripts/color-query.mjs'

const {values:args}=parseArgs({options:{mode:{type:'string',default:'all'},candidate:{type:'string'},
  batch:{type:'string'},ids:{type:'string'},fresh:{type:'boolean'},jobs:{type:'string',default:'3'}}})
const {candidate,mode}=args
assert.ok(['smoke','series','all'].includes(mode))
if(candidate)assert.match(candidate,/^F[2-6]$/)
const dir=candidate?'.artifacts/colors/'+candidate+'/preview':'dist/colors'
const {catalog,baseline,palette,ids,build}=await sources(dir)
const dest=artifactDir(catalog.runtime,mode)
const selected=args.ids?.split(',')
const batch=args.batch||candidate
const active=baseline.inventory.filter(item=>catalog.cases[item.id].tier==='full'&&
  (!selected||selected.includes(item.id))&&(!batch||item.phase===batch))
assert.ok(active.length&&(!selected||active.length===selected.length),'Invalid or empty site selection')
const byFamily=new Map()
for(const row of palette.entries)if(!byFamily.has(row.series))byFamily.set(row.series,row.id)
assert.equal(byFamily.size,12)
const series=[...byFamily.values()]
const themeList=new Map(palette.entries.map(row=>[row.id,Object.entries(resolveEntry(row))
  .map(([mode,values])=>({mode,values,id:row.id}))]))
const start=performance.now()
await mkdir(dest,{recursive:true})
const browser=await chromium.launch()
const env=environment(browser)
const tasks=active.flatMap(item=>devices.map(([width,height])=>({item,width,height})))
const summary=[]
let progress=0
async function execute({item,width,height}){
  const {id}=item,entry=catalog.cases[id]
  const profile=await scopeFor(item,entry,candidate===item.phase)
  const palettes=mode==='all'?ids:mode==='series'?series:entry.samples
  assert.ok(palettes.length==={smoke:2,series:12,all:120}[mode])
  const identity=identityFor(build,env,entry,width,palettes)
  const output=dest+'/'+id+'-'+width+'.json'
  if(!args.fresh){
    try{
      const old=JSON.parse(await readFile(output,'utf8'))
      validateShard(old,identity,item,palettes)
      progress++
      return {id,width,stats:old.stats,cached:true}
    }catch(error){
      if(error.code!=='ENOENT')console.log('Rechecking',id,width)
    }
  }
  const entries=palettes.flatMap(k=>themeList.get(k))
  const rows=[],issues=[]
  const file=dir+'/sites/'+id+'/preview.html'
  const enable=async (page,test)=>{
    const pick=entries[test.id==='theme'||width===1440?0:1]
    assert.ok((await page.evaluate(p=>window.dwPreview.apply(p),pick)).ok)
  }
  const inspect=async(page,{kind,key,view})=>{
    assert.equal(kind==='state'?item.states[key]:key,view,id+' route')
    const params={entries,state:kind==='state'?key:'',target:kind+'/'+key,profile,
      protect:entry.protected,tier:entry.tier}
    const info=await page.evaluate(()=>[window.dwPreview?.hash,window.dwBinding?.coverageHash,window.dwPreview?.intact()])
    assert.deepEqual(info,[entry.bindingHash,entry.coverageHash,true])
    const results=await page.evaluate(auditBatch,params)
    assert.equal(results.length,entries.length)
    for(const r of results){
      const blocked=r.manual.length===1&&r.manual[0]==='native dark state excludes forced light'
      const status=r.failures.length?'fail':blocked?'blocked':r.manual.length?'manual':'pass'
      rows.push([kind,key,r.id,r.mode,r.actual,status,r.pairs,r.minText,r.minUI,r.regions||0])
      if(status==='fail'||status==='manual'){
        const reason=r.failures.concat(r.manual)
        if(issues.length<100&&!issues.some(i=>i.target===params.target&&i.mode===r.mode&&i.reason.join()===reason.join())){
          issues.push({target:params.target,palette:r.id,mode:r.mode,reason})
        }
      }
    }
  }
  const layout=await walk({browser,id,width,height,file,before:enable,inspect,after:enable})
  assert.deepEqual(layout.routes,item.routes)
  assert.deepEqual(layout.states,item.states)
  checkRows(rows,item,palettes,{complete:false})
  const stats=summarize(rows)
  const shard={identity,rows,stats,digest:sha(JSON.stringify(rows)),issues}
  if(!issues.length)validateShard(shard,identity,item,palettes)
  const temp=output+'.'+process.pid+'.tmp'
  await writeFile(temp,JSON.stringify(shard)+'\n')
  await rename(temp,output)
  if(++progress%8===0||issues.length||progress===tasks.length)
    console.log(progress+'/'+tasks.length,id,width,stats.passed+'/'+stats.total,
      issues.length?JSON.stringify(issues[0]).slice(0,250):'ok',Math.round((performance.now()-start)/1000)+'s')
  return {id,width,stats}
}
try{
  const results=await pool(tasks,Number(args.jobs),async task=>{
    try{return await execute(task)}
    catch(e){throw Error(task.item.id+' '+task.width+': '+e.message.slice(0,400),{cause:e})}
  })
  const stats=Object.fromEntries(['total','passed','manual','blocked','failed','pairs'].map(k=>
    [k,results.reduce((v,r)=>v+r.stats[k],0)]))
  const ms=Math.round(performance.now()-start)
  const run={mode,sites:active.length,slices:results.length,cached:results.filter(r=>r.cached).length,
    runtime:catalog.runtime,stats,ms,nodePeakKiB:process.resourceUsage().maxRSS}
  await writeFile(dest+'/run-'+(batch||'all')+'.json',JSON.stringify({...run,results},null,2)+'\n')
  console.log(JSON.stringify(run))
  if(stats.failed||stats.manual)process.exitCode=1
}finally{await browser.close()}
