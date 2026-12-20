import {test} from 'node:test'
import {measureHiddenFocus} from '../skills/designweave/scripts/op-verify.mjs'
import {sha} from '../skills/designweave/scripts/spec-model.mjs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,rm} from 'node:fs/promises'
import {fixture,request,css,source} from '../benchmarks/optimization/controls.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'
import {patchDeclaration} from '../skills/designweave/scripts/op-fix.mjs'
import {verifyStates} from '../skills/designweave/scripts/op-states.mjs'

const selector='button:focus-visible',ring={color:'rgb(145, 73, 0)',width:'3px'}
const original=css.replace('gap:2px','gap:8px')+'\nbutton:focus-visible{outline:none}'
const corrected=original.replace('outline:none','outline:3px solid #914900')
const job={focus:true,file:'desk.css',selector,property:'outline-width',basis:'site-rule',
  observations:[{point:'p',key:'button'}],evidence:[{value:'3px'}],goal:'3px',restoreRing:ring,values:['none']}
test('Optimization | reuse an exact prior outline, never guess colors or resolve multiple overrides',()=>{
  assert.equal(patchDeclaration(Buffer.from(original),job,[]).toString(),corrected)
  for(const text of [original.replace('#914900','#553211'),original.replace('3px solid','2px solid'),
    original.replace('outline:none','outline:none!important'),original+'button:focus-visible{outline:none}',
    original.replace('3px solid #914900','var(--ring)'),original.replace('outline:none','outline:transparent')])
    assert.throws(()=>patchDeclaration(Buffer.from(text),job,[]))
  const frame=(outlineStyle,outlineColor,outlineWidth='3px')=>({point:{id:'p'},focus:{
    button:{style:{outlineStyle,outlineColor,outlineWidth},position:[0,0]}}})
  const check=after=>{
    const issues=[]
    verifyStates(frame('none','rgb(0, 0, 0)'),after,[job],(_,k,v)=>issues.push(v))
    return issues
  }
  assert.deepEqual(check(frame('solid',ring.color)),[])
  for(const wrong of [frame('solid','red'),frame('solid',ring.color,'4px'),frame('none',ring.color)])
    assert.ok(check(wrong).includes('focus-restore'))
})
test('Optimization | a local focus reset recovers only the approved earlier appearance',async t=>{
  const root=await fixture({'desk.css':original,'DESIGN.md':'Buttons use a 3px keyboard focus ring.'})
  const before=await source(root)
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization({root,request,synthetic:true,driverRoot:process.cwd()})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.equal(result.status,'unchanged')
  assert.deepEqual(await source(root),before)
  assert.ok(result.acceptance?.passed,JSON.stringify(result))
  assert.equal(await readFile(join(result.candidate,'desk.css'),'utf8'),corrected)
  const proof=JSON.parse(await readFile(join(result.work,'verification.json')))
  assert.equal(proof.pixels.results.filter(r=>r.state==='focus'&&r.inside>0&&r.outside===0).length,10)
  assert.equal(proof.behavior.total,29)
  assert.equal(proof.focusDefects.length,10)
  assert.match(await readFile(result.report,'utf8'),/原站焦點未顯示/)
})
test('Optimization | only a fully matched unchanged idle image can confirm a missing ring',()=>{
  const image=Buffer.from('idle-image'),point={id:'p',case:'c',size:[320,800],theme:'light',role:'visitor',stress:'normal'}
  const idle={sha:sha(image),width:320,height:800,kind:'full'}
  const issue={rule:'A11Y-01',status:'unverified',target:'button',why:'inspect-custom-focus'}
  const original={run:{plan:{},records:[{point,images:[idle],gaps:[],rows:[issue]}]},
    decision:{coverage:0,cells:[{point:'p',rule:issue.rule,status:'unverified',reason:issue.why}],missing:[]}}
  const focus={position:[0,0],style:{outlineStyle:'none'},sha:idle.sha,image}
  const frames=[{point,focus:{button:focus}}]
  const pixels={passed:true,results:[{...point,key:'button',state:'focus',before:idle.sha,inside:20,outside:0}]}
  const measure=()=>measureHiddenFocus(original,frames,[job],pixels)
  const result=measure()
  assert.equal(result.baseline.cells[0].status,'failed')
  assert.equal(result.baseline.counts.passed,0)
  assert.equal(original.decision.cells[0].status,'unverified')
  for(const [target,delta] of [[focus,{position:[1,0]}],[focus,{clipped:true}],[focus,{image:Buffer.from('different')}],
    [issue,{why:'keyboard-unreached'}],[point,{role:'staff'}],[idle,{height:1200}],[pixels,{passed:false}],
    [pixels.results[0],{inside:0}],[pixels.results[0],{outside:1}]]){
    const prior={...target}
    Object.assign(target,delta)
    assert.equal(measure().defects.length,0,JSON.stringify(delta))
    for(const k of Object.keys(delta))if(!Object.hasOwn(prior,k))delete target[k]
    Object.assign(target,prior)
  }
})
