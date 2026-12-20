import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdtemp,readFile,rm,writeFile,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {fixture,request} from '../benchmarks/optimization/controls.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'
import {controlHeading,measuredResult,report,sampleText} from '../skills/designweave/scripts/op-report.mjs'

test('Optimization | measure actual tap dimensions separately from suggested thresholds and incomplete rows',()=>{
  const hit={rule:'TAP-01',why:'enhanced-size',level:'advice',points:[
    {value:[84,33],expected:44},{value:[84,33],expected:44},{value:[82.125,33],expected:44}]}
  const body=measuredResult({},hit)
  assert.match(body,/84 × 33 px、82\.13 × 33 px/)
  assert.match(body,/建議寬高各至少 44 px，僅供改善參考/)
  assert.equal(sampleText(hit,hit.points[0]),'84 × 33 px')
  assert.equal(sampleText(hit,{value:{size:[13.75,21],neighbor:'untrusted'}}),'13.75 × 21 px')
  assert.equal(sampleText({rule:'COL-01'},{value:{ratio:2.484}}),'2.48 比 1')
  assert.equal(sampleText({rule:'GAP-01',property:'gap'},{value:12}),'12 px')
  assert.equal(sampleText({rule:'GAP-01'},{value:{gap:0}}),'0 px')
  assert.equal(sampleText({rule:'RWD-01'},{value:[100,120]}),'數值未確認')
  assert.equal(sampleText(hit,{value:'<script> token=not-a-value'}),'&lt;script&gt; [已遮蔽]')
  for(const value of [null,[10],['84',33],[-1,42],[12,NaN],[Infinity,11],{size:[12,'private']}])
    assert.equal(sampleText(hit,{value}),'數值未確認')
  const partial={...hit,points:[...hit.points,{value:null,expected:24}]}
  assert.match(measuredResult({},partial),/部分測點的尺寸未確認/)
  assert.doesNotMatch(measuredResult({},partial),/44 px|24 px/)
  assert.doesNotMatch(measuredResult({},{...hit,level:'P1',why:'target-spacing'}),/建議寬高/)
})

test('Optimization | label only an identified control with a consistent, unique and safe private name',()=>{
  const matches=[{frame:{id:'small'}},{frame:{id:'large'}}]
  const issue={rule:'TAP-01',selector:'body:nth-child(2) > input:nth-child(2)'}
  const frame=(id,name)=>({point:{id},controls:[{name,key:'body > input:nth-child(2)'}]})
  const a=frame('small','華語'), b=frame('large','華語')
  const title=(x=b)=>controlHeading({frames:[a,x]},issue,matches)
  assert.equal(title(),'「華語」的點擊範圍')
  for(const edited of ['英語','',null,'<img src=x>','A'.repeat(48),'資料\u202e','info@example.org','C:\\private\\folder','API_KEY','Bearer placeholder'])
    assert.equal(title(frame('large',edited)),'點擊範圍')
  assert.equal(title(frame('else','華語')),'點擊範圍')
  const duplicate={...b,controls:[...b.controls,{name:'華語',key:'#other'}]}
  assert.equal(title(duplicate),'點擊範圍')
  const privateField={...b,controls:[{...b.controls[0],type:'password'}]}
  assert.equal(title(privateField),'點擊範圍')
  assert.equal(controlHeading({frames:[a,b]},{...issue,points:[{point:'unknown'}]},matches),'點擊範圍')
  for(const name of ['<img src=x>','reader@example.org','API_KEY','Bearer placeholder','A'.repeat(48),'\u202emissing']){
    const frames=[frame('small',name),frame('large',name)]
    assert.equal(controlHeading({frames},issue,matches),'點擊範圍')
  }
})

test('OP7 | stale evidence fails closed, private details are escaped and never enter the anonymous summary',async t=>{
  const work=await mkdtemp(join(tmpdir(),'op-report-'))
  t.after(()=>rm(work,{recursive:true,force:true}))
  const ctx={work,map:{id:'expected'},scope:{routes:['admin']}}
  await writeFile(join(work,'map.json'),'{}')
  const result={status:'unchanged',reason:'preview',missing:['<script>alert(1)</script> token=secret123 admin@email.site']}
  const paths=await report(ctx,result)
  const html=await readFile(paths.report,'utf8')
  assert.equal(result.reason,'unverified')
  assert.match(html,/證據失效，不顯示原有改善數值/)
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
  const scope=page.locator('#decision .coverage')
  assert.match(await scope.locator('summary').innerText(),/1 頁 · 1 個路由和錨點 · 5 種寬度/)
  await scope.locator('summary').click()
  assert.match(await scope.innerText(),/29 \/ 29 項取得原站紀錄/)
  assert.match(await scope.innerText(),/滑鼠、鍵盤、觸控/)
  assert.equal(await scope.locator('a[href^="#screen-"]').count(),1)
  await scope.locator('summary').click()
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

test('Optimization | distinguish a source-only shared style inventory from browser evidence',async t=>{
  const {html,source}=await import('../benchmarks/optimization/controls.mjs')
  const root=await fixture({'history.html':html})
  t.after(()=>rm(root,{recursive:true,force:true}))
  const before=await source(root)
  const result=await runOptimization({root,request})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.equal(result.reason,'incomplete-scope')
  assert.deepEqual(result.routes,['history.html','index.html'])
  assert.deepEqual(result.files,[])
  assert.equal(result.acceptance,undefined)
  assert.equal(result.findings,undefined)
  assert.equal(result.candidate,undefined)
  const body=await readFile(result.report,'utf8')
  assert.match(body,/僅盤點來源/)
  assert.match(body,/相依檔案.*desk\.css.*history\.html.*index\.html/)
  assert.match(body,/仍需量測/)
  assert.match(body,/尚未完成可核對的畫面與操作檢查/)
  assert.match(body,/缺少可信的 parse5/)
  assert.match(body,/合成資料/)
  assert.doesNotMatch(body,/量測範圍內無需調整|已製作隔離副本|副本通過本次檢查|<img/)
  assert.doesNotMatch(await readFile(result.anonymous,'utf8'),/history|index\.html|desk\.css|合成資料/)
  assert.deepEqual(await source(root),before)
})

test('Optimization | a changed measurement runtime invalidates the preview at handoff',async t=>{
  const {implementation}=await import('../skills/designweave/scripts/auto-source.mjs')
  const {checkEvidence}=await import('../skills/designweave/scripts/op-report.mjs')
  const work=await mkdtemp(join(tmpdir(),'op-identity-'))
  t.after(()=>rm(work,{recursive:true,force:true}))
  const ctx={work,runtime:await implementation()}
  await checkEvidence(ctx)
  ctx.runtime='0'.repeat(64)
  await assert.rejects(checkEvidence(ctx),/Automatic workflow changed/)
  const result={status:'unchanged',reason:'preview',missing:[],acceptance:{passed:true,blockers:[]}}
  const paths=await report(ctx,result)
  assert.equal(result.reason,'unverified')
  assert.deepEqual(result.acceptance,{passed:false,blockers:['stale-evidence']})
  for(const path of [paths.report,paths.anonymous]){
    const output=await readFile(path,'utf8')
    assert.match(output,/驗收資料不完整/)
    assert.doesNotMatch(output,/已製作隔離副本|通過本次檢查/)
  }
})

test('Optimization | suppress local path and quoted credential fragments in displayed diagnostic text',async t=>{
  const work=await mkdtemp(join(tmpdir(),'op-diagnostic-'))
  t.after(()=>rm(work,{recursive:true,force:true}))
  const ctx={work,scope:{routes:[]}}
  const missing=['/Users/private-fixture/desk.css',"open '/home/private-fixture/notes'","read /tmp/private-fixture/x",
    'C:\\Users\\private-fixture\\app\\hello.css','\\\\office\\private-fixture\\art','file:///Users/private-fixture/name',
    'token = "demo-with-spaces only"','{"password":"demo-with-spaces only"}','API_KEY=example-value',
    'Authorization: Bearer example-value','reader@example.invalid','retain-measurable-detail']
  const result=await report(ctx,{status:'unchanged',reason:'incomplete-scope',missing})
  const html=await readFile(result.report,'utf8'),anon=await readFile(result.anonymous,'utf8')
  for(const body of [html,anon])assert.doesNotMatch(body,/private-fixture|demo-with-spaces|example-value|reader@example/)
  assert.match(html,/retain-measurable-detail/)
  assert.match(html,/本機路徑/)
  assert.doesNotMatch(anon,/retain-measurable-detail/)
})
