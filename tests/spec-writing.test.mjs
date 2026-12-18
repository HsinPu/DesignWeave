import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {main} from '../skills/designweave/scripts/spec.mjs'
import {validateSpec,emptySpec} from '../skills/designweave/scripts/spec-model.mjs'
import {examples,renderSpec} from '../skills/designweave/scripts/spec-render.mjs'
import {formats,primary,combinations} from '../skills/designweave/scripts/spec-writing-model.mjs'
import {feature,decision,messageSpec,recordSchema} from '../skills/designweave/scripts/spec-writing.mjs'
import {compare} from '../skills/designweave/scripts/spec-history.mjs'
import {gallery} from '../skills/designweave/scripts/spec-gallery.mjs'

const all=await examples()
const sample=n=>structuredClone(all.find(d=>d.layout==='SP-'+String(n).padStart(2,'0')))
const points=f=>f.process.flatMap(v=>v.branch?[v,v.branch]:[v])
test('the installed CLI exposes every format in an original and a specialized spec',async()=>{
  const items=await main(['list'])
  assert.equal(items.length,16)
  assert.equal(items[0].id,'SP-07')
  for(const [type,[layout]] of Object.entries(formats)){
    const docs=all.filter(d=>d.writing.some(w=>w.type===type))
    assert.equal(docs.length,2)
    assert.equal(docs.filter(d=>!primary(d.layout)).length,1)
    const source=docs.find(d=>d.layout===layout)
    const pattern=await main(['pattern',layout])
    assert.equal(pattern.example,true)
    assert.deepEqual(pattern.writing,source.writing)
    assert.deepEqual(pattern.flows[0].process,source.flows[0].process)
    assert.ok(pattern.acceptance.every(a=>!('result' in a)&&!('status' in a)))
    assert.ok(renderSpec(emptySpec({layout}))['index.html'].includes('pattern '+layout))
  }
  for(const [query,layout] of [['DMN','09'],['Gherkin','10'],['ADR','11'],['asyncapi','12'],['字典','13'],['runbook','14'],['rollback','15'],['漏斗','16']]){
    assert.equal((await main(['list',query]))[0].id,'SP-'+layout)
  }
  await assert.rejects(main(['pattern','SP-00']),/Unknown layout/)
})

test('all sample conditions and API operations can be reached from the flowcharts',()=>{
  for(const s of all){
    const branches=s.flows.flatMap(f=>points(f))
    const refs=new Set(branches.flatMap(v=>v.refs))
    assert.deepEqual(refs,new Set(s.acceptance.map(a=>a.id)),s.layout+' condition has no process step')
    const api=renderSpec(s)['api.html']
    for(const op of s.api){
      const linked=s.acceptance.filter(a=>a.api===op.id)
      const path=branches.find(v=>v.refs.some(id=>linked.some(a=>a.id===id)))
      assert.ok(path,s.layout+' '+op.id+' has no flowchart link')
      assert.ok(api.includes('workflows.html#'+s.flows[0].id+'-node-'+path.id))
    }
  }
})

test('process recovery, written references, incomplete tables and impossible samples fail before publication',()=>{
  assert.equal(all.flatMap(s=>points(s.flows[0])).length,172)
  assert.equal(all.flatMap(s=>s.flows[0].process.filter(x=>x.branch)).length,50)
  assert.equal(all.flatMap(s=>s.flows[0].process.filter(x=>x.branch?.returnTo)).length,33)
  for(const change of [
    p=>p[2].branch.returnTo='P04',p=>p[2].branch.returnTo='missing',p=>p[2].branch.fail=p[2].branch.pass,
    p=>p[2].branch.id=p[0].id,p=>p[2].refs=['AC-34'],p=>p[2].branch.refs=[],p=>p[0].branch=p[2].branch,
    p=>p.at(-1).branch={...p[2].branch,id:'b99'},p=>p[1].actor='',p=>p[0].status='passed'
  ]){
    const s=sample(9)
    change(s.flows[0].process)
    assert.throws(()=>validateSpec(s),change.toString())
  }
  for(const [n,change] of [
    [9,d=>d.refs=['AC-300']],[9,d=>d.id='AC-01'],[9,d=>d.rules.pop()],[9,d=>d.rules[1].pattern='****'],
    [9,d=>d.columns.push('會員')],[9,d=>d.rules[1].refs=['none']],[9,d=>d.type='toString'],
    [10,d=>d.given='<missing>'],[10,d=>d.examples[0].values.pop()],[10,d=>d.examples[0].values[0]='test\nScenario: injected'],
    [11,d=>d.options.splice(1,1)],[11,d=>d.options[0].id=d.choice],[11,d=>d.status='approved'],
    [12,d=>d.correlation='percent'],[12,d=>d.deliveries[1].revision++],[12,d=>d.fields[0].name='__proto__'],
    [13,d=>d.mappings.pop()],[13,d=>d.mappings[0].name='notDeclared'],[13,d=>d.fields[2].example=-1],
    [14,d=>d.bad=d.total+1],[14,d=>d.target=100.01],[14,d=>d.total=.5],[14,d=>d.steps[0].stop=''],
    [15,d=>d.stages.reverse()],[15,d=>d.stages[0].share=101],[15,d=>d.stages[1].gate=''],
    [16,d=>d.events[1].count=501],[16,d=>d.events[1].name=d.events[0].name],[16,d=>d.events[0].count=-1]
  ]){
    const s=sample(n)
    change(s.writing[0])
    assert.throws(()=>validateSpec(s),change.toString())
  }
})

test('writing can be combined, reordered, diffed, and omitted without generating facts',()=>{
  const original=sample(11),s=structuredClone(original)
  s.writing[0].options.reverse()
  const selection=decision(s.writing[0])
  assert.match(selection,/逐段樂觀版本控制（採用）/)
  s.writing.push(sample(9).writing[0])
  s.flows[0].process[1].detail='檢查保存結果'
  const diff=compare(original,validateSpec(s))
  assert.deepEqual(diff.groups.writing.added,['DT-01'])
  assert.deepEqual(diff.groups.writing.modified,[{id:'ADR-01',fields:['options']}])
  assert.ok(diff.groups.flows.modified[0].fields.includes('process'))
  const html=renderSpec(s)['index.html']
  assert.ok(html.includes('doc:ADR-01')&&html.includes('doc:DT-01'))
  delete s.writing
  delete s.flows[0].process
  s.layout='SP-05'
  const old=renderSpec(s)
  assert.doesNotMatch(old['index.html'],/data-writing|data-procedure/)
  assert.match(old['index.html'],/data-mode="map" aria-pressed="true"/)
  const dangerous=sample(10),d=dangerous.writing[0]
  d.examples[0].values[0]='a|b\\c'
  assert.ok(feature(d).includes('a\\|b\\\\c'))
  d.examples[0].values[0]='</script><img src=x>'
  dangerous.flows[0].process[0].actor='"><svg onload=alert(1)>'
  for(const k of ['index.html','workflows.html'])assert.doesNotMatch(renderSpec(dangerous)[k],/<img src=x>|<svg onload=/)
})

async function setup(t){
  const tmp=await mkdtemp(join(tmpdir(),'dw-process-'))
  t.after(()=>rm(tmp,{recursive:true,force:true}))
  const root=join(tmp,'gallery')
  await gallery(root)
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900},acceptDownloads:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(!/^(file|blob):/.test(r.url()))errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.setDefaultTimeout(7500)
  const go=(s,page='index',hash='')=>p.goto(pathToFileURL(join(root,s.layout,page+'.html')).href+hash)
  async function download(button){
    const [d]=await Promise.all([p.waitForEvent('download'),p.click(button)])
    return readFile(await d.path(),'utf8')
  }
  return {p,go,download,errors}
}

test('all 16 process charts are navigable at either size, export SVG and restore the selected view after print',async t=>{
  const {p,go,download,errors}=await setup(t)
  for(const s of all){
    const f=s.flows[0],count=points(f).length
    await go(s,'workflows')
    const chart=p.locator('.process-chart:visible')
    for(const width of [1440,390,320]){
      await p.setViewportSize({width,height:900})
      assert.equal(await chart.count(),1)
      assert.equal(await chart.locator('[data-pick-node]').count(),count)
      assert.ok(await chart.evaluate(el=>el.getBoundingClientRect().right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth))
      const paths=await chart.locator('.pc-edge path').evaluateAll(es=>es.map(e=>e.getTotalLength()))
      assert.equal(paths.length,count-1+f.process.filter(v=>v.branch?.returnTo).length)
      assert.ok(paths.every(n=>n>7),s.layout+' empty arrow')
      const collisions=await chart.locator('.across text').evaluateAll(labels=>labels.filter(text=>
        text.getComputedTextLength()>text.parentElement.querySelector('path').getTotalLength()
      ).map(text=>text.textContent))
      assert.deepEqual(collisions,[],s.layout+' branch labels at '+width)
    }
    const point=f.process.find(v=>v.branch?.returnTo)
    const branch=point.branch
    await chart.locator('[data-pick-node="'+point.id+'"]').press('Enter')
    const click=id=>p.locator('.pc-current [data-follow="'+id+'"]').press('Enter')
    await click(branch.id)
    assert.equal(await p.locator('.pc-current p').textContent(),branch.detail)
    await click(branch.returnTo)
    assert.equal(await p.locator('.pc-path output').textContent(),[point.id,branch.id,branch.returnTo].join(' → '))
    await p.click('[data-prev]')
    assert.equal(await p.locator('.pc-current p').textContent(),branch.detail)
    const svg=await download('[data-svg]')
    assert.match(svg,/^<svg/)
    assert.doesNotMatch(svg,/href=|<script|<foreignObject/)
    assert.ok(svg.includes(f.title))
    await p.click('[data-mode=sequence]')
    await p.evaluate(()=>dispatchEvent(new Event('beforeprint')))
    assert.equal(await p.locator('[data-mode-panel]:visible').count(),3)
    await p.evaluate(()=>dispatchEvent(new Event('afterprint')))
    assert.equal(await p.locator('[data-mode-panel]:visible').getAttribute('data-mode-panel'),'sequence')
    await p.click('[data-mode=process]')
    await p.click('[data-restart]')
    assert.equal(await p.locator('.pc-path output').textContent(),f.process[0].id)
    await go(s,'api')
    const links=p.locator('.process-links a')
    assert.ok(await links.count()>0)
    const dest=await links.first().getAttribute('href')
    await links.first().click()
    await p.waitForURL('**/'+dest)
    const id=dest.split('-node-').at(-1)
    assert.equal(await p.locator('.pc-current p').textContent(),points(f).find(n=>n.id===id).detail)
    await p.setViewportSize({width:1440,height:900})
  }
  assert.deepEqual(errors,[])
})

test('each specialty works offline and exports without altering the authored spec',async t=>{
  const {p,go,download,errors}=await setup(t)
  for(const s of all){
    const d=s.writing[0]
    await go(s,'index','#doc:'+d.id)
    const area=p.locator('[data-writing]')
    assert.equal(await area.getAttribute('data-writing'),d.type)
    assert.doesNotMatch(await area.innerText(),/\b(?:undefined|NaN|Infinity)\b/)
    const select=async i=>area.locator('[data-inspect]').nth(i).click()
    if(d.type==='rules'){
      const combos=combinations(d)
      for(const {bits,id} of combos){
        for(let i=0;i<bits.length;i++)await area.locator('[data-bit]').nth(i).setChecked(bits[i]==='1')
        assert.equal(await area.locator('[data-hit=true] th').textContent(),id)
        assert.ok((await area.locator('output').textContent()).startsWith(id+'　'))
      }
      assert.deepEqual(JSON.parse(await download('[data-file]')).combinations,combos)
    }else if(d.type==='examples'){
      for(const [i,r] of d.examples.entries()){
        await select(i)
        const expected=['given','when','then'].map(key=>d[key].replace(/<(\w+)>/g,(_,k)=>r.values[d.columns.indexOf(k)]))
        assert.deepEqual(await area.locator('.wr-example dd').allTextContents(),expected)
      }
      assert.equal(await download('[data-file]'),feature(d))
    }else if(d.type==='adr'){
      const chosen=d.options.find(o=>o.id===d.choice)
      assert.equal(await area.locator('[data-choice=true] h3').textContent(),chosen.name)
      assert.equal(await download('[data-file]'),decision(d))
    }else if(d.type==='event'){
      for(const row of d.deliveries){
        const output=await area.locator('output').textContent()
        assert.ok(output.includes(row.result)&&output.includes(row.eventId)&&output.includes(row.reason))
        await area.locator('[data-advance]').press('Enter')
      }
      assert.ok((await area.locator('output').textContent()).includes('第 1 次'))
      const spec=JSON.parse(await download('[data-file]'))
      assert.deepEqual(spec,messageSpec(s,d))
      assert.equal(spec.channels.stream.messages[d.name].correlationId.location,'$message.payload#/'+d.correlation)
    }else if(d.type==='record'){
      for(let mode=0;mode<2;mode++){
        const ratios=await area.locator('.wr-dark button').evaluateAll(buttons=>{
          const lum=color=>color.match(/[\d.]+/g).slice(0,3).reduce((sum,c,i)=>{
            const v=Number(c)/255
            return sum+[.2126,.7152,.0722][i]*(v<.04045?v/12.92:((v+.055)/1.055)**2.4)
          },.05)
          return buttons.map(button=>{
            const {color,backgroundColor}=getComputedStyle(button)
            const ratio=lum(color)/lum(backgroundColor)
            return Math.max(ratio,1/ratio)
          })
        })
        assert.ok(ratios.length===2&&ratios.every(r=>r>=4.5),'record controls need legible labels')
        await p.locator('[data-theme-switch]').click()
      }
      const fields=await area.locator('textarea').inputValue()
      const value=JSON.parse(fields)
      assert.deepEqual(JSON.parse(await download('[data-file]')),recordSchema(d))
      delete value[d.fields[0].name]
      await area.locator('textarea').fill(JSON.stringify(value))
      await area.locator('[data-check-record]').press('Enter')
      assert.match(await area.locator('output').textContent(),/缺少/)
      await area.locator('[data-restore-record]').click()
      assert.equal(await area.locator('textarea').inputValue(),fields)
      assert.match(await area.locator('output').textContent(),/結構相符/)
    }else if(d.type==='playbook'){
      const status=()=>area.locator('output').textContent()
      const baseline=await status()
      const input=area.locator('input')
      await input.first().fill('0')
      assert.match(await status(),/不可超過/)
      await input.last().fill('0')
      assert.match(await status(),/無樣本/)
      await input.first().fill('1000')
      assert.ok((await status()).includes(d.target===99.9?'容許 1 筆':'容許 5 筆'))
      await input.last().fill('6')
      assert.match(await status(),/超出/)
      await area.locator('[data-restore-budget]').click()
      assert.equal(await status(),baseline)
    }else if(d.type==='release'){
      for(const [i,r] of d.stages.entries()){
        await select(i)
        assert.equal(await area.locator('[data-gate]').textContent(),r.gate)
        assert.ok((await area.locator('[data-revert]').textContent()).endsWith(r.rollback))
      }
    }else{
      assert.equal(d.type,'funnel')
      const last=await area.locator('.wr-bars li:last-child').innerText()
      assert.ok(last.includes((100*d.events.at(-1).count/d.events[0].count).toFixed(2)+'%'))
      if(s.layout==='SP-16')assert.match(last,/83\.33%/)
    }
    await go(s,'acceptance')
    assert.equal(await p.locator('[data-result=pending]').count(),s.acceptance.length)
  }
  assert.deepEqual(errors,[])
})
