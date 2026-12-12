// Browser scoring is independent of inference. Never load raw output as executable code.
import {chromium} from 'playwright'
import {readFile,mkdir,writeFile,access} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {order,digest,limit,timeout} from './prompt.mjs'
import {assess} from './assess.mjs'
import {baselines,inspect,launchOptions} from './browser.mjs'
import {controlled} from './criteria.mjs'

const [name,...flags]=process.argv.slice(2)
assert.ok(/^trial-[a-z0-9-]+$/.test(name),'Use trial-NAME [--partial]')
const dest=resolve('.artifacts',name)
const read=async key=>JSON.parse(await readFile(join(dest,key+'.json'),'utf8'))
const run=await read('run')
for(const [key,hash] of Object.entries(run.source)){
  assert.ok(/^(?:\.\.\/){0,2}[a-zA-Z0-9][a-zA-Z0-9/_.-]+$/.test(key)&&!key.replace(/^(\.\.\/)+/,'').includes('..'))
  assert.equal(digest(await readFile(new URL(key,import.meta.url))),hash,key)
}
assert.deepEqual(run.trials,order().map(({task,mode,seed,repeat})=>({id:task.id,mode,seed,repeat})))
assert.equal(run.limit,limit)
assert.equal(run.timeout,timeout)
const evaluator={}
for(const key of ['measure.mjs','assess.mjs','browser.mjs','client.mjs','design.css']){
  evaluator[key]=digest(await readFile(new URL(key,import.meta.url)))
}
const exists=path=>access(path).then(()=>true,()=>false)
const browser=await chromium.launch(launchOptions)
try{
  const control=await baselines(browser)
  const browserVersion=browser.version()
  const checkHash=digest(JSON.stringify({evaluator,control,browserVersion,source:run.source}))
  const results=[]
  for(const {task,mode,seed,repeat} of order()){
    const id=task.id+'-'+repeat+'-'+mode
    if(flags.includes('--partial')&&!await exists(join(dest,id+'.json')))continue
    const raw=await read(id)
    assert.ok(raw.id===id&&raw.task===task.id&&raw.mode===mode&&raw.seed===seed&&raw.repeat===repeat)
    assert.ok(raw.read.caseBytes<=12288&&raw.read.images.length<=(mode==='C'?5:0))
    assert.equal(raw.read.access,{A:'none',B:'summary-only',C:'verified-text'}[mode])
    const folder=join(dest,'views',id)
    const record=join(folder,'receipt.json')
    const rawHash=digest(JSON.stringify(raw))
    if(await exists(record)){
      const cached=JSON.parse(await readFile(record,'utf8'))
      assert.ok(cached.checkHash===checkHash&&cached.rawHash===rawHash,'Start in a separate results directory after a change')
      results.push(cached.result)
      continue
    }
    await mkdir(folder,{recursive:true})
    const {spec,...diagnosis}=assess(task,raw)
    const checks=spec?await inspect(browser,task,spec,control,folder):[]
    const pass=checks.length===2&&checks.every(x=>!x.issues.length&&x.protected==='passed')&&
      !diagnosis.errors.length&&!diagnosis.flags.length&&!diagnosis.conflicts.length
    const {output, ...metadata}=raw
    const result={...metadata,...diagnosis,checks,pass}
    await writeFile(record,JSON.stringify({checkHash,rawHash,result},null,2)+'\n',{flag:'wx'})
    results.push(result)
    console.log(results.length+'/72',id,checks.length,'sizes')
  }
  if(!flags.includes('--partial')){
    assert.equal(results.length,72)
    const report={...run,evaluator,controlled,platform:process.platform,node:process.version,
      browser:browserVersion,control,results}
    delete report.trials
    await writeFile(join(dest,'measured.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  }
}finally{await browser.close()}
