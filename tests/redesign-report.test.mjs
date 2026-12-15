import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFile,writeFile,readdir,unlink} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {chosen,sample} from './redesign-helper.mjs'
import {openRun} from '../skills/designweave/scripts/redesign-inventory.mjs'
import {report,assess} from '../skills/designweave/scripts/redesign-report.mjs'

test('four-way proof stays grounded across changed inputs, broken evidence, manual review, print and a shareable summary',async t=>{
  const contract=sample()
  const {test:_,proof:__,...base}=contract.flows[1]
  contract.flows.push({...base,id:'roles',manual:'Verify role in local integration tests'},
    {...base,id:'print',exclude:'Not part of project'})
  const {work,run,root,put}=await chosen(t,{goal:'PRIVATE-TITLE <script>broken()</script>'},contract)
  const ctx=await openRun(work,root)
  const before=await report(ctx)
  assert.equal(before.status,'pending')
  assert.equal(before.counts.pending,6)
  assert.equal(before.counts.excluded,2)
  await run('apply',work,'pilot','--write')
  const result=await run('verify',work)
  assert.equal((await assess(ctx)).counts.passed,4)
  const input={schemaVersion:1,verification:result.id,rows:result.reviewKeys.map(key=>({key,status:'failed',
    method:'Simulated direct role access',evidence:'PRIVATE-NOTE unexpected permission'}))}
  await put('review.json',input)
  await run('review',work,'review.json')
  const bad=await report(ctx)
  assert.equal(bad.status,'failed')
  assert.equal(bad.counts.failed,2)
  const shared=await report(ctx,join(root,'share'))
  const dir=dirname(shared.path)
  assert.deepEqual(await readdir(dir),['index.html','summary.json'])
  for(const name of await readdir(dir)){
    const content=await readFile(join(dir,name),'utf8')
    assert.doesNotMatch(content,/PRIVATE|pilot|\.png|\.css|operator|https?:|site\/|ack-|permission|evidence\/|[a-f0-9]{40}/i)
    if(name==='summary.json')for(const row of JSON.parse(content).outcomes)
      assert.deepEqual(Object.keys(row),['item','size','status'])
  }
  await assert.rejects(report(ctx,dir),/new folder/)
  const browser=await chromium.launch()
  const p=await browser.newPage({offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  try{
    for(const path of [bad.path,bad.archive]){
      await p.goto(pathToFileURL(path).href)
      assert.equal(await p.locator('h1 script').count(),0)
      await p.click('#expand')
      const images=p.locator('img')
      assert.equal(await images.count(),16)
      await images.evaluateAll(imgs=>Promise.all(imgs.map(el=>{el.loading='eager';return el.decode()})))
      for(const path of await p.locator('a').evaluateAll(a=>a.map(e=>e.href))){
        const u=new URL(path)
        assert.equal(u.protocol,'file:')
        const bytes=await readFile(fileURLToPath(u))
        if(u.hash)assert.ok(bytes.includes('id="'+u.hash.slice(1)+'"'),path)
      }
      for(const width of [320,390,1440]){
        await p.setViewportSize({width,height:870})
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
      }
      await p.selectOption('#filter','failed')
      assert.equal(await p.locator('details[data-state]:visible').count(),2)
      await p.fill('#find','roles')
      await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')))
      assert.equal(await p.locator('details[data-state][open]:visible').count(),8)
      await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')))
      assert.equal(await p.locator('details[data-state]:visible').count(),2)
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
  const key='ack-390x844'
  const shot=join(dirname(result.report),key+'-after.png')
  const bytes=await readFile(shot)
  await unlink(shot)
  const missing=await assess(ctx)
  assert.equal(missing.rows.find(r=>r.key===key).status,'unverified')
  assert.equal(missing.counts.unverified,1)
  assert.equal(missing.total,6)
  await writeFile(shot,bytes)
  const original=await readFile(join(work,'checks.json'))
  await writeFile(join(work,'checks.json'),JSON.stringify({...contract.plan,timeoutMs:4200}))
  assert.equal((await assess(ctx)).counts.stale,6)
  await writeFile(join(work,'checks.json'),original)
  await put('site/ui.css','different')
  assert.equal((await report(ctx)).status,'stale')
  await writeFile(bad.path,'custom report')
  await assert.rejects(report(ctx),/unrelated report/)
  assert.equal(await readFile(bad.path,'utf8'),'custom report')
  assert.ok((await readFile(before.archive,'utf8')).includes('未執行'))
})
