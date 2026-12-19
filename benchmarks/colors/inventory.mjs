import {layouts} from '../flagships/layouts.mjs'
import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {walk,pool,devices,json,sha,environment} from './replay.mjs'

const file='benchmarks/fixtures/site-colors.json'
const index=await json('skills/designweave/assets/cases.json')
const paletteHash=sha(await readFile('skills/designweave/assets/palettes.json'))
const legacy=await json('benchmarks/results/colors-c6.json')
const released=await layouts()
const sourceHash=sha(released.historical)
assert.equal(legacy.siteHash,sourceHash)
assert.equal(legacy.paletteHash,paletteHash)
const schedule=await json('benchmarks/colors/schedule.json')
const reviewed=new Map(legacy.detail.map(r=>[r.id,r]))
const browser=await chromium.launch()
const review=process.argv.includes('--initial')
try{
  const inventory=await pool(index.entries,3,async ({id,version,source})=>{
    const record=reviewed.get(id)
    const original=released.before.entries.find(e=>e.id===id)
    assert.ok(record&&record.version===original.version&&record.source===original.source&&!index.revoked.includes(id))
    const approval=await readFile('library/cases/'+id+'/approval.json')
    const {evidence}=JSON.parse(approval)
    assert.equal(evidence.source,source)
    assert.equal(evidence.version,version)
    assert.equal(evidence.id,id)
    const assignment=schedule[id]
    assert.equal(!!assignment,record.tier==='partial')
    if(assignment)assert.ok(record.states.includes(assignment.priority))
    if(review){
      const binding=await json('library/bindings/'+id+'.json')
      assert.equal(record.bindingHash,sha(JSON.stringify(binding)))
      assert.equal(record.tier,binding.tier)
    }
    const layouts=[]
    for(const [width,height] of devices){
      const layout=await walk({browser,id,width,height,inspect:async (page,{kind,key})=>{
        if(kind==='state')assert.match(evidence.images[key+'/'+width+'x'+height+'.png'],/^[a-f0-9]{64}$/)
        if(kind==='route'&&key==='home'&&width===390&&await page.locator('[data-menu]').count()){
          await page.focus('[data-menu]')
          await page.keyboard.press('Enter')
          assert.ok(await page.locator('[data-nav] a:focus').isVisible(),id+' open menu')
          await page.keyboard.press('Escape')
          assert.ok(await page.locator('[data-menu]:focus').isVisible(),id+' close menu')
        }
      }})
      layouts.push(layout)
    }
    assert.deepEqual(layouts[0],layouts[1],id+' responsive routing')
    const {routes,states}=layouts[0]
    assert.deepEqual(Object.keys(states).sort(),[...record.states].sort())
    const gaps=routes.filter(k=>!Object.values(states).includes(k))
    return {id,version,source,approval:sha(approval),originalBinding:record.bindingHash,
      phase:assignment?.phase??'regression',priority:assignment?.priority??'start',routes,states,gaps}
  })
  const baseline={schemaVersion:1,release:'1.18.0',sourceHash,paletteHash,environment:environment(browser),inventory}
  const measure=rows=>[rows.length,rows.flatMap(r=>r.routes).length,rows.flatMap(r=>Object.keys(r.states)).length,
    rows.flatMap(r=>r.gaps).length,rows.filter(r=>r.gaps.length).length]
  assert.equal(Object.keys(schedule).length,65)
  assert.deepEqual(measure(inventory).slice(0,3),[81,382,391])
  assert.deepEqual(measure(inventory.filter(r=>schedule[r.id])),[65,313,312,83,41])
  for(const [phase,n] of Object.entries({F2:6,F3:14,F4:16,F5:17,F6:12,regression:16})){
    const stats=measure(inventory.filter(r=>r.phase===phase))
    assert.equal(stats[0],n)
    console.log(phase,'sites / routes / states / gaps / affected',stats.join(' / '))
  }
  if(review)await writeFile(file,JSON.stringify(baseline,null,2)+'\n',{flag:'wx'})
  else {
    const expected=await json(file)
    expected.inventory=released.inventory(expected.inventory)
    if(JSON.stringify(expected.environment)!==JSON.stringify(baseline.environment))console.warn('Different browser environment',baseline.environment)
    assert.deepEqual({...baseline,environment:expected.environment},expected)
  }
  console.log('Checked both viewports and all original routes, checkpoints and approval records.')
}finally{await browser.close()}
