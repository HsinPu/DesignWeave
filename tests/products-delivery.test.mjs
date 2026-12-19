import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {fixture} from './redesign-helper.mjs'
import {checkBudget} from '../benchmarks/products/budget.mjs'
import {inspectPanels} from '../benchmarks/products/panels.mjs'
import {inventory} from '../skills/designweave/scripts/redesign-inventory.mjs'

const json=async path=>JSON.parse(await readFile(path,'utf8'))
const run=promisify(execFile)
test('P9 | the 81 original route maps survive the integrated product scripts',async t=>{
  const {root,put}=await fixture(t)
  const {inventory:sites}=await json('benchmarks/fixtures/site-colors.json')
  assert.equal(sites.length,81)
  const routes=[],generated=new Map(),files=new Set()
  for(const {id,routes:pages} of sites){
    const {files:plan}=await json('examples/'+id+'/check.json')
    for(const file of plan)files.add(file)
    const entry='examples/'+id+'/index.html'
    const html=await readFile(entry,'utf8')
    const missing=[]
    for(const p of pages){
      if(html.includes('data-page="'+p+'"'))routes.push(entry+'#'+p)
      else missing.push(p)
    }
    if(missing.length)generated.set(entry,missing)
  }
  assert.equal(new Set(routes).size,361)
  assert.equal(generated.size,7)
  assert.equal([...generated.values()].flat().length,21)
  assert.ok(files.has('examples/site.js'))
  for(const path of files)await put(path,await readFile(path))
  const scan=await inventory(root)
  assert.deepEqual(scan.unknown,[])
  assert.deepEqual(scan.routes.map(route=>route.path),routes.sort())
  assert.ok(scan.routes.every(route=>route.kind==='static'))
  // Some product and project views are created from records at runtime.
  // Open their deep links separately, including each non-default object.
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({offline:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    for(const [entry,fragments] of generated)for(const fragment of fragments){
      const url=pathToFileURL(join(root,entry))
      url.hash=fragment
      await page.goto('about:blank')
      await page.goto(url.href)
      const view=page.locator('[data-page="'+fragment+'"]')
      await view.waitFor({state:'visible',timeout:4000})
      assert.equal(await page.locator('[data-page]:visible').count(),1)
      assert.ok((await view.innerText()).trim().length>0)
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
  // The same bundle with an unresolved route must still stop auto redesign.
  await put('examples/site.js',Buffer.concat([await readFile('examples/site.js'),
    Buffer.from('\nconst addedRoute={path: computedRoute()}\n')]))
  assert.deepEqual((await inventory(root)).unknown,[{file:'examples/site.js',reason:'runtime route or import'}])
})

test('P9 | draft changes, saved owners and product details survive route changes',async()=>{
  await run(process.execPath,['benchmarks/products/continuity.mjs'],{windowsHide:true})
})

test('P9 | missing, nonnumeric or out-of-budget timing samples reject delivery',async()=>{
  const base=await json('benchmarks/products/baseline.json')
  const saved=await json('benchmarks/products/acceptance.json')
  const report={...saved,sites:Object.fromEntries(saved.sites.map(s=>[s.id,s.measurements]))}
  const first=report.sites[saved.sites[0].id]
  const actual=checkBudget(report,base)
  assert.equal(actual.summary.readyMs.count,172)
  const sample=first[390]
  delete first[390]
  assert.throws(()=>checkBudget(report,base),/both widths/)
  first[390]=sample
  const old=sample.switchMs.max
  sample.switchMs.max=String(old)
  assert.throws(()=>checkBudget(report,base),/integer samples/)
  sample.switchMs.max=2501
  assert.throws(()=>checkBudget(report,base),/requires review/)
  sample.switchMs.max=old
  for(const widths of Object.values(report.sites))widths[1440].readyMs={median:451,max:600}
  assert.throws(()=>checkBudget(report,base),/p95 451 ms/)
})

test('P9 | published site and installed selection receipts match current identities',async()=>{
  const {version}=await json('package.json')
  for(const name of ['acceptance','adoption']){
    await run(process.execPath,['benchmarks/products/'+name+'.mjs'],{windowsHide:true})
    assert.equal((await json('benchmarks/products/'+name+'.json')).version,version)
  }
})

test('P9 | product panels detect touching actions, missing names and covered targets',async()=>{
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({offline:true,viewport:{width:320,height:844}})
    await page.setContent('<main data-page="home"><dw-section data-section="actions"></dw-section></main>')
    await page.evaluate(()=>{
      const shadow=document.querySelector('dw-section').attachShadow({mode:'open'})
      shadow.innerHTML=`<style>
        section{display:flex;flex-wrap:wrap;gap:6px}
        button,a{box-sizing:border-box;width:114px;min-height:44px;display:block}
        .cover{position:absolute;inset:0;background:white;z-index:1}
      </style><section><button>核對</button><a href="#draft">返回</a></section>`
    })
    const inspect=async focus=>{
      const {panels}=await page.evaluate(inspectPanels,{route:'home',focus})
      assert.equal(panels.length,1)
      return panels[0]
    }
    const original=await inspect(true)
    assert.deepEqual([original.controls,original.actions,original.gap,original.issues],[2,2,6,[]])
    await page.locator('dw-section section').evaluate(s=>s.style.gap='0px')
    assert.deepEqual((await inspect(false)).issues,[[1,'spacing',0]])
    await page.locator('dw-section section').evaluate(s=>{
      s.style.gap='10px'
      s.querySelector('button').textContent=''
      s.querySelector('a').tabIndex=-1
      const cover=document.createElement('div')
      cover.className='cover'
      s.append(cover)
    })
    const damaged=await inspect(true)
    assert.deepEqual(damaged.issues,[[0,'unnamed'],[0,'covered'],[1,'tab-order'],[1,'covered']])
  }finally{await browser.close()}
})
