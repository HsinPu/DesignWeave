import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {validateSpec,emptySpec,gaps} from '../skills/designweave/scripts/spec-model.mjs'
import {examples,renderSpec} from '../skills/designweave/scripts/spec-render.mjs'
import {openAPI} from '../skills/designweave/scripts/spec-contract.mjs'
import {gallery} from '../skills/designweave/scripts/spec-gallery.mjs'

const docs=await examples()
const sample=id=>structuredClone(docs.find(s=>s.layout===id))
const combine=fn=>docs.flatMap(fn)
const media='application/json'
const problem='application/problem+json'

test('sixteen specifications trace screen rules to acceptance scenarios, transitions and explicit operation contracts',()=>{
  assert.deepEqual([
    combine(s=>s.screens).length,combine(s=>s.requirements).length,combine(s=>s.acceptance).length,
    combine(s=>s.acceptance.filter(a=>a.quality)).length,combine(s=>s.acceptance.filter(a=>a.api)).length,
    combine(s=>s.flows[0].steps).length,combine(s=>s.flows[0].sequence.messages).length,
    combine(s=>s.api).length,combine(s=>s.api.flatMap(a=>a.contract.failures)).length
  ],[33,130,165,32,149,145,167,52,168])
  for(const s of docs){
    assert.equal(s.example,true)
    assert.deepEqual(gaps(s),[])
    assert.ok(s.requirements.length>=8&&s.screens.length>=2&&s.acceptance.length>=10&&s.api.length>=3)
    assert.equal(s.acceptance.filter(a=>a.quality).length,2)
    assert.ok(s.requirements.every(r=>r.basis&&r.screen&&r.region&&r.milestone))
    assert.ok(s.flows[0].steps.every(e=>e.actor&&e.guard&&e.effect&&e.requirements.length))
    assert.ok(s.flows[0].sequence.messages.some(m=>m.kind==='exception'))
    const files=renderSpec(s)
    assert.doesNotMatch(files['workflows.html'],/NaN|Infinity|undefined/)
    assert.ok(JSON.parse(files['data/acceptance.json']).every(a=>a.status==='pending'&&!a.result))
    for(const a of s.acceptance.filter(a=>a.error)){
      assert.ok(files['acceptance.html'].includes('api.html#'+a.api+'-'+a.error))
      assert.ok(files['api.html'].includes('id="'+a.api+'-'+a.error+'"'))
    }
    for(const a of s.acceptance.filter(a=>a.quality)){
      assert.ok(files['architecture.html'].includes(a.quality.metric))
      assert.ok(files['acceptance.html'].includes(a.quality.metric))
    }
  }
})

test('OpenAPI export keeps request bodies, arrays, nullability, same-path methods and multiple errors per status',()=>{
  for(const s of docs){
    const spec=openAPI(s)
    assert.equal(spec.openapi,'3.1.1')
    assert.equal(Object.values(spec.paths).reduce((n,route)=>n+Object.keys(route).length,0),s.api.length)
    for(const a of s.api){
      const c=a.contract,op=spec.paths[a.path][a.method.toLowerCase()]
      assert.equal(op.operationId,a.id)
      assert.deepEqual(op['x-requirements'],c.requirements)
      assert.deepEqual(op.security,c.auth==='none'?[]:[{bearerAuth:[]}])
      assert.equal(op.parameters.length,c.parameters.filter(f=>f.in!=='body').length)
      for(const p of op.parameters){
        const src=c.parameters.find(f=>f.name===p.name&&f.in===p.in)
        assert.equal(src.type,p.schema.type)
        assert.equal(p.example,src.example)
      }
      const response=op.responses[c.status].content[media]
      assert.deepEqual(Object.keys(response.example),c.returns.map(f=>f.name))
      for(const f of c.failures){
        const failure=op.responses[f.status].content[problem]
        assert.ok(failure.schema.properties.code.enum.includes(f.code))
        const example=failure.examples[f.code].value
        assert.equal(example.status,f.status)
        assert.equal(example.code,f.code)
        assert.equal(example.detail,f.recover)
      }
    }
  }
  const read=openAPI(sample('SP-06')).paths['/v1/assets'].get
  assert.equal(read.requestBody,undefined)
  const ok=read.responses[200].content[media]
  assert.deepEqual(ok.schema.properties.items.items.properties.durationMs.type,['integer','null'])
  assert.equal(ok.example.items[0].durationMs,12000)
  assert.equal(read.responses[429].headers['Retry-After'].schema.type,'integer')
  const create=openAPI(sample('SP-01')).paths['/returns'].post
  assert.equal(create.requestBody.content[media].schema.properties.lines.type,'array')
  assert.equal(create.requestBody.content[media].example.lines.length,1)
  const delivery=openAPI(sample('SP-08')).paths['/delivery/address']
  assert.deepEqual(Object.keys(delivery).sort(),['get','put'])
  assert.deepEqual(Object.keys(delivery.put.responses[422].content[problem].examples),['POSTAL_FORMAT','ADDRESS_LENGTH'])
})

test('reject invalid graphs, operation links, example values, duplicate errors and incompatible request data',()=>{
  for(const change of [
    s=>s.flows[0].diagram[0].pop(),
    s=>s.flows[0].diagram[1][1]=s.flows[0].diagram[0][1],
    s=>s.flows[0].steps[0].api='API-77',
    s=>s.flows[0].steps[0].requirements=['FR-99'],
    s=>s.flows[0].steps[0].to=s.flows[0].steps[0].from,
    s=>s.flows[0].steps.push({...s.flows[0].steps[0],to:s.flows[0].diagram[0][3]}),
    s=>s.flows[0].steps.push(s.flows[0].steps[0],s.flows[0].steps[0]),
    s=>s.flows[0].sequence.messages[0].from='absent',
    s=>s.flows[0].sequence.messages[0].kind='unknown',
    s=>s.flows[0].sequence.messages[0].error='NO_CODE',
    s=>s.acceptance[1].error='WRONG_ENDPOINT',
    s=>s.acceptance[5].quality.target='',
    s=>s.api[0].request='mixed legacy shape',
    s=>s.api[0].contract.auth='manual',
    s=>s.api[0].contract.status=204,
    s=>s.api[0].contract.requirements=['FR-00'],
    s=>s.api[0].contract.parameters[1].example='unknown',
    s=>s.api[0].contract.parameters[2].example=99999,
    s=>s.api[0].contract.parameters[2].example=0.5,
    s=>s.api[0].contract.parameters[0].in='body',
    s=>s.api[1].contract.parameters[0].required=false,
    s=>s.api[1].contract.parameters[0].name='differentName',
    s=>s.api[1].contract.parameters[0].example='..',
    s=>s.api[1].path='/v1/../secret',
    s=>s.api.push({id:'API-01-BAD_FILTER',title:'anchor',method:'GET',path:'/check',request:'one',response:'two',errors:'none'}),
    s=>s.flows.push({id:'FL-01-step-01',title:'collision',steps:[{from:'a',event:'b',to:'c'}]}),
    s=>s.api[1].path='https://invalid.example/v1',
    s=>s.api[0].contract.returns[0].fields[0].example=null,
    s=>s.api[0].contract.returns[0].fields[0].name='__proto__',
    s=>s.api[0].contract.failures[1].code=s.api[0].contract.failures[0].code,
    s=>s.api.push({...s.api[0],id:'API-99'}),
    s=>s.api[2].contract.parameters.find(p=>p.in==='header').example='two\r\nlines'
  ]){
    const s=sample('SP-06')
    change(s)
    assert.throws(()=>validateSpec(s),change.toString())
  }
})

test('old free-text interfaces and plain transitions remain usable, exports omit free text, HTML is inert',()=>{
  const s=emptySpec()
  const legacy={id:'DOC-01',title:'舊格式',method:'GET',path:'/lookup',request:'<search>',response:'ok',errors:'none'}
  s.api.push(legacy)
  s.flows.push({id:'FL-01',title:'簡易轉移',steps:[{from:'ready',event:'start',to:'done'}]})
  const files=renderSpec(s)
  assert.match(files['api.html'],/&lt;search&gt;/)
  assert.doesNotMatch(files['api.html'],/data-oas/)
  assert.match(files['workflows.html'],/data-edge/)
  const mixed=sample('SP-06')
  mixed.api.push(legacy)
  mixed.api[0].contract.parameters[0].example='</script><img src=x>'
  mixed.api[0].contract.failures[0].recover='<b>user text</b>'
  mixed.flows[0].steps[0].guard='<script>1</script>'
  const pages=renderSpec(mixed)
  assert.ok(!('/lookup' in openAPI(mixed).paths))
  assert.match(pages['api.html'],/僅含 3 個結構化端點/)
  assert.doesNotMatch(pages['api.html'],/<img src=x>|<b>user text/)
  assert.doesNotMatch(pages['workflows.html'],/<script>1/)
})

test('both diagram orientations, deep links, selection, print restoration and downloads work offline',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'dw-flow-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const root=join(dir,'gallery')
  await gallery(root)
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
  p.setDefaultTimeout(8500)
  const go=(id,key,hash='')=>p.goto(pathToFileURL(join(root,id,key+'.html')).href+hash)
  for(const s of docs){
    const f=s.flows[0]
    await go(s.layout,'workflows')
    await p.locator('[data-mode=map]').press('Enter')
    for(const width of [320,390,1440]){
      await p.setViewportSize({width,height:900})
      const graph=p.locator('.diagram:visible')
      const marks=await graph.evaluate(svg=>{
        const frame=svg.parentElement
        const badges=[...svg.querySelectorAll('circle')].map(c=>c.getBoundingClientRect())
        const separate=badges.every(a=>badges.every(b=>a===b||Math.hypot(a.x-b.x,a.y-b.y)>a.width))
        const paths=[...svg.querySelectorAll('path')]
        return {arrows:paths.length,visible:paths.every(path=>path.getTotalLength()>12),separate,
          clipped:frame.scrollWidth>frame.clientWidth+1,states:svg.querySelectorAll('[data-state]').length}
      })
      assert.deepEqual(marks,{arrows:f.steps.length,visible:true,separate:true,clipped:false,states:f.diagram.flat().filter(Boolean).length},
        s.layout+' @ '+width)
    }
    await p.locator('.diagram:visible [data-route="0"]').press('Enter')
    assert.ok(p.url().endsWith('#FL-01-step-01'))
    await p.locator('[data-actions] button').first().press('Enter')
    assert.equal(await p.locator('.diagram:visible [data-state][data-active=true]').getAttribute('data-state'),f.steps[0].to)
    assert.equal(await p.locator('[data-edge][data-active=true]').count(),f.steps.filter(e=>e.from===f.steps[0].to).length)
    await p.locator('[data-mode="sequence"]').press('Enter')
    assert.equal(await p.locator('.msg:visible').count(),f.sequence.messages.length)
    assert.ok(await p.locator('.diagram-scroll').isHidden())
    await p.evaluate(()=>dispatchEvent(new Event('beforeprint')))
    assert.ok(await p.locator('.diagram-scroll').isVisible())
    await p.evaluate(()=>dispatchEvent(new Event('afterprint')))
    assert.ok(await p.locator('.diagram-scroll').isHidden())
    await go(s.layout,'api')
    const [download]=await Promise.all([p.waitForEvent('download'),p.click('[data-oas]')])
    assert.equal(download.suggestedFilename(),s.id+'-openapi.json')
    assert.deepEqual(JSON.parse(await readFile(await download.path(),'utf8')),openAPI(s))
    for(const a of s.api){
      const op=p.locator('#'+a.id)
      const samples=await op.locator('[data-variant] pre').allTextContents()
      const method=openAPI(s).paths[a.path][a.method.toLowerCase()]
      for(const [i,example] of samples.entries()){
        const f=a.contract.failures[i-1]
        const expected=i?method.responses[f.status].content[problem].examples[f.code].value:
          method.responses[a.contract.status].content[media].example
        assert.deepEqual(JSON.parse(example.split('\n\n').at(-1)),expected)
      }
    }
  }
  await go('SP-03','workflows')
  await p.click('[data-mode=sequence]')
  await p.locator('.timeline .problem-link').click()
  await p.waitForURL('**/api.html#API-02-SLOT_FULL')
  assert.ok(await p.locator('#API-02-SLOT_FULL').isVisible())
  assert.match(await p.locator('#API-02 [data-variant]:visible pre').innerText(),/"code": "SLOT_FULL"/)
  await p.locator('#API-02 [data-error="2"]').click()
  assert.match(await p.locator('#API-02 [data-variant]:visible pre').innerText(),/"code": "MEAL_SHORT"/)
  await p.evaluate(()=>dispatchEvent(new Event('beforeprint')))
  assert.equal(await p.locator('[data-variant][hidden]').count(),0)
  await p.evaluate(()=>dispatchEvent(new Event('afterprint')))
  assert.equal(await p.locator('[data-variant]:visible').count(),4)
  assert.match(await p.locator('#API-02 [data-variant]:visible pre').innerText(),/MEAL_SHORT/)
  await go('SP-07','workflows')
  await p.click('[data-mode=sequence]')
  await p.emulateMedia({media:'print'})
  const printWarning=await p.locator('.exception .msg-caption').first().evaluate(el=>getComputedStyle(el).color)
  assert.equal(printWarning,'rgb(125, 34, 24)','keep exception text dark on a white printout')
  await p.emulateMedia({media:'screen'})
  await go('SP-07','acceptance','#AC-06')
  await p.locator('#AC-06 .problem-link').click()
  await p.waitForURL('**/api.html#API-03-OWNER_CHANGED')
  assert.ok(await p.locator('#API-03-OWNER_CHANGED').isVisible())
  await go('SP-07','requirements')
  await p.fill('.rule-book input','API-03')
  const wanted=sample('SP-07').api[2].contract.requirements.length
  assert.equal(await p.locator('.spec-rule:visible').count(),wanted)
  await p.fill('.rule-book input','does not match')
  await p.click('[data-reset-filter]')
  assert.equal(await p.locator('.spec-rule:visible').count(),10)
  await go('SP-07','index')
  assert.ok(await p.locator('.stats').evaluate(e=>e.getBoundingClientRect().top<180))
  assert.ok(await p.locator('[data-result]').evaluateAll(items=>items.filter(e=>e.getBoundingClientRect().bottom<=900).length>=9))
  await p.setViewportSize({width:390,height:844})
  await go('SP-05','workflows')
  await p.click('[data-mode=map]')
  await p.click('[data-zoom]')
  assert.ok(await p.locator('.diagram-scroll').evaluate(e=>e.scrollWidth>e.clientWidth))
  await p.click('[data-zoom]')
  assert.ok(await p.locator('.diagram-scroll').evaluate(e=>e.scrollWidth===e.clientWidth))
  assert.deepEqual(errors,[])
})
