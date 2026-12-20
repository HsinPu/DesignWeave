import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {request,fixture,source,css,html} from '../benchmarks/optimization/controls.mjs'
import {protectStyle} from '../skills/designweave/scripts/op-style.mjs'
import {patchDeclaration} from '../skills/designweave/scripts/op-fix.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'

test('Optimization | line height must respect both measured font size and all original declarations',()=>{
  const site='.note { line-height: 1.6; }\n.note { line-height: .94; }'
  const target={file:'desk.css',property:'line-height',restoreValue:'1.6',goal:'1.6',basis:'site-rule',
    evidence:[{}],selector:'.note',observations:[{fontPx:16,computed:['15.04px']}],values:['0.94']}
  const patch=(css=site,t=target)=>patchDeclaration(Buffer.from(css),t,[]).toString()
  assert.equal(patch(),site.replace('.94','1.6'))
  for(const v of ['1.4','normal','var(--line)','1.6!important'])assert.throws(()=>patch(site.replace('1.6',v)))
  for(const v of ['normal','28px',null])assert.throws(()=>patch(site,{...target,observations:[...target.observations,{fontPx:16,computed:[v]}]}))
  for(const v of ['.93','calc(.94)','0.94!important'])assert.throws(()=>patch(site.replace('.94',v)))
})

test('Optimization | recover the documented rhythm while keeping the next toolbar in place',async t=>{
  const style=css.replace('gap:2px','gap:8px')+'\n.memo{height:64px;line-height:1.6}\n.memo{line-height:.94}'
  const root=await fixture({'index.html':html.replace('<p>Choose a claim for review</p>','<p class="memo">Review trip expenses<br>Keep the receipt attached</p>'),
    'DESIGN.md':'.memo 行高 1.6','desk.css':style})
  const before=await source(root)
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization({request,root,driverRoot:process.cwd(),synthetic:true})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.deepEqual(await source(root),before)
  assert.ok(result.acceptance?.passed,JSON.stringify(result))
  assert.deepEqual(result.changes,['desk.css'])
  assert.equal(await readFile(join(result.candidate,'desk.css'),'utf8'),style.replace('line-height:.94','line-height:1.6'))
})

test('Optimization | a text node or an independent break cannot bypass the style guard',()=>{
  const frame=height=>({point:{id:'p',size:[390,800]},controls:[],headings:[],roles:[],hiddenActions:[],gaps:[],
    nodes:[{key:'a',tag:'p',style:{lineHeight:height},visible:true,bounds:[20,30,160,48],scroll:[160,48,160,48]},
      {key:'b',tag:'br',group:'a',interactive:false,direct:'',style:{lineHeight:height},visible:false,bounds:[125,31,0,17]}]})
  const review=changes=>{
    const a=frame('14px'),b=frame('23px')
    for(const f of [a,b])Object.assign(f.nodes[1],changes)
    return protectStyle([a],[b],[{property:'line-height',observations:[{point:'p',key:'a'}]}]).passed
  }
  assert.ok(review({}))
  for(const changed of [{group:'outer'},{interactive:true},{tag:'span'},{direct:'value'},{bounds:[125,31,2,17]}])assert.equal(review(changed),false)
})
