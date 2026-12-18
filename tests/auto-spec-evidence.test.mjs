import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {inventory,sensitive} from '../skills/designweave/scripts/auto-spec-scope.mjs'
import {styleEvidence} from '../skills/designweave/scripts/auto-spec-styles.mjs'
import {prepare,preflight} from '../skills/designweave/scripts/auto-spec-work.mjs'
import {compose} from '../skills/designweave/scripts/auto-spec-author.mjs'
import {audit} from '../skills/designweave/scripts/auto-spec-audit.mjs'
import {probes,checkProbes} from '../skills/designweave/scripts/auto-spec-crosscheck.mjs'
import {renderSpec} from '../skills/designweave/scripts/spec-render.mjs'
import {openAPI} from '../skills/designweave/scripts/spec-contract.mjs'
import {validateSpec} from '../skills/designweave/scripts/spec-model.mjs'
import {fixture,localCase,httpCase} from './auto-spec-fixture.mjs'

const inspect=c=>{
  const item=compose(c.scope,c.brief)
  return {...item,scope:c.scope}
}
const rescan=async c=>{
  c.scope=await inventory(c.root,c.request)
  c.brief.input=c.scope.input
  await c.save(c.brief)
}
test('AS9 | bind literal CSS, linked sheet and inline layout to the referenced screen as text',async t=>{
  const c=await localCase(t)
  const path=join(c.root,'index.html')
  const html=await readFile(path,'utf8')
  await writeFile(path,html+'\n<style>body{background:#e8eff8;color:#242622;font:17px/1.6 system-ui;margin:18px}'+
    '.chip:focus{outline:2px solid #105aa0}</style>\n<link rel="stylesheet" href="panel.css"><div style="width:35%"></div>')
  await writeFile(join(c.root,'panel.css'),'/* .fake{margin:666px} */\n.chip{min-height:48px;padding:4px 1rem}')
  await writeFile(join(c.root,'unused.css'),'.ghost{width:485px}')
  await rescan(c)
  const copy=structuredClone(c.brief)
  const before=await preflight(c.root,c.request,c.file)
  assert.equal(before.styles.length,2)
  assert.deepEqual(before.counts.styles,{applicable:2,covered:2})
  assert.deepEqual(before.issues,[])
  const job=await prepare(...c.args)
  const value=job.doc.screens[0].detail
  for(const s of ['#e8eff8','#242622','17px/1.6 system-ui','18px','2px solid #105aa0','35%','48px','4px 1rem'])
    assert.ok(value.includes(s),s)
  assert.doesNotMatch(value,/666px|485px|\.css|<style>/)
  const page=await readFile(join(job.candidate,'interfaces.html'),'utf8')
  assert.ok(page.includes('#105aa0')&&page.includes('48px'))
  assert.deepEqual(inspect(c).doc,job.doc)
  assert.deepEqual(c.brief,copy)
  const changed=structuredClone(job.doc)
  changed.screens[0].detail=changed.screens[0].detail.replace('48px','46px')
  assert.ok(audit(job,changed).issues.some(i=>i.code==='style-review'))
})

test('AS9 | a conditional style needs a specific visual fact and cannot become unconditional',async t=>{
  const c=await localCase(t)
  const path=join(c.root,'index.html')
  await writeFile(path,(await readFile(path,'utf8'))+'\n<style>@media(max-width:410px){button{padding:7px}}</style>')
  await rescan(c)
  const job=inspect(c)
  assert.ok(!job.doc.screens[0].detail.includes('7px'))
  assert.ok(audit(job,job.doc).issues.some(i=>i.code==='style-review'))
  c.brief.facts.push({id:'E2',source:'index.html',line:4,claim:'窄版內距。',visual:'僅寬度不超過 410px 時為 7px。'})
  c.brief.rules[0].facts.push('E2')
  const confirmed=inspect(c)
  assert.match(confirmed.doc.screens[0].detail,/410px 時為 7px/)
  assert.deepEqual(audit(confirmed,confirmed.doc).issues,[])
  const hints=styleEvidence('<script>const x="<style>main{color:#abcd12}</style>"</script>'+
    '<style>button{background:url(https://invalid.example/path);color:#eef}'+
    'span{content:"bad;color:#face99;"} /* #never{height:999px} */</style>','mock.html',sensitive)
  assert.equal(hints.style.manual,true)
  const raw=JSON.stringify(hints)
  assert.match(raw,/#eef/)
  assert.doesNotMatch(raw,/path|invalid|face99|abcd12|999px|<script/)
})
test('AS9 | only a single explicit guide prefix expands related paths and never modifies router literals',async t=>{
  const c=await fixture(t,{
    'routes.md':'Base path: /goods/v2\nGET /cards\nPATCH /goods/v2/cards/{id}\nPOST /cards:pick',
    'other.md':'Base: /one\nBase: /two\nGET /choice',
    'route.js':'// Base path: /foo\nrouter.get("/cards", list)',
    'app.js':'fetch("/cards")'
  })
  const routes=name=>c.scope.files.find(f=>f.source===name).hints.filter(h=>h.path)
  const guide=routes('routes.md')
  assert.deepEqual(guide.map(h=>h.path),['/goods/v2/cards','/goods/v2/cards/{id}','/goods/v2/cards:pick'])
  assert.equal(guide[0].baseLine,1)
  assert.equal(guide[0].relative,'/cards')
  assert.equal(guide[1].relative,undefined)
  assert.equal(routes('other.md')[0].path,'/choice')
  assert.equal(routes('route.js')[0].path,'/cards')
  assert.equal(routes('app.js')[0].path,'/cards')
})
test('AS9 | case-sensitive HTTP problem codes and explicit problem references survive export and rendering',async t=>{
  const c=await httpCase(t)
  const spec=c.brief
  spec.rules[1].checks[0].error='pager_closed'
  spec.rules[2].checks[0].error='Pager-Closed'
  const [first,second]=spec.operations[0].failures
  Object.assign(first,{type:'urn:library:problem:pager_closed',instance:'/queries/one'})
  Object.assign(second,{type:'urn:library:problem:Pager-Closed',instance:'/queries/two'})
  spec.journeys[0].moves[1].messages[0].label='410 pager_closed'
  spec.journeys[1].moves.at(-1).messages[0].label='410 Pager-Closed'
  await c.save(spec)
  const job=await prepare(...c.args)
  assert.deepEqual(audit(job,job.doc).issues,[])
  const html=await readFile(join(job.candidate,'api.html'),'utf8')
  const doc=JSON.parse(html.match(/data-openapi>(.*?)<\/script>/s)[1])
  assert.deepEqual(doc,openAPI(job.doc))
  const errors=doc.paths['/items'].get.responses['410'].content['application/problem+json']
  assert.ok(errors.schema.required.includes('instance'))
  assert.deepEqual(errors.schema.properties.code.enum,['pager_closed','Pager-Closed'])
  for(const code of errors.schema.properties.code.enum){
    assert.equal(errors.examples[code].value.type,'urn:library:problem:'+code)
    assert.equal(errors.examples[code].value.code,code)
    assert.ok(html.includes('id="API-01-'+code+'"'))
  }
  for(const bad of [{code:'constructor'},{code:'<tag>'},{code:'prototype'},{type:'file:///unsafe'},{instance:'//untrusted.example'}]){
    const invalid=structuredClone(job.doc)
    Object.assign(invalid.api[0].contract.failures[0],bad)
    assert.throws(()=>validateSpec(invalid))
  }
})
test('AS9 | separate documentation-only products need selection when the root declares independence',async t=>{
  const files={'README.md':'Independent products. No default site.','comet/README.md':'Visit times','tide/README.md':'Track hours'}
  const c=await fixture(t,files)
  assert.equal(c.scope.status,'choose-entry')
  assert.deepEqual(c.scope.entries,['comet/README.md','tide/README.md'])
  const one=await inventory(c.root,c.request,'tide/README.md')
  assert.equal(one.status,'ready')
  assert.ok(!one.files.some(f=>f.source.startsWith('comet/')))
  const ordinary=await fixture(t,{...files,'README.md':'One suite with two components.'})
  assert.equal(ordinary.scope.status,'ready')
})

test('AS9 | handoffs require a linked message and readback from that branch',async t=>{
  const c=await localCase(t)
  await writeFile(join(c.root,'brief.md'),'Notify the cashier when the guest requests a paper receipt.')
  c.brief.facts.push({id:'P1',source:'brief.md',line:1,claim:'索取紙本收據時須通知櫃台。'})
  c.brief.rules[0].facts.push('P1')
  c.brief.rules[0].checks[0].facts=['P1']
  c.brief.rules[0].checks[1].facts=['E1']
  await rescan(c)
  const before=inspect(c)
  assert.ok(audit(before,before.doc).issues.some(i=>i.code==='missing-handoff'))
  delete c.brief.notApplicable.sequence
  const moves=c.brief.journeys[0].moves
  moves[1].messages=[{from:'讀者',to:'面板',label:'隱藏文字'}]
  const other=inspect(c)
  assert.ok(audit(other,other.doc).issues.some(i=>i.code==='missing-handoff'))
  moves[0].messages=[{from:'讀者',to:'櫃台',label:'索取紙本收據'}]
  const correct=inspect(c)
  assert.deepEqual(audit(correct,correct.doc).issues,[])
  const [probe]=probes(correct)
  assert.equal(probe.requireFact,true)
  const result=fact=>{
    let verdict
    checkProbes(correct,[{id:probe.id,path:'FL-01#1',check:'AC-01',fact,verdict:'match',note:'核對收據通知。'}],
      (p,pass)=>{verdict=pass})
    return verdict
  }
  assert.equal(result('E1'),false)
  assert.equal(result('P1'),true)
})
test('AS9 | incompatible service outcomes must be separated by a request',async t=>{
  const c=await httpCase(t)
  const moves=c.brief.journeys[0].moves
  const original=inspect(c)
  assert.deepEqual(audit(original,original.doc).issues,[])
  moves[2].messages.pop()
  const duplicated=inspect(c)
  assert.ok(audit(duplicated,duplicated.doc).issues.some(i=>i.code==='response-after-end'))
  moves[2].messages.push({from:'面板',to:'服務',label:'確認後重查',wire:false})
  moves[3].messages[0].label='停止輪詢並交給人工處理'
  const client=inspect(c)
  assert.ok(audit(client,client.doc).issues.some(i=>i.code==='client-effect-reply'))
})

test('AS9 | a one-direction event still needs an underlying fact for each source-backed path',async t=>{
  const c=await httpCase(t)
  await writeFile(join(c.root,'bus.md'),'Publish catalog results to the catalog channel after the read.')
  c.brief.facts.push({id:'B1',source:'bus.md',line:1,claim:'服務將結果發布到目錄頻道。'})
  c.brief.rules[0].facts.push('B1')
  const refs=['AC-02','AC-07']
  c.brief.writing=[{id:'CAT-OUT',type:'event',title:'目錄結果',intent:'將結果送到目錄頻道。',refs,channel:'catalog.result',
    name:'Result',action:'send',correlation:'receipt',fields:[{name:'receipt',type:'string',required:true,rule:'收件代號',example:'r07'}],
    deliveries:[{eventId:'r07',revision:1,result:'送達',reason:'發布',refs}],retry:'依通道規則'}]
  await rescan(c)
  const job=inspect(c)
  const planned=probes(job)
  assert.deepEqual(planned.map(p=>p.id),['event-success','event-recovery'])
  const replies=planned.map((probe,i)=>{
    const p=probe.paths.find(l=>l.check===refs[i])
    assert.ok(probe.requireFact&&p.facts.length)
    return {id:probe.id,path:p.path,check:p.check,verdict:'match',note:'逐項說明 '+i,fact:i?'E3':'B1'}
  })
  const matched=()=>{
    const passes=[]
    checkProbes(job,replies,(p,pass)=>passes.push(pass))
    return passes
  }
  assert.deepEqual(matched(),[true,true])
  replies[1].fact='B1'
  assert.deepEqual(matched(),[true,false])
  delete replies[0].fact
  assert.deepEqual(matched(),[false,false])
})

test('AS9 | state grid coordinates do not reverse the starting point or SVG transitions',async t=>{
  const {doc}=inspect(await httpCase(t))
  const flow=doc.flows[0],start=flow.steps[0].from
  // Intentionally put the destination first in reading order.
  flow.diagram=[[flow.steps[0].to,start],[flow.steps[1].to,null]]
  validateSpec(doc)
  const page=renderSpec(doc)['workflows.html']
  const drawings=Array.from(page.matchAll(/<svg class="diagram [^>]*>[\s\S]*?<\/svg>/g),m=>m[0])
    .filter(svg=>svg.includes('href="#'+flow.id+'-step-01"'))
  assert.equal(drawings.length,2)
  const coordinates=p=>p.split(',').map(Number)
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  for(const svg of drawings){
    const nodes=new Map()
    for(const [,xy,label,active] of svg.matchAll(/<g transform="translate\(([\d,]+)\)" class="vertex[^"]*" data-state="([^"]+)" data-active="(true|false)"/g)){
      nodes.set(label,coordinates(xy))
      assert.equal(active==='true',label===start)
    }
    assert.equal(nodes.size,3)
    const routes=Array.from(svg.matchAll(/<a class="route"[\s\S]*?<\/a>/g),m=>m[0])
    assert.equal(routes.length,flow.steps.length)
    flow.steps.forEach(({from,to,event},i)=>{
      const route=routes[i]
      assert.ok(route.includes(from+' → '+to+' · '+event))
      const a=nodes.get(from),b=nodes.get(to)
      const origin=coordinates(route.match(/<path d="M([^ ]+)/)[1])
      const tip=coordinates(route.match(/<polygon points="([^ ]+)/)[1])
      assert.ok(distance(origin,a)<distance(origin,b))
      assert.ok(distance(tip,b)<distance(tip,a))
    })
  }
})
