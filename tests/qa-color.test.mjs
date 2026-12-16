import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {colorFacts,colorResults,compareComponents,composite,minimum,sufficient} from '../skills/designweave/scripts/qa-color.mjs'
import {alertPage} from '../benchmarks/qa/alerts.mjs'
let browser,page
before(async()=>{browser=await chromium.launch();page=await browser.newPage()})
after(async()=>browser.close())
async function read(html,design={}){
  await page.setContent('<!DOCTYPE html>'+html)
  const facts=await page.evaluate(colorFacts,{design})
  return {...colorResults(facts,design),facts}
}
test('Q3 | unrounded thresholds, large type and parent group opacity',()=>{
  assert.equal(sufficient(4.499,4.5),false)
  assert.equal(sufficient(4.5,4.5),true)
  assert.equal(minimum(18,700),4.5)
  assert.equal(minimum(19,700),3)
  assert.equal(minimum(24,400),3)
  const result=composite('rgba(0, 0, 0, 0.5)',[{background:'rgb(255, 255, 255)',opacity:.5},
    {background:'rgb(0, 0, 0)',opacity:1}])
  assert.deepEqual(result.fg,[63.75,63.75,63.75])
  assert.deepEqual(result.bg,[127.5,127.5,127.5])
  assert.equal(composite('color(display-p3 1 0 0)',[]),null)
})
test('Q3 | alert text A and B use different effective contrast',async()=>{
  const a=await read(alertPage('A')),b=await read(alertPage('B'))
  assert.equal(a.rows.filter(r=>r.status==='failed').length,2)
  assert.equal(a.rows[0].actual.ratio.toFixed(2),'2.85')
  assert.equal(b.rows[0].actual.toFixed(2),'10.05')
  assert.ok(b.rows.every(r=>r.status==='passed'))
})
test('Q3 | explicit graphics, inactive text, brand lock, dark mode, missing font and gradient',async()=>{
  const design={locked:['#brand'],fonts:['DoesNotExist'],lineHeight:1.4,graphics:[{id:'edge',selector:'i',property:'borderTopColor'}]}
  const html='<style>body{background:white;color:#000;line-height:1.2} #brand{color:#aaa}i{display:block;border:1px solid #aaa}aside{background:linear-gradient(red,blue)}@media(prefers-color-scheme:dark){body{background:#000;color:white}}</style><p id=brand>Logo caption</p><i></i><aside>Unknown</aside><main>Test</main><button disabled>Later</button>'
  const a=await read(html,design)
  assert.ok(a.advice.some(r=>r.why==='inactive-text'))
  for(const why of ['locked-contrast','font-unavailable','unknown-backdrop','line-height'])
    assert.ok(a.rows.some(r=>r.why===why),why)
  assert.ok(a.rows.some(r=>r.rule==='COL-02'&&r.status==='failed'))
  await page.emulateMedia({colorScheme:'dark'})
  const b=await read(html,design)
  assert.ok(b.rows.some(r=>r.target==='#brand'&&r.status==='passed'))
  assert.equal(b.rows.find(r=>r.target.includes('main')&&r.rule==='COL-01').actual,21)
})
test('Q3 | compare only like components across pages, with explicit evidence for exceptions',async()=>{
  const design={components:[{id:'primary',selector:'button',properties:['borderRadius']}]}
  const records=[]
  for(const [id,radius] of [['page-a',5],['page-b',12]]){
    const {facts}=await read('<button style="border-radius:'+radius+'px">OK</button>',design)
    records.push({point:{case:id,theme:'dark',size:[390,844]},rows:[],except:[],components:facts.components})
  }
  const clean=structuredClone(records)
  compareComponents(records,{design})
  assert.ok(records.every(r=>r.rows[0].why==='component-drift'))
  clean[1].components[0].styles.borderRadius='5px'
  compareComponents(clean,{design})
  assert.ok(clean.every(r=>r.rows[0].status==='passed'))
})
