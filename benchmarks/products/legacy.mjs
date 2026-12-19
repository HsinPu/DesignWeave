// Replay the earlier site checks against the unpacked gallery, without using application internals.
// Run from the repository root. The reference scenarios stay outside the offline product.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {chromium} from 'playwright'
import {step} from '../../skills/designweave/scripts/check.mjs'
import {replay} from '../flagships/replay.mjs'

const [dir,output,...args]=process.argv.slice(2)
assert.ok(dir&&output&&!args.length,'Usage: node benchmarks/products/legacy.mjs GALLERY NEW_REPORT.json')
const root=resolve(dir),load=async p=>JSON.parse(await readFile(p))
const base=await load('benchmarks/products/baseline.json')
const current=await load('package.json')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const checked=async path=>{
  const bytes=await readFile(join(root,path))
  assert.equal(hash(bytes),hash(await readFile(path)),path)
  return hash(bytes)
}
const sites=base.sites.filter(s=>s.entry.startsWith('examples/'))
const products=base.sites.filter(s=>s.entry.startsWith('library/flagships/')).map(s=>s.id)
assert.equal(sites.length,81)
assert.equal(products.length,5)
const sizes=[[1440,900],[390,844]]
const report={version:current.version,runtime:await checked('examples/site.js'),started:new Date().toISOString(),
  gallery:await checked('gallery/data.js'),cases:[]}
const browser=await chromium.launch({args:['--mute-audio']})
report.browser=browser.version()
const queue=sites.slice()
async function worker(){
  while(queue.length){
    const {id,entry}=queue.shift()
    const input='examples/'+id+'/check.json'
    const plan=await load(input)
    const observed={id,entry,check:hash(await readFile(input)),scenarios:[]}
    for(const file of plan.files)await checked(file)
    for(const c of plan.cases)for(const [width,height] of sizes){
      assert.equal(c.path,entry)
      const page=await browser.newPage({viewport:{width,height},offline:true,locale:'zh-TW',reducedMotion:'reduce'})
      page.setDefaultTimeout(7000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('external request')})
      try{
        const url=pathToFileURL(join(root,entry))
        url.search=new URLSearchParams(c.query||{}).toString()
        await page.goto(url.href)
        for(const selector of c.see)await page.locator(selector).first().waitFor({state:'visible'})
        for(const s of c.steps)await step(page,s,6000)
        assert.deepEqual(errors,[])
        observed.scenarios.push([c.id,width,c.steps.length])
      }catch(e){throw new Error([id,c.id,width,e.message].join(' '),{cause:e})}
      finally{await page.close()}
    }
    report.cases.push(observed)
    if(report.cases.length%10===0)console.log('Original sites',report.cases.length)
  }
}
try{await Promise.all([worker(),worker()])}finally{await browser.close()}
report.cases.sort((a,b)=>a.id.localeCompare(b.id))
const original=report.cases.flatMap(v=>v.scenarios).length
assert.equal(original,208)
const {stdout}=await promisify(execFile)(process.execPath,['benchmarks/extended/replay.mjs'],{
  env:{...process.env,DESIGNWEAVE_EXTENDED:root},windowsHide:true,encoding:'utf8'})
assert.match(stdout,/sites: 81, runs: 162, downloads: \d+, failures: \[\]/)
report.extended={runs:162,downloads:Number(stdout.match(/downloads: (\d+)/)[1]),log:hash(stdout)}
console.log(stdout.trim())
const evidence=await replay(products,{root:join(root,'library/flagships'),sizes,themes:['light'],faults:false,views:false})
assert.equal(evidence.flows,50)
const bytes=await readFile(join(evidence.output,'evidence.json'))
const data=JSON.parse(bytes)
for(const [file,digest] of Object.entries(data.source))if(!file.endsWith('/patterns.json')){
  assert.equal(await checked('library/flagships/'+file),digest)
}
report.named={flows:evidence.flows,evidence:hash(bytes)}
report.total=original+report.extended.runs+evidence.flows
assert.equal(report.total,420)
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.log('Legacy receipts',original,report.extended,report.named,report.total)
