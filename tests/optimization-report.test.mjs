import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdtemp,readFile,rm,writeFile,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {fixture,request} from '../benchmarks/optimization/controls.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'
import {report} from '../skills/designweave/scripts/op-report.mjs'

test('OP7 | stale evidence fails closed, private details are escaped and never enter the anonymous summary',async t=>{
  const work=await mkdtemp(join(tmpdir(),'op-report-'))
  t.after(()=>rm(work,{recursive:true,force:true}))
  const ctx={work,map:{id:'expected'},scope:{routes:['admin']}}
  await writeFile(join(work,'map.json'),'{}')
  const result={status:'unchanged',reason:'preview',missing:['<script>alert(1)</script> token=secret123 admin@email.site']}
  const paths=await report(ctx,result)
  const html=await readFile(paths.report,'utf8')
  assert.equal(result.reason,'unverified')
  assert.deepEqual(result.acceptance,{passed:false,blockers:['stale-evidence']})
  assert.doesNotMatch(html,/<script|secret123|admin@email|通過本次檢查/i)
  assert.match(html,/&lt;script&gt;/)
  assert.doesNotMatch(await readFile(paths.anonymous,'utf8'),/alert|admin|token|<img|script|href="#/i)
})
test('OP7 | original and copy are reachable offline on mobile, desktop, keyboard and print',async t=>{
  const root=await fixture()
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization({root,request:request+'，先預覽',driverRoot:process.cwd(),synthetic:true})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.ok(result.report&&result.acceptance.passed,JSON.stringify(result))
  const anon=await readFile(result.anonymous,'utf8')
  assert.doesNotMatch(anon,/Travel|\.claims|claim|desk\.|file:\/|<img|request|first|\.png|source|[a-f0-9]{16}/i)
  assert.deepEqual((await readdir(join(result.work,'anonymous'))).sort(),['index.html','report.css'])
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(result.report).href)
  assert.match(await page.locator('body').innerText(),/desk.css · gap/)
  assert.equal(await page.locator('#screens img').count(),20)
  assert.ok(await page.evaluate(()=>[...document.links].every(a=>!a.hash||document.getElementById(a.hash.slice(1)))))
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:840})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.waitForURL('**#decision')
  const summary=page.locator('#operations summary')
  await summary.focus()
  await page.keyboard.press('Space')
  assert.equal(await page.locator('#operations li:visible').count(),29)
  await page.evaluate(()=>Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()})))
  await page.emulateMedia({media:'print'})
  assert.equal(await page.locator('nav:visible').count(),0)
  assert.ok((await page.pdf({format:'A4'})).length>10000)
  assert.deepEqual(errors,[])
})
