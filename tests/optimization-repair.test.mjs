import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {request,fixture,source,css} from '../benchmarks/optimization/controls.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'
import {patchDeclaration} from '../skills/designweave/scripts/op-fix.mjs'

test('OP5 | replace one evidenced value without reformatting CSS or touching a nested rule',()=>{
  const t={file:'style.css',selector:'.claims',property:'gap',goal:'8px',values:['2px'],evidence:['source'],observations:[{}]}
  const patch=(text,overrides={})=>patchDeclaration(Buffer.from(text),{...t,...overrides},[]).toString()
  const site='/* .claims{gap:2px} */ @media (max-width:320px){.claims{gap:2px}}\r\n.claims { gap: 2px ; }'
  assert.equal(patch(site),site.replace('gap: 2px','gap: 8px'))
  assert.equal(patch('<style>.claims{gap:2px}</style><main>2px</main>',{file:'index.html'}),'<style>.claims{gap:8px}</style><main>2px</main>')
  assert.throws(()=>patch(site+'.claims{gap:2px}'))
  assert.throws(()=>patch('.claims {gap: 2px!important}'))
  for(const overrides of [{selector:'*'},{property:'display',goal:'none'},{goal:'8px; opacity:0'},{values:['3px']},{evidence:[]}]){
    assert.throws(()=>patch(site,overrides))
  }
})
test('OP5 | preview only changes one declaration on a disposable copy and rechecks actual geometry',async t=>{
  const root=await fixture(),before=await source(root)
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization({root,request:request+'，先預覽',driverRoot:process.cwd(),synthetic:true})
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.equal(result.reason,'preview',JSON.stringify(result))
  assert.deepEqual(result.files,[])
  assert.deepEqual(result.changes,['desk.css'])
  assert.deepEqual(result.acceptance,{passed:true,blockers:[]})
  assert.deepEqual(result.operations,{total:29,verified:29,stable:true})
  const proof=JSON.parse(await readFile(join(result.work,'verification.json')))
  assert.ok(proof.pixels.results.length===10&&proof.pixels.results.every(p=>p.outside===0&&p.inside>0))
  assert.deepEqual(await source(root),before)
  assert.equal(await readFile(join(result.candidate,'desk.css'),'utf8'),css.replace('gap:2px','gap:8px'))
  const record=JSON.parse(await readFile(join(result.work,'rounds','round-1.json')))
  assert.equal(record.goal,true)
  assert.deepEqual(record.violations,[])
  assert.deepEqual(record.reasons,[])
})
