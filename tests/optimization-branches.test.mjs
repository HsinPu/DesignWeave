import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rm} from 'node:fs/promises'
import {request,fixture,css,html} from '../benchmarks/optimization/controls.mjs'
import {openOptimization,discover} from '../skills/designweave/scripts/op-scope.mjs'
import {replayOperations,compareOperations} from '../skills/designweave/scripts/op-replay.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'

// Public development control. A museum booking changes only after a confirmed dialog.
const controls='<fieldset><legend>Language</legend><label><input name="lang" type="radio" value="fr" checked>French</label><label><input name="lang" type="radio" value="en">English</label></fieldset>'
const modal='<dialog aria-label="Museum entry"><h2>Reserve entry</h2><button id="leave">Cancel</button><button id="go">Confirm</button></dialog>'
const markup=html.replace('Travel desk</h1>','Gallery tours</h1>'+controls).replace('Choose a claim for review','Pick a tour').replace('</main>',modal+'</main>')
const script=String.raw`
const box=document.querySelector('dialog'),notice=document.getElementById('notice')
let current
for(const b of document.querySelectorAll('.claims button'))b.addEventListener('click',()=>{
  current=b.dataset.id
  box.showModal()
})
document.querySelector('#leave').onclick=()=>{ box.close() }
document.querySelector('#go').onclick=()=>{
  localStorage.setItem('tour',current)
  document.dispatchEvent(new CustomEvent('booked',{detail:{id:current}}))
  notice.textContent='Chosen '+current
  box.close()
}
notice.textContent=localStorage.getItem('tour')||'Pick a time'
`
const theme=css+'\nfieldset{margin-bottom:16px}label{padding:8px}input{min-width:28px;min-height:28px;vertical-align:middle}input:focus-visible{outline:2px solid #374c59}dialog button+button{margin-left:12px}'
const files={'index.html':markup,'desk.js':script,'desk.css':theme}

test('Optimization | reach native radio peers and test cancel and confirm from fresh identical contexts',async t=>{
  const root=await fixture(files),opts={root,request,synthetic:true,driverRoot:process.cwd()},ctx=await openOptimization(opts)
  t.after(async()=>{await dispose(ctx);for(const p of [root,ctx.work])await rm(p,{recursive:true,force:true})})
  await discover(ctx,opts)
  const run=async code=>{
    const assets=new Map(ctx.original.assets)
    assets.set('desk.js',Buffer.from(code))
    return replayOperations(ctx,{assets},undefined,ctx.frames.slice(0,1))
  }
  const base=await run(script)
  assert.deepEqual(base.tests.filter(r=>!r.proof),[])
  assert.equal(base.tests.filter(r=>r.branch==='confirm').length,6)
  assert.equal(base.tests.filter(r=>r.branch==='cancel').length,6)
  assert.equal(base.tests.filter(r=>r.branch==='escape'&&r.method==='keyboard').length,2)
  assert.equal(base.tests.filter(r=>r.method==='keyboard'&&!r.branch).length,2)
  assert.ok(compareOperations(base,await run(script)).passed)
  for(const bad of [
    script+";box.addEventListener('cancel',()=>localStorage.setItem('tour',current))",
    script+";box.addEventListener('cancel',e=>e.preventDefault())",
    script+";localStorage.removeItem('tour')",
    script.replace('box.close() }',"notice.textContent='Booked';box.close() }"),
    script.replace("setItem('tour',current)","setItem('tour','A-41')"),
    script.replace('box.close() }',"document.dispatchEvent(new CustomEvent('booked',{detail:{id:current}}));box.close() }"),
    script.replace("notice.textContent='Chosen '","document.dispatchEvent(new CustomEvent('booked',{detail:{id:current,extra:true}}));notice.textContent='Chosen '"),
    script.replace('id:current',"id:'A-41'"),
    script.replace('box.close() }',"localStorage.setItem('tour',current);box.close() }"),
    script.replace('box.close() }',"box.close();document.querySelector('#first').focus() }"),
    script+";document.addEventListener('keydown',e=>{if(e.key==='ArrowRight')e.preventDefault()})"
  ])assert.equal(compareOperations(base,await run(bad)).passed,false)
})
test('Optimization | preserve accessibility checks for a grouped control and the full dialog replay after repair',async t=>{
  const root=await fixture(files)
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization({root,request,synthetic:true,driverRoot:process.cwd()})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.ok(result.acceptance?.passed,JSON.stringify(result))
  assert.deepEqual(result.changes,['desk.css'])
  assert.equal(result.operations.total,result.operations.verified)
})
