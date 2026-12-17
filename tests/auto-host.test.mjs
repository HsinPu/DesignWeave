import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {stat,readFile,mkdir,writeFile} from 'node:fs/promises'
import {originals,project} from '../benchmarks/auto/sites.mjs'
import {main,runAuto} from '../skills/designweave/scripts/auto-redesign.mjs'
import {prepare} from '../skills/designweave/scripts/auto-plan.mjs'
import {readTree,clean,begin} from '../skills/designweave/scripts/auto-source.mjs'
import {dispose,render} from '../skills/designweave/scripts/auto-build.mjs'
import {candidate,proposals} from '../skills/designweave/scripts/auto-design.mjs'
const request='使用 DesignWeave 全自動重構網站'
const host={request,synthetic:true,toolchain:resolve('benchmarks/react')}
test('A8 | unattended entry preserves qualifiers and never opens a work directory on a negative request',async()=>{
  const p=await project(),before=await p.hash()
  for(const msg of ['請規劃'+request,request+'，等我選',request+'，只檢查',request+'，只預覽',request+'？','「'+request+'」','不要'+request]){
    const decision=await main(['run','--request',msg,'--root',p.root,'--work',p.work,'--synthetic'])
    assert.equal(decision.status,'not-started')
    assert.deepEqual(decision.files,[])
  }
  assert.equal((await runAuto({...p,...host,source:'page'})).status,'not-started')
  assert.match((await runAuto({...p,request})).reason,/synthetic/)
  await assert.rejects(main(['run','--request',request,'--request','x']),/once/)
  await assert.rejects(stat(p.work),{code:'ENOENT'})
  assert.equal(await p.hash(),before)
})
test('A9 | scope suffix selects a single child and does not consume an unrelated site',async()=>{
  const p=await project('static')
  await mkdir(join(p.dir,'sibling'))
  await writeFile(join(p.dir,'sibling','index.html'),'<h1>Other</h1>')
  const ctx=await begin({...p,...host,root:p.dir,request:request+' ./app'})
  assert.equal(ctx.root,p.root)
  assert.equal(ctx.tree.scan.routes.length,3)
  ctx.access.close()
})
test('A8 | empty ancestor markers, local Git state and the real cwd cannot replace a selected snapshot',async()=>{
  const p=await project('react')
  await mkdir(join(p.dir,'.git'))
  await clean(p.root,['panel.css'])
  const tree=await readTree(p.root)
  const view=await render({tree,work:p.root,toolchain:host.toolchain},tree.sources)
  await writeFile(join(p.root,'src/main.jsx'),'invalid JSX ...')
  const same=await render({tree,work:p.root,toolchain:host.toolchain},tree.sources)
  assert.deepEqual(same.assets,view.assets)
  await mkdir(join(p.root,'.git'))
  await assert.rejects(clean(p.root,['panel.css']))
})
test('A8 | a JSX side-effect import, three same-name rows and all nonselected controls are covered',async()=>{
  const src=originals.react
  const p=await project({...src,'index.html':src['index.html'].replace('<link rel="stylesheet" href="panel.css">',''),
    'src/main.jsx':"import '../panel.css'\n"+src['src/main.jsx'].replace("'R51'","'R51','R62'")})
  const ctx=await prepare({...p,...host})
  try{
    assert.deepEqual(ctx.plan.writable,['panel.css'])
    assert.equal(ctx.plan.tasks.find(t=>t.target).target.label,'R62')
    const steps=ctx.plan.check.cases.find(c=>!c.protect).steps
    for(const id of ['#R14','#R51'])assert.ok(steps.some(([op,sel,val])=>op==='text'&&sel===id&&val==='覆核'))
    assert.equal(ctx.base.status,'passed')
    assert.ok(ctx.observed.some(o=>o.loaded['/panel.css']))
  }finally{await dispose(ctx)}
})
test('A8 | inline styles cannot authorize HTML replacement, a script, or an external resource',async()=>{
  const p=await project({'index.html':'<!doctype html><meta name="viewport" content="width=device-width"><meta charset="utf-8"><style>body{margin:16px}</style><h1>一月通訊</h1><p>活動時間</p><button onclick="this.innerText=\'已訂閱\'">訂閱</button>'})
  const ctx=await prepare({...p,...host})
  try{
    const items=await proposals(ctx)
    assert.ok(items.every(v=>v.intact))
    assert.equal(ctx.base.counterexamples.length,1)
    const original=await readFile(join(p.root,'index.html'),'utf8')
    for(const bad of ['<script>alert(1)</script>','</style><input><style>','a{background:url(https://example.invalid)}']){
      const body=original.replace('</style>',bad+'</style>')
      await assert.rejects(candidate(ctx,'A','bad',new Map([['index.html',Buffer.from(body)]])),/styles only/)
    }
  }finally{await dispose(ctx)}
})
test('A8 | a trusted host can test local forms without weakening the contract or supplying authority',async()=>{
  const src={'index.html':'<!doctype html><meta name="viewport" content="width=device-width"><meta charset="utf-8"><style>body{margin:16px}</style><main><h1>搜尋</h1><label>關鍵字<input id="q" oninput="document.querySelector(\'output\').innerText=this.value"></label><output></output></main>'}
  const p=await project(src)
  await assert.rejects(prepare({...p,...host}),/host task/)
  const task={steps:[['fill','#q','apricot'],['text','output','apricot']],proof:[2],
    counter:{step:1,instead:['fill','#q','apple'],failsAt:2},when:'輸入 apricot',then:'結果為 apricot',avoid:'結果未更新'}
  const trial=async changes=>prepare({...await project(src),...host,tasks:{'index.html':{...task,...changes}}})
  await assert.rejects(trial({protect:false}),/protect/)
  await assert.rejects(trial({counter:undefined}),/counter/)
  const ctx=await trial({})
  try{
    assert.equal(ctx.base.status,'passed')
    assert.equal(ctx.base.counterexamples[0].status,'passed')
    assert.deepEqual(ctx.plan.check.cases[0].protectWidths,[1920])
  }finally{await dispose(ctx)}
})
