import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {host,warehouseAgent} from '../benchmarks/structural/sites.mjs'
import {beginStudy,closeStudy,pointFor} from '../skills/designweave/scripts/sr-study.mjs'
import {prepareBlueprint} from '../skills/designweave/scripts/sr-plan.mjs'
import {runStructural} from '../skills/designweave/scripts/sr-run.mjs'
import {compareStructures,checkStable,correctionFor,rankCandidates,verifyDecision} from '../skills/designweave/scripts/sr-decision.mjs'
import {deliverStructural} from '../skills/designweave/scripts/sr-report.mjs'
import {proveTask} from '../skills/designweave/scripts/sr-tasks.mjs'
import {snapshot} from '../skills/designweave/scripts/sr-browser.mjs'
import {compareScreens} from '../skills/designweave/scripts/sr-quality.mjs'
const content='<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<header>Header</header><main><h1>Reading</h1><section><h2>New items</h2><p>one</p></section>'+
  '<article><h2>Archive</h2><p>two</p></article></main><footer>Office</footer></html>'
const pages={'index.html':content}
test('SR7 | double baseline, six widths, three proposals, private offline report and evidence seals',async()=>{
  const p=await host('static',pages)
  const before=await p.hash()
  const ctx=await beginStudy(p)
  try{
    await prepareBlueprint(ctx)
    assert.equal(ctx.plan.targets[0].endSpace,16)
    const result=await compareStructures(ctx)
    assert.equal(result.status,'preview',JSON.stringify(result))
    assert.equal(result.eligible,false)
    assert.deepEqual(result.outstanding,['independent-visual-review'])
    assert.equal(ctx.decision.selected,'A')
    for(const t of ctx.trials){
      assert.equal(t.result.technical,true,JSON.stringify(t.result))
      assert.deepEqual(t.run.screens.map(e=>e.point.width),[320,390,768,1024,1440,1920])
      assert.equal(t.run.metrics.load.samples.length,5)
      assert.equal(t.run.effects.length,6)
      assert.ok(t.run.screens.every(s=>s.stress.length===2&&s.stress.every(p=>p.touched>0)))
      assert.ok(t.run.pixels.every(e=>e.equal))
    }
    assert.equal(ctx.usage.screens,60)
    assert.equal(await p.hash(),before)
    const unstable=structuredClone(ctx.repeat)
    unstable.pixels[0].equal=false
    assert.throws(()=>checkStable(ctx.before,unstable),/not repeatable/)
    const run=ctx.pick.run
    const other=structuredClone(run.screens)
    other[0].controls='other row'
    await assert.rejects(compareScreens(ctx,ctx.before.screens,other,'candidate'),/identity/)
    other[0]={...ctx.before.screens[0],aria:ctx.before.screens[0].aria}
    await assert.rejects(compareScreens(ctx,ctx.before.screens,other,'candidate'),/Unchanged structure/)
    const file=await deliverStructural(ctx,result)
    const browser=await chromium.launch()
    try{
      for(const width of [320,1440]){
        const page=await browser.newPage({offline:true,viewport:{width,height:900}})
        const errors=[]
        page.on('pageerror',e=>errors.push(e.message))
        await page.goto(pathToFileURL(file).href)
        const info=await page.evaluate(async()=>{
          await Promise.all([...document.images].map(i=>i.decode()))
          return [document.documentElement.scrollWidth,...[...document.images].map(i=>i.naturalWidth)]
        })
        assert.deepEqual(info,[width,...Array(2).fill(width<721?390:1440)])
        await page.locator('select').first().selectOption('B')
        assert.match(await page.locator('#chosen').getAttribute('href'),/screens\/B\//)
        assert.deepEqual(errors,[])
        await page.close()
      }
    }finally{await browser.close()}
    const proof=join(ctx.work,ctx.pick.run.screens[0].file)
    await writeFile(proof,Buffer.from('forged'))
    await assert.rejects(verifyDecision(ctx),/Screenshot differs/)
    ctx.plan.obligations.paths.pop()
    await assert.rejects(verifyDecision(ctx),/Blueprint changed/)
  }finally{await closeStudy(ctx)}
})
test('SR7 | finite screen budget, instruction routing, repairs and measured outcomes only',async()=>{
  const opts=await host('static',pages)
  assert.equal((await runStructural({...opts,request:'使用 DesignWeave 全自動重構網站嗎？'})).status,'not-started')
  const result=await runStructural({...opts,budget:{screens:59}})
  assert.equal(result.status,'unchanged')
  assert.match(result.reason,/Insufficient screens/)
  assert.equal(result.usage.screens,0)
  assert.equal(JSON.parse(await readFile(join(opts.work,'acceptance.json'))).totals.screens,60)
  const q={qa:{cells:['TAP-01','RWD-01','COL-01'].map(rule=>({rule,status:'failed'}))}}
  for(let i=0;i<4;i++)assert.equal(correctionFor(q,[1,2,3].slice(0,i)),i===3?undefined:i+1)
  const a={name:'A',eligible:false,score:100,benefit:[6,0,0],changed:2,bytes:60}
  const b={...a,name:'B',score:94,benefit:[6,1,1]}
  assert.equal([a,b].sort(rankCandidates)[0].name,'B')
})
test('SR7 | injected wrong key, duplicate request, role escalation and non-causal assertions fail',async()=>{
  const ctx=await beginStudy({...await host(),assist:warehouseAgent})
  try{
    await prepareBlueprint(ctx)
    const task=ctx.study.tasks[1],point=pointFor(task.path,390)
    const code=ctx.tree.sources.get('app.js').toString()
    const run=async(body,t=task)=>{
      const snap=new Map(ctx.tree.sources)
      snap.set('app.js',Buffer.from(body))
      return proveTask(ctx.browser,await snapshot(ctx.tree,ctx,snap),t,point)
    }
    await assert.rejects(run(code.replace('row.dataset.lineId','"01"')),/Task line02 failed/)
    await assert.rejects(run(code.replace('row.dataset.lineId','"02"')),/Counterexample was accepted/)
    const api={...task,mocks:[{method:'POST',url:'/select',body:'02',response:{ok:true}}],counter:{...task.counter,mocks:[]}}
    const trigger='if(b.id==="line02")fetch("/select",{method:"POST",body:"02"});'
    const alter=x=>code.replace('selected=b;',x+'selected=b;')
    assert.equal((await run(alter(trigger),api)).positive.calls.length,1)
    await assert.rejects(run(alter(trigger+trigger),api),/unexpected-request/)
    await assert.rejects(run(alter(trigger)),/unexpected-request/)
    const role=await run(code+';document.querySelector("#cancel").disabled=false')
    assert.notEqual(role.hash,ctx.study.proofs.find(p=>p.task===task.id&&p.width===390).proof.hash)
  }finally{await closeStudy(ctx)}
})

test('SR7 | repair contrast without dropping any route or changing the original denominator',async()=>{
  const low=content.replace('<header>','<style>body{color:#132e2b;background:white}p{color:#aaa}</style><header>')
  const site=await host('static',{'index.html':low})
  const result=await runStructural(site)
  const summary=JSON.parse(await readFile(join(site.work,'decision.json')))
  assert.ok(summary.attempts.slice(0,3).every(t=>!t.technical&&t.blocks.includes('design-qa')))
  assert.equal(result.status,'preview',JSON.stringify(summary.attempts))
  assert.equal(result.usage.rounds,1)
  assert.equal(result.choice,'A-3')
  assert.equal(summary.attempts.at(-1).parent,'A')
  assert.equal(summary.attempts.at(-1).issues,0)
  assert.equal((await readFile(join(site.root,'index.html'))).toString(),low)
  assert.equal(result.usage.screens,72)
})
