import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replay} from '../benchmarks/flagships/replay.mjs'

test('Flagship ai | ten direct views, five operations and five independent negative controls',async()=>{
  const r=await replay(['ai'],{sizes:[[390,844]],themes:['light']})
  assert.deepEqual([r.views,r.flows,r.faults],[10,5,5])
})

import {chromium} from 'playwright'
import {original,testPage} from '../benchmarks/flagships/replay.mjs'
test('Modelbay | a new generation completes locally on another device without replacing the busy card',async()=>{
  const browser=await chromium.launch()
  try{
    const {p,$,hit,route,done,role}=await testPage(browser,original,'ai')
    await p.selectOption('#device','G1')
    await hit('load','M-B')
    await p.waitForFunction(()=>document.querySelector('.destination').innerText.includes('服務中 M-B'))
    assert.match(await $('[data-device=G0]').innerText(),/18\s*\/ 24 GiB/)
    assert.match(await $('[data-device=G1]').innerText(),/20\s*\/ 24 GiB/)
    await p.fill('#draft','測試 <A>')
    await p.click('#send-now')
    await p.waitForFunction(()=>document.querySelector('[data-message=R-7]')?.innerText.includes('已完成'),null,{timeout:10000})
    assert.match(await $('[data-message=R-7]').innerText(),/5 段/)
    await role('user')
    await route('catalog')
    assert.equal(await $('[data-do=download]').count(),0)
    await route('chat')
    assert.deepEqual(await $('#choice option').evaluateAll(a=>a.map(el=>el.value)),['M-A','M-D','M-B'])
    await done()
  }finally{await browser.close()}
})
test('AI and operations | partial coverage must not substitute a fleet total',async()=>{
  const q={mode:'create',enabled:true,devices:['mobile'],needs:[
    {id:'N1',text:'切換模型載入失敗'},{id:'N2',text:'顯示顯存和取樣時間'},
    {id:'N3',text:'保留草稿',kind:'keep'},{id:'N4',text:'禁止自動送出',kind:'forbid'}],
    slots:['activeModel','requestedModel','loadError','sendTarget','sample','device','time']}
  const r=await recommend(q)
  assert.deepEqual(r.use.map(x=>x.flow),['ai-02','ops-02'])
  assert.deepEqual(r.needs.map(x=>x.status),['planned','planned','preserve','forbidden'])
  const missing=await recommend({...q,slots:q.slots.slice(0,-2)})
  assert.ok(missing.blocked)
  assert.equal(missing.needs[1].status,'uncovered')
  assert.equal(missing.rejected[0].reason,'missing-capability')
})

import {measureGroups} from '../skills/designweave/scripts/flagship-adopt.mjs'
import {recommend} from '../skills/designweave/scripts/flagships.mjs'
test('Flagship ai | active model and failure association requires the original values in one group',async()=>{
  const browser=await chromium.launch()
  try{
    const p=await browser.newPage({offline:true})
    const cells=["服務中 M-A","送出","候選 M-B","載入失敗"]
    const markup=items=>'<article>'+items.map(x=>x==='送出'?'<button>送出</button>':'<span>'+x+'</span>').join('')+'</article>'
    await p.setContent('<main>'+markup(cells)+'</main>')
    const {groups}=await p.evaluate(measureGroups,[])
    assert.equal(groups.length,1)
    const slots=Object.keys(groups[0].items)
    const needs=[{id:'N1',text:"active model and failure",flow:groups[0].flow}]
    const out=await recommend({mode:'create',enabled:true,needs,slots})
    assert.equal(out.use[0].site,'ai')
    assert.equal((await recommend({mode:'create',enabled:true,needs,slots:slots.slice(1)})).blocked,true)
    await p.setContent('<main>'+markup(cells.slice(1))+markup(cells.slice(0,1))+'</main>')
    assert.equal((await p.evaluate(measureGroups,[])).groups.length,0)
  }finally{await browser.close()}
})
