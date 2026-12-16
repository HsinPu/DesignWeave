import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,readdir,writeFile,unlink} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {report} from '../skills/designweave/scripts/qa-report.mjs'
import {measure} from '../skills/designweave/scripts/qa-run.mjs'
import {startSession} from '../skills/designweave/scripts/qa-session.mjs'
import {repair} from '../skills/designweave/scripts/qa-repair.mjs'
import {example,good} from '../benchmarks/qa/repair.mjs'

test('Q8 | local evidence report, keyboard filters, annotated screenshots, mobile, print, anonymous allowlist',async()=>{
  const c=await example({plan:{design:{gap:12}}})
  c.plan.tasks[0].goal='Check fleet-X39 </p><script>window.injected=1</script>'
  await measure(c.plan,c)
  const pageResult=await report(c.out,join(c.dir,'private'),{root:c.root})
  assert.equal(pageResult.exit,1)
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({offline:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(pathToFileURL(pageResult.path).href)
    assert.equal(await page.evaluate(()=>window.injected),undefined)
    assert.equal(await page.locator('#level').count(),1)
    assert.match(await page.locator('article').first().innerText(),/2\.85/)
    assert.ok(await page.locator('.markers rect').count()>=2)
    for(const width of [320,390,768,1440]){
      await page.setViewportSize({width,height:844})
      assert.equal(await page.evaluate(()=>document.body.scrollWidth),width)
      assert.ok(await page.evaluate(()=>[...document.images].every(i=>i.naturalHeight===844)))
      assert.equal(await page.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).length),0)
    }
    await page.locator('#level').focus()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    assert.ok(await page.locator('article[hidden]').count()>0)
    assert.equal(await page.locator('article:visible[data-level="P1"]').count(),0)
    await page.locator('#reset').press('Enter')
    assert.equal(await page.locator('article[hidden]').count(),0)
    assert.equal(await page.evaluate(()=>document.activeElement.id),'level')
    await page.locator('article .actions a').first().press('Enter')
    assert.ok(new URL(page.url()).hash.startsWith('#proof-'))
    await page.emulateMedia({media:'print'})
    assert.ok(!await page.locator('.filters').isVisible())
    assert.ok((await page.pdf()).length>10000)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
  const out=join(c.dir,'aggregate')
  const anonymous=await report(c.out,out,{root:c.root,share:true})
  assert.deepEqual((await readdir(out)).sort(),['report.html','summary.json'])
  const publicText=await readFile(anonymous.path,'utf8')+await readFile(join(out,'summary.json'),'utf8')
  assert.doesNotMatch(publicText,/fleet-X39|window.injected|hint|index\.html|visitor|ui\.css|<img|AC-save|[a-f0-9]{64}/)
})
test('Q8 | tampered images, missing records and changes to the actual source fail closed',async()=>{
  const c=await example({styles:good})
  const r=await measure(c.plan,c)
  const path=join(c.out,r.records[0].images[0].file)
  const run=async name=>report(c.out,join(c.dir,name),{root:c.root})
  assert.equal((await run('clean')).exit,0)
  await writeFile(c.stylePath,good+'\n')
  assert.equal((await run('stale')).exit,2)
  await writeFile(c.stylePath,good)
  await writeFile(path,await readFile(join(c.out,r.records[1].images[0].file)))
  const changed=await run('tampered')
  assert.equal(changed.exit,2)
  assert.equal(changed.score,null)
  assert.match(await readFile(changed.path,'utf8'),/影像缺少/)
  await unlink(path)
  assert.equal((await run('missing')).exit,2)
  await unlink(join(c.out,'observations.json'))
  const damaged=await run('incomplete')
  assert.equal(damaged.exit,2)
  assert.match(await readFile(damaged.path,'utf8'),/證據不完整/)
})
test('Q8 | session report includes both builds, trace, fixes and private history',async()=>{
  const c=await example()
  await startSession(c.plan,c.work,c)
  await repair(c.work,{...c,candidate:await c.copy(good),reason:'Increase target size and contrast'})
  const r=await report(join(c.work,'round-1/qa'),join(c.dir,'compare'),{root:c.root,work:c.work})
  assert.equal(r.exit,0)
  const html=await readFile(r.path,'utf8')
  for(const part of ['基準 · 操作前','本次 · 操作後','AC-save','Increase target size','已修好 4'])assert.ok(html.includes(part),part)
})
