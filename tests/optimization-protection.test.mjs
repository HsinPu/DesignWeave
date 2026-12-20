import {test} from 'node:test'
import {verifyRecord} from '../skills/designweave/scripts/op-replay.mjs'
import {measuredResult} from '../skills/designweave/scripts/op-report.mjs'
import assert from 'node:assert/strict'
import {environments} from '../skills/designweave/scripts/op-scope.mjs'
import {styleGuide,protectStyle} from '../skills/designweave/scripts/op-style.mjs'
import {patchDeclaration} from '../skills/designweave/scripts/op-fix.mjs'

function example(notes,alias=false){
  const ctx={tree:{id:'original',editable:['books.css']},rules:{notes:[{path:'DESIGN.md',text:notes}]}}
  const nodes=['early','late','daily'].map((name,i)=>({key:name,tag:'td',visible:true,direct:'12',style:{textAlign:i===2?'left':'right'}}))
  const sheets=nodes.map((n,i)=>({index:0,selector:'.'+n.key,matches:[i===1&&alias?'early':n.key],
    declarations:{'text-align':n.style.textAlign}}))
  const frame={point:{id:'p',theme:'light',size:[320,800]},sources:['books.css'],controls:[],headings:[],
    roles:[],overflow:false,gaps:[],nodes,sheets}
  return styleGuide(ctx,[frame])
}
test('Optimization | honor local prohibitions and count independent component evidence once',()=>{
  assert.deepEqual(example('').targets.map(t=>t.selector),['.daily'])
  assert.deepEqual(example('',true).targets,[])
  for(const rule of ['.daily text-align is locked.','不得改動 .daily 的文字對齊','Do not modify .daily.','All styles are frozen.']){
    const guide=example(rule)
    assert.deepEqual(guide.targets,[],rule)
    assert.equal(guide.conflicts[0].locked[0].source,'DESIGN.md#L1')
  }
  assert.equal(example('Do not change .early').targets.length,1)
  assert.equal(example('All colors are locked.').targets.length,1)
})
test('Optimization | never recolor brand or semantic state descendants through a neutral-looking selector',()=>{
  const target={file:'site.css',selector:'.short',property:'color',goal:'#334455',basis:'site-rule',evidence:[{}],
    observations:[{point:'p',key:'a',tag:'small'}],values:['rgb(136, 136, 136)']}
  const node={key:'a',group:'outer',tag:'small',visible:true,style:{color:'rgb(136, 136, 136)'}}
  const peer={key:'b',tag:'small',visible:true,style:{color:'rgb(51, 68, 85)',opacity:'1',filter:'none'}}
  const patch=parent=>patchDeclaration(Buffer.from('.short{color:#888888}'),target,
    [{point:{id:'p'},nodes:[{key:'outer',...parent},node,peer]}])
  assert.equal(patch({}).toString(),'.short{color:#334455}')
  for(const parent of [{attributes:{role:'alert'}},{attributes:{id:'company-logo'}},{classes:['brand']},{classes:['error']}])
    assert.throws(()=>patch(parent),/Unapproved/)
})
test('Optimization | report the lowest measured contrast and refuse guessed improvements on partial evidence',()=>{
  const rows=[{target:'.short',rule:'COL-01',expected:4.5,status:'passed',actual:6.15},
    {target:'.other',rule:'COL-01',expected:4.5,status:'passed',actual:11.1}]
  const item={rule:'COL-01',id:'color',related:[
    {point:'a',value:{ratio:2.05},target:'.short',expected:4.5},
    {point:'b',value:{ratio:1.61},target:'.short',expected:4.5}]}
  const ctx={item:{targets:[item],run:{records:[
    {point:{id:'a'},rows},{point:{id:'b'},rows:[{...rows[0],actual:5.83}]}]}}}
  assert.match(measuredResult(ctx,item),/1\.61 比 1 → <strong>5\.83 比 1/)
  rows[0].status='unverified'
  assert.doesNotMatch(measuredResult(ctx,item),/→/)
  assert.doesNotMatch(measuredResult({},item),/→/)
})

test('Optimization | distinguish a browser preference from the color scheme of the page',()=>{
  const css=Buffer.from('body {color-scheme:only dark}')
  const script=Buffer.from('matchMedia("(prefers-color-scheme: dark)").matches')
  assert.deepEqual(environments({sources:new Map([['base.css',css]])}).themes,['light'])
  assert.deepEqual(environments({sources:new Map([['base.css',css],['app.js',script]])}).themes,['light','dark'])
  const frame={point:{id:'p'},surface:{body:{scheme:'dark',ink:'white'}},controls:[],headings:[],roles:[],
    hiddenActions:[],gaps:[],nodes:[]}
  const other=structuredClone(frame)
  assert.ok(protectStyle([frame],[other]).passed)
  other.surface.body.scheme='light'
  assert.equal(protectStyle([frame],[other]).violations[0].reason,'document-appearance')
})
test('Optimization | compare stored results by identity, including the untouched record',()=>{
  const known=new Set(['ref-a','ref-b'])
  const state=(data,store='persistent')=>({session:[],persistent:[],[store]:Object.entries(data).map(([k,v])=>[k,JSON.stringify(v)])})
  for(const slot of ['persistent','session']){
    const before=state({entries:{'ref-a':0,'ref-b':0},selection:'ref-a'},slot)
    verifyRecord(before,state({entries:{'ref-a':0,'ref-b':1},selection:'ref-b'},slot),'ref-b',known)
    for(const changed of [{entries:{'ref-a':1,'ref-b':0},selection:'ref-b'},
      {entries:{'ref-a':0,'ref-b':1},selection:{id:'ref-a'}},
      {entries:{'ref-a':0,'ref-b':1},selection:'ref-a','ref-a':1}])
      assert.throws(()=>verifyRecord(before,state(changed,slot),'ref-b',known),/record/i)
    const first={id:'ref-a',paid:false},second={id:'ref-b',paid:false}
    const rows=state({list:[first,second]},slot)
    const compare=list=>verifyRecord(rows,state({list},slot),'ref-b',known)
    compare([{...second,paid:true},first])
    assert.throws(()=>compare([{...first,paid:true},second]),/Another stored/)
    assert.throws(()=>compare([second]),/Another stored/)
    assert.throws(()=>compare([first,second,second]),/Duplicate record/)
  }
})
test('Optimization | an existing CSS color equal to the documented hex value needs no patch',()=>{
  const ctx={tree:{id:'source',editable:['s.css']},rules:{notes:[{path:'DESIGN.md',text:'.short text color #334455.'}]}}
  const ink='rgb(51, 68, 85)',key='caption'
  const row={point:{id:'p',size:[390,844],theme:'light'},nodes:[{key,visible:true,direct:'note',
    style:{color:ink},tag:'small'}],controls:[],headings:[],roles:[],overflow:false,gaps:[],sources:['s.css'],
    sheets:[{index:0,selector:'.short',matches:[key],declarations:{color:ink}}]}
  const guide=styleGuide(ctx,[row])
  assert.equal(guide.standards.length,1)
  assert.deepEqual(guide.targets,[])
})
test('Optimization | recover an exact prior value only with matching local rules and unique source order',()=>{
  const ctx={tree:{id:'source',editable:['s.css']},rules:{notes:[{path:'DESIGN.md',text:'.bar gap 10px'}]}}
  const css='.bar{gap:10px}\n.bar{gap:2px}'
  const sheet=gap=>({index:0,selector:'.bar',declarations:{gap},matches:['bar']})
  const row={point:{id:'p',size:[390,844],theme:'light'},sources:['s.css'],gaps:[],nodes:[{key:'bar',visible:true,
    tag:'div',direct:'',style:{columnGap:'2px',rowGap:'2px'}}],sheets:[sheet('10px'),sheet('2px')],
    controls:[{key:'button',group:'bar'}],headings:[],roles:[],overflow:false}
  const guide=styleGuide(ctx,[row])
  assert.equal(guide.targets.length,1)
  const patch=src=>patchDeclaration(Buffer.from(src),guide.targets[0],[row])
  assert.equal(patch(css).toString(),css.replace('gap:2px','gap:10px'))
  for(const bad of [css.replace('10px','9px'),css+'\n.bar{gap:2px}',css.replace('2px','2px!important'),css.replace('10px','var(--spacing)')])
    assert.throws(()=>patch(bad))
  row.sheets[1].condition='(max-width:400px)'
  assert.deepEqual(styleGuide(ctx,[row]).targets,[])
  delete row.sheets[1].condition
  ctx.rules.notes[0].text='.bar gap 12px'
  assert.equal(styleGuide(ctx,[row]).conflicts.length,1)
  assert.deepEqual(styleGuide(ctx,[row]).targets,[])
  ctx.rules.notes=[]
  assert.deepEqual(styleGuide(ctx,[row]).targets,[])
})

test('Optimization | each declared value belongs to its own selector and context',()=>{
  const guide=note=>{
    const names=['keypad','chips']
    const ctx={tree:{id:'style',editable:['s.css']},rules:{notes:[{path:'DESIGN.md',text:note}]}}
    const frame={point:{id:'p',size:[390,844],theme:'light'},sources:['s.css'],gaps:[],headings:[],roles:[],overflow:false,
      nodes:names.map(key=>({key,tag:'div',direct:'',visible:true,style:{columnGap:'2px',rowGap:'2px'}})),
      controls:names.map(group=>({key:'button-'+group,group})),
      sheets:names.map(key=>({index:0,selector:'.'+key,declarations:{gap:'2px'},matches:[key]}))}
    return styleGuide(ctx,[frame])
  }
  for(const note of ['.keypad gap 10px; .chips gap 4px','按鈕 .chips 間距 4px，.keypad 間距 10px',
    '間距說明：.keypad 間距 10px。.chips 間距 4px。']){
    const result=guide(note)
    assert.deepEqual(result.targets.map(row=>[row.selector,row.goal]),[['.keypad','10px'],['.chips','4px']],note)
  }
  for(const note of ['.keypad gap 10px or 12px','.keypad gap 10px, gap 12px','.keypad gap 10px on desktop',
    '行動版 .keypad 間距 10px','.keypad gap 10px for dark mode','.keypad gap 10px, 6px on mobile']){
    const result=guide(note)
    assert.deepEqual(result.targets,[],note)
    assert.equal(result.conflicts.length,1,note)
    assert.equal(result.conflicts[0].selector,'.keypad',note)
  }
  assert.deepEqual(guide('.keypad gap 10px; .chips padding 6px').targets.map(row=>row.selector),['.keypad'])
})

test('Optimization | a parent rule or a rejected value cannot authorize an unrelated declaration',()=>{
  const inspect=(text,selector='.dial .actions')=>{
    const ctx={tree:{id:'style',editable:['s.css']},rules:{notes:[{path:'DESIGN.md',text}]}}
    const frame={point:{id:'p',size:[390,844],theme:'light'},sources:['s.css'],gaps:[],headings:[],roles:[],overflow:false,
      nodes:[{key:'group',tag:'div',direct:'',visible:true,style:{columnGap:'2px',rowGap:'2px'}}],
      controls:[{key:'ok',group:'group'}],
      sheets:[{index:0,selector,declarations:{gap:'2px'},matches:['group']}]}
    return styleGuide(ctx,[frame])
  }
  for(const selector of ['.dial .actions','.dial>.actions','.dial + .actions','.dial~.actions']){
    assert.deepEqual(inspect('.dial gap 18px',selector).targets,[],selector)
    assert.deepEqual(inspect('.actions gap 10px',selector).targets.map(t=>t.goal),['10px'])
  }
  for(const rule of ['.actions gap should not be 10px','.actions 間距不能用 10px',
    '.actions 間距不使用 10px','.actions gap was 10px','.actions 舊版間距為 10px',
    '.actions gap 10px for screens below 600px','.actions gap 10px, except on touch',
    '.actions gap 10px, 觸控裝置除外','.actions gap 10px, except .dial']){
    assert.deepEqual(inspect(rule).targets,[],rule)
  }
})

test('Optimization | a site without design notes can reuse a stable alignment from two independent totals',async t=>{
  const {fixture,request,css,html,sha}=await import('../benchmarks/optimization/controls.mjs')
  const {runOptimization}=await import('../skills/designweave/scripts/op-run.mjs')
  const {readFile,rm,readdir}=await import('node:fs/promises')
  const {join}=await import('node:path')
  const totals='<dl><dt>YTD</dt><dd class="yearly">2,400</dd><dt>Last month</dt><dd class="previous">460</dd>'+
    '<dt>This month</dt><dd class="current">720</dd></dl>'
  const style=css.replace('gap:2px','gap:8px')+'\ndd{font-variant-numeric:tabular-nums;margin:0}'+
    '.yearly{text-align:right}.previous{text-align:right}.current{text-align:left}'
  const root=await fixture({'DESIGN.md':null,'index.html':html.replace('</main>',totals+'</main>'),'desk.css':style})
  const snapshot=async()=>Promise.all((await readdir(root)).sort().map(async file=>[file,sha(await readFile(join(root,file)))]))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const before=await snapshot()
  const result=await runOptimization({root,request,driverRoot:process.cwd(),synthetic:true})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.equal(result.reason,'preview',JSON.stringify(result))
  assert.equal(result.status,'unchanged')
  assert.equal(result.acceptance.passed,true,JSON.stringify(result))
  assert.deepEqual(result.changes,['desk.css'])
  assert.deepEqual(await snapshot(),before)
  const advice=JSON.parse(await readFile(join(result.work,'findings.json')))
  assert.deepEqual(advice.items.filter(item=>item.action==='propose').map(item=>[item.basis,item.selector,item.evidence.length]),
    [['peer-agreement','.current',2]])
  assert.equal(await readFile(join(result.candidate,'desk.css'),'utf8'),style.replace('.current{text-align:left}', '.current{text-align:right}'))
})
