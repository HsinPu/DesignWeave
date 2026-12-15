// Cross-check the full release. Shard contents, approved inputs and public
// evidence are verified by tools/color-evidence.mjs before this command.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {devices,json,openPage} from '../benchmarks/colors/replay.mjs'
import {artifactDir,sources} from '../benchmarks/colors/site-sources.mjs'
import {verifyObservations} from './site-observations.mjs'

const {baseline,catalog,build,ids}=await sources('dist/colors')
const report=await json('benchmarks/results/site-colors.json')
const proof=await json('skills/designweave/assets/color-evidence.json')
const scope=new Map(baseline.inventory.map(row=>[row.id,row]))
assert.equal(scope.size,81)
assert.equal(ids.length,120)
assert.deepEqual(proof.paletteSet,ids)
assert.deepEqual(report.coverage,{full:81,partial:0,routes:382,states:391})
assert.equal(report.route.total,183360)
assert.equal(report.state.total,187680)
assert.equal(report.stats.passed,370800)
assert.equal(report.stats.blocked,240)
for(const n of [report.stats.manual,report.stats.failed,report.untested])assert.equal(n,0)
assert.equal(proof.digest,report.digest)
assert.equal(proof.eligible.length,scope.size)
assert.equal(report.runtime,build.runtime)
assert.equal(report.runner,build.runner)
assert.equal(proof.runtime,build.runtime)
for(const item of scope.values()){
  const binding=catalog.cases[item.id]
  assert.equal(binding.tier,'full')
  const site=proof.eligible.find(e=>e.id===item.id)
  assert.equal(site.bindingHash,binding.bindingHash)
  assert.equal(site.coverageHash,binding.coverageHash)
  assert.deepEqual(site.states,Object.keys(item.states))
  assert.deepEqual(site.excludedModes,item.id==='filters'?
    devices.map(([width])=>['dark',width,'light','dark']):[])
}
// Exercise the offline directory with its real screenshots and keyboard focus.
async function verifyGuide(path,rows){
  const browser=await chromium.launch()
  const target=rows.find(r=>r.width===390)
  try{
    for(const [w,h] of devices)await openPage(browser,w,h,async page=>{
      await page.goto(pathToFileURL(resolve(path,'index.html')).href)
      await page.evaluate(()=>document.fonts.ready)
      const count=selector=>page.locator(selector+':visible').count()
      const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
      const find=page.locator('#find')
      assert.ok(await page.locator('#size').evaluate(el=>{
        const style=getComputedStyle(el),ctx=document.createElement('canvas').getContext('2d')
        ctx.font=style.font
        const width=el.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-18
        return [...el.options].every(o=>ctx.measureText(o.text).width<=width)
      }),'Device select is clipped')
      const first=page.locator('section').first()
      await first.locator('img').evaluateAll(items=>Promise.all(items.map(img=>img.decode())))
      assert.ok(await fits())
      assert.equal(await count('section'),rows.length)
      assert.equal(await count('nav a'),rows.length/2)
      await find.fill('no+such+site')
      assert.equal(await count('section'),0)
      assert.equal(await count('nav a'),0)
      await find.fill(target.id.toUpperCase())
      await page.selectOption('#size','390')
      const link=page.locator('nav a[data-key="'+target.id+'"]')
      assert.equal(await link.getAttribute('href'),'#'+target.id+'-390')
      assert.equal(await count('section[data-width="1440"]'),0)
      await link.focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(id=>document.activeElement?.id===id,target.id+'-390')
      const active=page.locator('section:target')
      const img=active.locator('img').first()
      await img.scrollIntoViewIfNeeded()
      assert.equal(await img.evaluate(async el=>{await el.decode();return el.naturalWidth}),390)
      assert.equal(await active.locator('figure a').first().getAttribute('href'),target.shots.original.file)
      assert.ok(await fits())
      await active.locator('p a').click()
      await page.click('#reset')
      assert.ok(await find.evaluate(e=>document.activeElement===e))
      assert.equal(await count('section'),rows.length)
      assert.equal(await page.inputValue('#size'),'')
    })
  }finally{await browser.close()}
}

const {rows,stats}=await verifyObservations({build,sites:baseline.inventory,environment:report.environment})
assert.equal(stats.captures,648)
assert.equal(stats.flows,25)
assert.equal(stats.files,6)
assert.equal(stats.scenarios,104)
assert.equal(stats.crops,110)
await verifyGuide(artifactDir(build.runtime,'screens'),rows)
console.log(JSON.stringify({runtime:build.runtime,coverage:report.coverage,stats:report.stats,...stats}))
