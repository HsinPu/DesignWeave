// Independently replay product journeys against a checkout or a clean offline collection.
// No application imports. A deliberate one-field corruption must fail this same readback.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {inspectPanels} from './panels.mjs'
import {step} from '../../skills/designweave/scripts/check.mjs'

const [out,...only]=process.argv.slice(2)
if(!out)throw Error('Usage: node benchmarks/products/replay.mjs NEW_DIRECTORY [P2 | ... | case IDs]')
const json=async path=>JSON.parse(await readFile(path))
const base=await json(new URL('baseline.json',import.meta.url))
const root=resolve(process.env.DW_PRODUCTS_ROOT||'.')
const version=(await json('package.json')).version
const sites=base.sites.filter(row=>!only.length||only.includes(row.id)||only.includes(row.stage))
const stages=new Set(sites.map(row=>row.stage))
const tests={}
for(const phase of stages)Object.assign(tests,(await import('./'+phase.toLowerCase()+'.mjs')).default)
assert.ok(sites.length&&only.every(s=>sites.some(row=>[row.stage,row.id].includes(s))))
assert.deepEqual(sites.filter(row=>!tests[row.id]).map(row=>row.id),[],'missing journeys')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const metadata={format:1,started:new Date().toISOString(),version,source:hash(await readFile(join(root,'examples/site.js'))),runs:[]}
// The five workspaces have their own runtime and retain per-scene state.
const workspaceFiles=[...sites.filter(s=>s.entry.startsWith('library/flagships/')).flatMap(({id})=>
  ['index.html','site.css','app.js'].map(f=>'library/flagships/'+id+'/site/'+f))]
if(workspaceFiles.length)workspaceFiles.push(...['workspace.js','workspace.css','icons.js','palettes.js'].map(f=>'library/flagships/shared/'+f))
metadata.workspaces={}
for(const f of workspaceFiles)metadata.workspaces[f]=hash(await readFile(join(root,f)))
await mkdir(out)
const browser=await chromium.launch({args:['--mute-audio']})
const clean=s=>String(s).trim().replace(/\s+/g,' ')
const modes=['normal','recover','return']
const errors=[]
const selectors={main:'dw-workbench #workspace',ticket:'dw-workbench .ticket',problem:'dw-workbench #work-problem'}
async function replay(row,width,mode){
  const id=row.id
  const run={id,width,mode,steps:[],checks:[],images:[],files:[],failures:[]}
  const p=await browser.newPage({offline:true,locale:'zh-TW',viewport:{width,height:width===390?844:900},reducedMotion:'reduce'})
  p.setDefaultTimeout(4400)
  p.on('pageerror',e=>run.failures.push(row.family==='login'?'login script error':e.message))
  p.on('request',req=>{if(/^https?:/.test(req.url()))run.failures.push('external request')})
  const loc=target=>typeof target==='string'?p.locator(selectors[target]||target).first():target
  const login=row.family==='login'
  const route=value=>{
    const {search,hash}=new URL(value)
    if(login&&(search||hash&&!row.views.includes(hash.slice(1))&&!/^#workbench(?:-review|-records)?$/.test(hash))){
      if(!run.failures.includes('login route'))run.failures.push('login route')
      return '[withheld]'
    }
    return hash
  }
  if(login){
    p.on('framenavigated',f=>{if(f===p.mainFrame())route(f.url())})
    await p.addInitScript(()=>{
      const set=Storage.prototype.setItem
      let writes=0
      Object.defineProperty(window,'dwObservedWrites',{get:()=>writes})
      Storage.prototype.setItem=function(...args){writes++;return set.apply(this,args)}
    })
  }
  // Login selectors and even native check arguments can contain practice codes.
  const record=(action,...args)=>run.steps.push([route(p.url()),action,...login?[]:args])
  const visit=async key=>{
    record('visit',key)
    await p.evaluate(key=>{location.hash=key},key)
    if(row.entry.startsWith('library/flagships/'))await loc('body[data-view="'+key+'"]').waitFor()
    else if(key.startsWith('workbench'))await loc('main').waitFor()
    else await loc('[data-page="'+key+'"]').waitFor()
  }
  const wait=async target=>loc(target).waitFor()
  async function inspectActions(){
    if(!row.entry.startsWith('examples/'))return
    const {panels}=await p.evaluate(inspectPanels)
    for(const panel of panels)assert.deepEqual(panel.issues,[],id+' / '+panel.key+' '+JSON.stringify(panel.issues))
  }
  const click=async target=>{
    record('click',String(target))
    const el=loc(target)
    await el.waitFor({state:'visible'})
    await inspectActions()
    await el.click()
  }
  const fill=async(target,value)=>{record('fill',target,String(value));await loc(target).fill(String(value))}
  const select=async(target,value)=>{record('select',target,String(value));await loc(target).selectOption(String(value))}
  const op=name=>'[data-op="'+name+'"]:visible'
  const cmd=name=>'dw-workbench [data-cmd="'+name+'"]'
  const field=key=>'dw-workbench [data-field="'+key+'"]'
  const pick=(name,value)=>click('dw-workbench [data-pick="'+name+'"][data-value=\''+JSON.stringify(value)+'\']')
  const work=async()=>{await visit('workbench');await wait('dw-workbench [data-step="edit"]')}
  const review=async()=>{await click('dw-workbench .primary[data-cmd="review"]');await wait('dw-workbench [data-cmd="commit"]')}
  const commit=async()=>{await click(cmd('commit'));await wait('ticket')}
  const save=async()=>{await review();await commit()}
  const back=async()=>{await click('dw-workbench .product.return');await loc('main').waitFor({state:'hidden'})}
  const get=async target=>{const el=loc(target);await el.waitFor();return clean(await el.textContent())}
  function equal(name,value,expected){
    assert.deepEqual(value,expected,name+' received '+JSON.stringify(value)?.slice(0,180)+' expected '+JSON.stringify(expected))
    run.checks.push({name,actual:value,expected})
  }
  function check(name,actual,expected){
    const pos=actual.indexOf(expected)
    assert.ok(pos>=0,`${name} | missing "${expected}" in "${actual.slice(0,310)}"`)
    return actual.slice(pos,pos+expected.length)
  }
  async function see(target,...values){
    const text=await get(target)
    for(const value of values)equal(String(target),check(String(target),text,value),value)
  }
  async function value(key,want){
    const input=loc(key)
    await input.waitFor({state:'visible'})
    equal(key,await input.inputValue(),String(want))
  }
  async function reject(message){
    await click('dw-workbench .primary[data-cmd="review"]')
    await see('problem',message)
  }
  const repair=async message=>{await reject(message);await click(cmd('fix'))}
  async function trap(name,target,expected,wrong){
    const el=loc(target),real=await get(el)
    equal(name,check(name,real,expected),expected)
    if(width!==1440)return
    assert.equal(mode,'normal')
    assert.equal(run.control,undefined)
    assert.notEqual(expected,wrong)
    const changed=real.replaceAll(expected,wrong)
    assert.ok(changed.includes(wrong)&&!changed.includes(expected))
    const original=await el.evaluate((n,s)=>{
      const before=n.innerHTML
      n.textContent=s
      return before
    },changed)
    try{
      const bad=await get(el)
      assert.equal(bad,changed)
      assert.throws(()=>check(name,bad,expected),e=>e.code==='ERR_ASSERTION'&&e.message.startsWith(name+' | missing'))
      run.control={name,field:String(target),expected,injected:wrong,detected:true}
    }finally{
      await el.evaluate((n,html)=>{n.innerHTML=html},original)
    }
  }
  async function snap(name,target){
    if(target)await loc(target).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
    await inspectActions()
    const dimensions=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth])
    assert.ok(dimensions[0]<=dimensions[1]+1,'document overflow '+dimensions)
    const file=`${id}-${width}-${mode}-${name}.png`
    const bytes=await p.screenshot({path:join(out,file),animations:'disabled'})
    run.images.push({file,hash:hash(bytes)})
  }
  async function download(target,binary=false){
    const [file]=await Promise.all([p.waitForEvent('download'),click(target)])
    const bytes=await readFile(await file.path())
    assert.ok(bytes.length)
    run.files.push({name:file.suggestedFilename(),hash:hash(bytes),bytes:bytes.length})
    if(binary)return bytes
    return bytes.toString('utf8').replace(/^\ufeff/,'')
  }
  const native=async()=>{
    const plan=await json('examples/'+id+'/check.json')
    for(const a of plan.cases[0].steps){record(...a);await step(p,a,5000)}
  }
  try{
    await p.goto(pathToFileURL(join(root,row.entry)).href)
    if(mode==='normal')await snap('entry')
    await tests[id][mode]({id,mode,width,p,loc,click,fill,select,op,cmd,field,pick,wait,work,review,commit,save,back,get,see,value,reject,repair,equal,trap,snap,download,native,visit,record})
    if(mode==='normal'&&width===1440)assert.ok(run.control,'missing matched negative control')
    assert.ok(run.checks.length>=2,'each journey needs at least two readbacks')
    await snap('result')
    if(login){
      route(p.url())
      equal('ephemeral login',await p.evaluate(()=>[localStorage.length,sessionStorage.length,window.dwObservedWrites]),[0,0,0])
      equal('no login downloads',run.files.length,0)
    }
  }catch(e){
    run.failures.push(login?'login step '+run.steps.length+' / '+(e.name||'failed'):String(e.stack||e).slice(0,1100))
    if(!login)await p.screenshot({path:join(out,id+'-'+width+'-'+mode+'-failure.png')}).catch(()=>{})
  }finally{
    await p.close()
    metadata.runs.push(run)
    if(run.failures.length){
      errors.push([id,width,mode,run.failures])
      console.error(id,width,mode,run.failures.join(' ').slice(0,460))
    }
  }
}
try{
  for(const row of sites){
    for(const width of base.widths)for(const mode of modes)await replay(row,width,mode)
    console.log(row.id,metadata.runs.length,'journeys',errors.length,'failures')
    await writeFile(join(out,'report.json'),JSON.stringify(metadata,null,2)+'\n')
  }
}finally{await browser.close()}
console.log({sites:sites.length,journeys:metadata.runs.length,controls:metadata.runs.filter(r=>r.control).length,failures:errors.length})
for(const [f,sha] of Object.entries(metadata.workspaces))assert.equal(hash(await readFile(join(root,f))),sha,f)
if(errors.length)process.exitCode=1
