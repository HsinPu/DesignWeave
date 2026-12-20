import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rm} from 'node:fs/promises'
import {fixture,request,html,css} from '../benchmarks/optimization/controls.mjs'
import {openOptimization,discover,collect} from '../skills/designweave/scripts/op-scope.mjs'
import {styleGuide,freezeStyle,protectStyle} from '../skills/designweave/scripts/op-style.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
async function start(t,overrides){
  const root=await fixture(overrides),options={root,request,synthetic:true,driverRoot:process.cwd()}
  const ctx=await openOptimization(options)
  t.after(async()=>{await dispose(ctx);await Promise.all([root,ctx.work].map(p=>rm(p,{recursive:true,force:true})))})
  const info=await discover(ctx,options)
  assert.deepEqual(info.missing,[])
  return ctx
}
test('OP3 | a brand change or neighboring scope cannot hide behind a better gap',async t=>{
  const ctx=await start(t)
  const {targets}=await freezeStyle(ctx)
  assert.deepEqual(targets.map(r=>[r.selector,r.property,r.goal,r.basis]),[['.claims','gap','8px','site-rule']])
  const view={assets:new Map(ctx.original.assets)}
  view.assets.set('desk.css',Buffer.from(css.replace('gap:2px','gap:8px')))
  const good=await collect(ctx,view)
  assert.deepEqual(protectStyle(ctx.frames,good,targets).violations,[])
  assert.equal(protectStyle(ctx.frames,good,[]).passed,false)
  const change=(key,value)=>{good[0].nodes.find(n=>n.key==='#second').style[key]=value}
  change('backgroundColor','purple')
  change('fontFamily','serif')
  const reasons=protectStyle(ctx.frames,good,targets).violations.map(v=>v.reason)
  assert.ok(reasons.includes('protected-backgroundColor')&&reasons.includes('protected-fontFamily'))
  assert.equal(protectStyle(ctx.frames,good.slice(1),targets).passed,false)
  ctx.rules.notes.push({path:'other/DESIGN.md',text:'Action gap: 12px'})
  assert.equal(styleGuide(ctx).conflicts.length,1)
})
test('OP3 | infer a numeric alignment from independent peers, never repeated rows or widths',async t=>{
  const cells='<dl><dd class="month">120</dd><dd class="past">24</dd><dd class="week">261</dd></dl>'
  const ctx=await start(t,{'DESIGN.md':null,'index.html':html.replace('</main>',cells+'</main>'),
    'desk.css':css+'.month{text-align:right}.past{text-align:right}.week{text-align:left}'})
  const guide=styleGuide(ctx)
  assert.deepEqual(guide.targets.map(t=>[t.selector,t.goal,t.basis]),[['.week','right','peer-agreement']])
  for(const frame of ctx.frames)frame.sheets=frame.sheets.filter(s=>s.selector!=='.past')
  assert.deepEqual(styleGuide(ctx).targets,[])
})
