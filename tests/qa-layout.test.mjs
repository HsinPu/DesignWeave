import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {layoutFacts,layoutResults,overlap,focusResults} from '../skills/designweave/scripts/qa-layout.mjs'
import {inspectPoint} from '../skills/designweave/scripts/qa-browser.mjs'
import {matrix,snapshot} from '../skills/designweave/scripts/qa-plan.mjs'
import {alertPage} from '../benchmarks/qa/alerts.mjs'
import {site} from '../benchmarks/qa/site.mjs'

let browser
before(async()=>{browser=await chromium.launch()})
after(async()=>browser.close())
async function inspect(html,design={}){
  const page=await browser.newPage({viewport:{width:390,height:844}})
  try{
    await page.setContent('<!doctype html>'+html)
    const facts=await page.evaluate(layoutFacts,{exceptions:design.exceptions})
    const {rows,advice,except}=layoutResults(facts,design)
    rows.push(...await focusResults(page,facts.items,design))
    return {facts,rows,advice,except}
  }finally{await page.close()}
}
test('Q2 | A fails and D uses the spacing exception. A 16px icon in a 44px button is fine',async()=>{
  const a=await inspect(alertPage('A')),d=await inspect(alertPage('D'))
  assert.equal(a.rows.filter(i=>i.why==='target-spacing').length,4)
  assert.equal(a.advice.filter(i=>i.why==='horizontal-gap').length,2)
  assert.ok(!a.rows.some(i=>i.rule==='GAP-01'))
  assert.equal(d.advice.filter(i=>i.why==='spacing-exception').length,4)
  assert.ok(d.rows.every(i=>i.status==='passed'),JSON.stringify(d.rows))
  const icon=await inspect('<button aria-label="Open" style="width:44px;height:44px"><i style="display:block;width:16px;height:16px"></i></button>')
  assert.deepEqual(icon.facts.items[0].rect.slice(2),[44,44])
  assert.ok(!icon.advice.length)
  assert.equal((await inspect(alertPage('C'),{gap:12})).rows.filter(r=>r.rule==='GAP-01'&&r.status==='failed').length,2)
})
test('Q2 | diagonal small targets and a small target near a large edge',()=>{
  assert.equal(overlap([0,0,12,12],[15,15,12,12]),true)
  assert.equal(overlap([0,0,12,12],[17,17,12,12]),false)
  assert.equal(overlap([0,0,16,16],[24,0,16,16]),false)
  assert.equal(overlap([0,0,12,12],[17,0,40,40]),true)
  assert.equal(overlap([0,0,12,12],[18,0,40,40]),false)
})
test('Q2 | obstruction, name, clipping and page overflow vs a scrollable table',async()=>{
  const a=await inspect('<button style="position:fixed;bottom:0;height:40px;width:80px"></button><footer style="position:fixed;inset:auto 0 0;height:50px;background:white"></footer>')
  for(const problem of ['obstructed','focus-obscured','missing-name'])assert.ok(a.rows.some(i=>i.why===problem))
  const b=await inspect('<div style="width:100px;overflow:hidden"><button style="width:120px">Export</button></div>')
  assert.ok(b.rows.some(r=>r.why==='ancestor-clipping'))
  const table='<div style="width:900px"><button style="margin-left:800px">Details</button></div>'
  const inside=await inspect('<div style="width:300px;overflow:auto">'+table+'</div>')
  assert.ok(inside.facts.scrollers.length)
  assert.ok(inside.rows.every(r=>r.status==='passed'),JSON.stringify(inside.rows))
  assert.ok((await inspect(table)).rows.some(r=>r.why==='page-overflow'))
})
test('Q2 | signed exceptions, ambiguous shapes and limited coverage',async()=>{
  const html='<button id="circle" style="clip-path:circle(40%)">Action</button>'
  const a=await inspect(html)
  assert.ok(a.rows.some(r=>r.rule==='TAP-01'&&r.status==='unverified'))
  const b=await inspect(html,{exceptions:[{id:'round',rule:'TAP-01',selector:'#circle',reference:'D1',reason:'equivalent control'}]})
  assert.ok(b.except.some(e=>e.id==='round'))
})
test('Q2 | isolated local rendering, text zoom, spacing and blocked external resource',async()=>{
  const {root,plan}=await site('<style>p{width:max-content;font:16px monospace;overflow:hidden;white-space:nowrap}</style><p>server-04715238</p><script>const p=document.querySelector("p");p.style.width=(p.offsetWidth+5)+"px"</script><button>OK</button><img src="https://invalid.invalid/pixel">')
  plan.stress=['normal','zoom','spacing']
  const {assets}=await snapshot(plan,root)
  for(const point of matrix(plan).points.filter(p=>p.size[0]===390&&p.stage.id==='before')){
    const {result,gaps}=await inspectPoint({browser,plan,point,assets})
    assert.ok(gaps.includes('blocked-or-mismatched-image'))
    assert.equal(result.rows.some(r=>r.why==='text-clipped'),point.stress!=='normal',point.stress)
  }
})

test('Q9 | an associated label expands a checkbox only when the sampled label actually receives input',async()=>{
  const html='<label style="padding:16px;display:flex;align-items:center;gap:16px"><input type=checkbox>Reports</label>'
  const good=await inspect(html)
  assert.ok(good.facts.items[0].controlRect[2]<24)
  assert.ok(good.facts.items[0].rect[3]>=44)
  assert.ok(good.rows.some(i=>i.rule==='TAP-01'&&i.status==='passed'))
  const partial=await inspect(html+'<aside style="position:absolute;top:0;right:0;background:#fff;width:80px;height:80px"></aside>')
  assert.equal(partial.facts.items[0].controlRect,undefined)
  assert.ok(partial.rows.some(i=>i.rule==='TAP-01'&&i.status==='unverified'))
})
