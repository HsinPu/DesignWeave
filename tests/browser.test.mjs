import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {run,validate} from '../skills/designweave/scripts/check.mjs'
import {fixture,variant} from '../benchmarks/ledger.mjs'

const plan=JSON.parse(await readFile('examples/ledger/check.json','utf8'))
const controls=await fixture()
plan.files=Object.keys(controls)
plan.sizes=[[390,844]]
for(const c of plan.cases) {c.path=c.path.split('/').pop(); delete c.protectWidths}
const sandbox=async()=>{
  await mkdir('.artifacts',{recursive:true})
  return mkdtemp('.artifacts/test-check-')
}
const write=async(root,files)=>{
  for(const [key,data] of Object.entries(files)) await writeFile(join(root,key),data)
}
test('plans require unambiguous outcomes and known methods',()=>{
  validate(plan)
  for(const change of [{cases:[]},{sizes:[[600,600],[600,600]]},{files:['../hidden']},
    {files:null,origin:'https://example.org'}, {origin:'http://127.0.0.1:5000'},
    {cases:[{...plan.cases[0],steps:[['click','a']],events:{}}]},
    {cases:[{...plan.cases[0],steps:[['eval','a']]}]},
    {cases:[{...plan.cases[0],query:{token:57}}]},
    {cases:[{...plan.cases[0],path:'//localhost/'}]}])
    assert.throws(()=>validate({...plan,...change}))
})
test('M1 regression: a locally working fix still fails if it changes a protected page',async()=>{
  const root=await sandbox(), baseline=join(root,'baseline')
  await write(root,variant(controls,'overflow'))
  const initial=await run(plan,{root,mode:'capture',out:baseline})
  assert.equal(initial.status,'failed')
  assert.ok(initial.cases.slice(0,2).every(c=>c.issues.some(i=>i.reason==='bounds')))
  assert.ok(initial.cases.slice(2).every(c=>c.status==='passed'))
  const original=await readFile(join(baseline,'report.json'))
  await assert.rejects(run(plan,{root,mode:'capture',out:baseline}),{code:'EEXIST'})
  await assert.rejects(run(plan,{root,out:join(root,'no-ref')}),/baseline/)
  await assert.rejects(run({...plan,sizes:[[555,700]]},{root,out:join(root,'bad-ref'),baseline}),/mismatch/)
  const changed=variant(controls,'overflow')
  changed['ledger.css']+='\n@media(max-width:600px){.toolbar{flex-direction:column;align-items:flex-start}.toolbar h1{white-space:normal}}'
  await write(root,changed)
  const result=await run(plan,{root,out:join(root,'broad'),baseline})
  assert.equal(result.status,'failed')
  assert.ok(result.cases.slice(0,2).every(c=>c.status==='passed'))
  assert.ok(result.cases.slice(2).every(c=>c.issues.some(i=>i.reason==='protected-image')))
  await write(root,controls)
  const narrow=await run(plan,{root,out:join(root,'narrow'),baseline})
  assert.equal(narrow.status,'passed')
  assert.deepEqual(await readFile(join(baseline,'report.json')),original)
})
test('event assertions catch duplicate output even when the final text is identical',async()=>{
  const root=await sandbox()
  await write(root,variant(controls,'duplicate'))
  const local={...plan,cases:plan.cases.slice(0,2)}
  const result=await run(local,{root,out:join(root,'duplicate')})
  assert.equal(result.cases[0].status,'passed')
  assert.equal(result.cases[1].issues[0].reason,'event-mismatch')
  const noBrowser=await run(local,{root,out:join(root,'missing'),launch:{executablePath:join(root,'missing.exe')}})
  assert.equal(noBrowser.status,'unverified')
})

test('a strong single pixel, widespread drift, and dimension changes stay visible',async()=>{
  const {chromium}=await import('playwright')
  const {comparePixels}=await import('../skills/designweave/scripts/check.mjs')
  const browser=await chromium.launch()
  try {
    const page=await browser.newPage({viewport:{width:320,height:740}})
    await page.setContent('<style>body{margin:0}div{width:1px;height:1px}</style><div></div>')
    const a=await page.screenshot()
    await page.locator('div').evaluate(el=>el.style.background='#fefefe')
    assert.ok((await comparePixels(browser,a,await page.screenshot())).equal)
    await page.locator('div').evaluate(el=>el.style.background='#000')
    assert.equal((await comparePixels(browser,a,await page.screenshot())).equal,false)
    await page.locator('div').evaluate(el=>el.style.cssText='background:#fefefe;width:100px')
    assert.equal((await comparePixels(browser,a,await page.screenshot())).equal,false)
    await page.setViewportSize({width:321,height:740})
    assert.equal((await comparePixels(browser,a,await page.screenshot())).dimensionMismatch,true)
  } finally {await browser.close()}
})

test('protect desktop layout while permitting a mobile repair on the same route',async()=>{
  const root=await sandbox(), baseline=join(root,'initial')
  const local={...plan,sizes:[[390,844],[1440,900]],cases:[{...plan.cases[0],protectWidths:[1440]}]}
  await write(root,variant(controls,'overflow'))
  const first=await run(local,{root,mode:'capture',out:baseline})
  assert.deepEqual(first.cases.map(c=>[c.protected,c.status]),[[false,'failed'],[true,'passed']])
  const broad={...controls}
  broad['ledger.css']+='\n.toolbar{flex-direction:column}'
  await write(root,broad)
  const result=await run(local,{root,out:join(root,'overreach'),baseline})
  assert.equal(result.cases[0].status,'passed')
  assert.ok(result.cases[1].issues.some(i=>i.reason==='protected-layout'))
})

test('visible text alone cannot certify missing render assets, including a protected baseline',async()=>{
  const root=await sandbox()
  const local={files:['index.html'],sizes:[[390,844]],cases:[
    {id:'public',path:'index.html',see:['h1'],protect:true,steps:[['text','h1','Title']]}
  ]}
  const incomplete='<!doctype html><link rel="stylesheet" href="missing.css?secret=hidden">'+
    '<script src="missing.js"></script><h1>Title</h1><img src="missing.png" alt="poster">'
  await write(root,{'index.html':incomplete})
  const baseline=join(root,'incomplete')
  const first=await run(local,{root,mode:'capture',out:baseline})
  assert.equal(first.cases[0].completed,1)
  assert.equal(first.status,'unverified')
  assert.deepEqual(first.cases[0].missingResources,['image','script','stylesheet'])
  assert.ok(!JSON.stringify(first).includes('secret'))
  await write(root,{'index.html':'<!doctype html><h1>Title</h1>'})
  const after=await run(local,{root,baseline,out:join(root,'after')})
  assert.equal(after.status,'failed')
  assert.equal(after.cases[0].issues[0].reason,'missing-valid-reference')
})
