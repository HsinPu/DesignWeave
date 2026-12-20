import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rm,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {improvesText} from '../skills/designweave/scripts/op-fix.mjs'
import {fixture,request,source} from '../benchmarks/optimization/controls.mjs'
import {examples} from '../benchmarks/optimization/examples.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'

test('Optimization | every affected theme must have measured text improvement with no regressions',()=>{
  const point=theme=>({id:theme,theme,case:'detail',size:[390,844]})
  const frames=['light','dark'].map(theme=>({point:point(theme)}))
  const target={property:'color',observations:frames.map(f=>({point:f.point.id,key:'body > small:nth-child(1)'}))}
  const scores=(light,dark)=>({records:frames.map(({point},i)=>{
    const ratio=i===0?light:dark
    const row={rule:'COL-01',target:'body:nth-child(2) > small:nth-child(1)',expected:4.5}
    if(ratio===null)Object.assign(row,{status:'unverified'})
    else if(ratio>=4.5)Object.assign(row,{status:'passed',actual:ratio})
    else Object.assign(row,{status:'failed',actual:{ratio}})
    return {point,rows:[row]}
  })})
  const check=(b,a)=>improvesText(b,a,frames,target)
  const original=scores(3.62,8.03)
  assert.ok(check(original,scores(5.18,8.03)))
  assert.ok(!check(original,scores(19,8.02)))
  assert.ok(!check(original,scores(4.4999,12)))
  assert.ok(!check(scores(5,7),scores(5,7)))
  assert.ok(!check(scores(3,null),scores(10,20)))
  assert.ok(!check(original,scores(5,null)))
  const incomplete=scores(6,8.9)
  incomplete.records.pop()
  assert.ok(!check(original,incomplete))
})
for(const improve of [true,false])test('Optimization | preserve the original text on dark surfaces · '+(improve?'restore':'decline'),async t=>{
  const start=improve?'#656565':'#ffffff'
  const css=examples.color['desk.css'].replace('#374c59','#CCDDFF').replace('#aab1bb',start)
    +'\n.meta,.sub{background-color:#132439;}'
  const root=await fixture({...examples.color,'desk.css':css,'DESIGN.md':'.meta text color #CCDDFF.'})
  const before=await source(root)
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization({request,root,driverRoot:process.cwd(),synthetic:true})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.deepEqual(await source(root),before)
  assert.equal(result.status,'unchanged')
  const log=JSON.stringify(result)
  if(improve){
    assert.ok(result.acceptance?.passed,log)
    assert.equal(await readFile(join(result.candidate,'desk.css'),'utf8'),css.replace(start,'#ccddff'))
  }else{
    assert.ok(!result.candidate,log)
    assert.ok(result.rounds?.some(r=>r.reasons?.includes('contrast-not-improved')),log)
  }
})
