import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {project} from '../benchmarks/auto/sites.mjs'
import {structuralTree} from '../skills/designweave/scripts/sr-map.mjs'
import {explore} from '../skills/designweave/scripts/sr-study.mjs'
import {validateTasks,proveTask} from '../skills/designweave/scripts/sr-tasks.mjs'
import {launchSR,snapshot,isolate,observePage} from '../skills/designweave/scripts/sr-browser.mjs'
const host={synthetic:true,request:'使用 DesignWeave 全自動重構網站'}
const read=async(p,file)=>JSON.parse(await readFile(join(p.work,file),'utf8'))
const page='<main><h1>營運中心</h1><div id="host"></div><iframe src="about.html"></iframe></main>'+
  '<script>const s=document.querySelector("#host").attachShadow({mode:"open"});'+
  's.innerHTML=\'<h2>值班交接</h2><button id="r1">接手</button><button id="r2">接手</button><output id="message">尚無</output>\';'+
  's.addEventListener("click",e=>{if(e.target.tagName==="BUTTON"){s.querySelector("output").textContent=e.target.id;e.target.disabled=true}})</script>'
function offer(msg){
  assert.equal(msg.stage,'tasks')
  const screen=msg.samples.find(s=>s.point.path==='index.html')
  assert.ok(screen.titles.includes('值班交接'))
  const sources=msg.files.find(f=>f.file==='index.html').facts.filter(e=>e.kind==='events').map(x=>x.id)
  return {schema:1,stage:msg.stage,graph:msg.graph,source:msg.source,tasks:[
    {id:'claim',goal:'接手第二張事件並保留第一張',path:'index.html',role:'duty',sources,branch:'confirm',
      steps:[['tabTo','#r2'],['press','#r2','Enter'],['text','#message','r2'],['attribute','#r1','disabled',null]],
      proof:[3,4],counter:{step:2,instead:['click','#r1'],failsAt:3}}
  ]}
}
test('SR2 | real keyboard path through an open component, same names, iframe, negative and read-only source',async()=>{
  const p=await project({'index.html':page,'about.html':'<h1>說明</h1>'})
  const before=await p.hash()
  const out=await explore({...p,...host,assist:offer})
  assert.equal(out.status,'observed',JSON.stringify(out.blocked))
  assert.equal(out.confirmed,2)
  const doc=await read(p,'tasks.json')
  assert.ok(doc.proofs.every(p=>p.proof.negative.rejected))
  assert.ok(doc.proofs.every(p=>p.proof.positive.trace[2].result.actual==='r2'&&p.proof.negative.alternative.actual==='r1'))
  assert.deepEqual(doc.samples.find(s=>s.point.path==='index.html').data.frames[0].titles,['說明'])
  assert.equal(out.usage.modelCalls,1)
  assert.equal(await p.hash(),before)
  await assert.rejects(explore({...p,...host,synthetic:false}),/synthetic/)
})
test('SR2 | no model claims without real source, abort or data handling proof',async()=>{
  const p=await project({'index.html':'<h1>資產</h1><button id="pick">讀取</button><output id="answer">尚無</output><script>'+
    'pick.onclick=async()=>{const r=await fetch("/sample");answer.textContent=(await r.json()).unit}</script>'})
  const tree=await structuralTree(p.root,p),view=await snapshot(tree,p)
  const browser=await launchSR(p.driverRoot)
  try{
    const t={id:'unit',path:'index.html',goal:'讀取溫度',role:'duty',branch:'read',
      sources:[tree.graph.files[0].facts.find(x=>x.name==='fetch').id],steps:[['click','#pick'],['text','#answer','25 °C']],
      proof:[2],counter:{step:1,instead:['click','h1'],failsAt:2}}
    assert.throws(()=>validateTasks([{...t,sources:['unknown']}],tree.graph),/witness/)
    assert.throws(()=>validateTasks([{...t,steps:[['eval','run']]}],tree.graph),/interaction/)
    const missing=await isolate(browser,view,t,async p=>{await p.locator('#pick').click()})
    assert.ok(missing.gaps.includes('unexpected-request'))
    const m={method:'GET',url:'/sample',response:{unit:'25 °C'}}
    const withNegative={...t,mocks:[m],counter:{...t.counter,mocks:[]}}
    validateTasks([withNegative],tree.graph)
    assert.ok((await proveTask(browser,view,withNegative)).negative.rejected)
    const result=await isolate(browser,view,{...t,mocks:[m]},async p=>{
      await p.locator('#pick').click()
      await p.getByText('25 °C').waitFor()
      return observePage(p)
    })
    assert.deepEqual(result.gaps,[])
    assert.equal(result.calls.length,1)
    assert.ok(result.result.example.includes('25 °C'))
    await assert.rejects(proveTask(browser,view,{...t,mocks:[m],counter:{step:1,instead:['click','#pick'],failsAt:2}}),/Counterexample/)
  }finally{await browser.close()}
})
test('SR2 | authorization, wrong evidence and unknown actions stop before changing any source',async()=>{
  const p=await project({'index.html':'<h1>發送</h1><form><input name="address"><button>Submit</button></form><script>fetch("https://example.invalid/forbidden").catch(()=>{})</script>'})
  const first=await p.hash()
  await assert.rejects(explore({...p,...host,request:'只要說明'}),/direct/)
  const out=await explore({...p,...host})
  assert.equal(out.status,'incomplete')
  assert.match(JSON.stringify(out.blocked),/content-policy|external-request/)
  assert.match(JSON.stringify(out.blocked),/bounded task/)
  assert.equal(await p.hash(),first)
  const q=await project({'index.html':page,'about.html':'<h1>說明</h1>'})
  await assert.rejects(explore({...q,...host,assist:m=>({...offer(m),source:'stale'})}),/Stale/)
})
test('SR2 | rebuild a React entry and follow its real document link',async()=>{
  const p=await project('react')
  const out=await explore({...p,...host,toolchain:resolve('benchmarks/react')})
  assert.equal(out.status,'observed',JSON.stringify(out))
  const record=await read(p,'tasks.json')
  const row=record.samples.find(s=>s.point.path==='index.html')
  assert.equal(row.automatic.length,3)
  assert.ok(row.automatic.some(x=>x.route==='help.html'))
  assert.ok(Object.keys(row.loaded).includes('dw-app-0.js'))
})

test('SR2 | expand and replay a newly exposed branch from a clean browser context',async()=>{
  const p=await project({'index.html':'<main><h1>Cache</h1><button id="reveal">More</button><button id="returner" hidden>Back</button>'+
    '<script>reveal.onclick=()=>{returner.hidden=false;reveal.hidden=true};returner.onclick=()=>{returner.hidden=true;reveal.hidden=false}</script></main>'})
  const out=await explore({...p,...host})
  assert.equal(out.status,'observed')
  for(const s of (await read(p,'tasks.json')).samples){
    assert.deepEqual(s.automatic.map(x=>x.history.length),[0,1])
    assert.equal(s.automatic[0].before,s.automatic[1].after)
  }
})
