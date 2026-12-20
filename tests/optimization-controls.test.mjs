import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,rm} from 'node:fs/promises'
import {fixture,request,source} from '../benchmarks/optimization/controls.mjs'
import {examples} from '../benchmarks/optimization/examples.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'
import {protectStyle} from '../skills/designweave/scripts/op-style.mjs'

for(const [id,expected] of [
  ['color','color:#374c59'],['token','gap:var(--space-2)'],['focus','outline:3px solid'],['wrap','white-space:normal'],
  ['brand',null],['dense',null],['relaxed',null],['missing',null]
])test('OP9 | real browser control · '+id,async t=>{
  const root=await fixture(examples[id]),before=await source(root)
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization({root,request,driverRoot:process.cwd(),synthetic:true})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.equal(result.status,'unchanged')
  assert.deepEqual(await source(root),before)
  assert.ok(result.report&&result.operations?.stable,JSON.stringify(result))
  if(expected){
    assert.ok(result.acceptance?.passed,JSON.stringify(result))
    assert.ok((await readFile(join(result.candidate,'desk.css'),'utf8')).includes(expected))
    if(id==='focus'){
      const proof=JSON.parse(await readFile(join(result.work,'verification.json')))
      assert.equal(proof.pixels.results.filter(p=>p.state==='focus'&&p.inside>0&&p.outside===0).length,10)
      assert.match(await readFile(result.report,'utf8'),/鍵盤焦點/)
    }
  }else if(id==='missing'){
    assert.ok(!result.acceptance?.passed&&result.missing.some(m=>m.includes('accountant')))
  }else{
    assert.ok(!result.candidate)
    assert.equal(result.reason,id==='brand'?'review':'no-fix-needed')
  }
})
test('OP9 | an actual currentColor border remains protected when adjusting text',()=>{
  const frame={point:{id:'p'},controls:[],headings:[],roles:[],hiddenActions:[],gaps:[],
    nodes:[{key:'caption',style:{color:'gray',borderColor:'gray',borderWidth:'0px',outlineColor:'gray',
      outlineWidth:'3px',outlineStyle:'none'},visible:true,bounds:[0,0,100,20],scroll:[100,20,100,20]}]}
  const updated=structuredClone(frame)
  const target={property:'color',observations:[{point:'p',key:'caption'}]}
  Object.assign(updated.nodes[0].style,{color:'green',borderColor:'green',outlineColor:'green'})
  assert.equal(protectStyle([frame],[updated],[target]).passed,true)
  for(const f of [frame,updated])f.nodes[0].style.borderWidth='1px'
  assert.ok(protectStyle([frame],[updated],[target]).violations.some(x=>x.reason==='protected-borderColor'))
})
