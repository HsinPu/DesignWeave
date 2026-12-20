import {test} from 'node:test'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
import {readFile,rm} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fixture,request,css,sha} from '../benchmarks/optimization/controls.mjs'
import {runOptimization} from '../skills/designweave/scripts/op-run.mjs'

const input=css.replace('gap:2px','gap:8px')+'\n.claims{gap:2px}'
const fixed=input.replace('gap:2px','gap:8px')
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Pickup</title></head><body><div id="store"></div><script type="module" src="kiosk.tsx"></script></body></html>'
const component=`import {createRoot} from 'react-dom/client'
import {useState} from 'react'
import './desk.css'
function Pickup(){
  const [window,setWindow]=useState<string>('Choose a slot')
  return <main>
    <h1>Parcel pickup</h1>
    <div className="claims">
      <button data-id="East" onClick={()=>setWindow('East counter')}>East · 10:00</button>
      <button data-id="West" onClick={()=>setWindow('West counter')}>West · 10:00</button>
    </div>
    <p role="status">{window}</p>
  </main>
}
createRoot(document.getElementById('store')!).render(<Pickup/>)
`
test('Optimization | a local TSX preview uses the trusted host and verifies the actual stylesheet',async t=>{
  const root=await fixture({'index.html':html,'kiosk.tsx':component,'desk.js':null,'desk.css':input,
    'package.json':JSON.stringify({scripts:{typecheck:'do-not-execute'}})})
  const runs=[]
  const verify=async p=>{
    assert.notEqual(resolve(p.root),resolve(root))
    assert.deepEqual(p.tasks,['typecheck'])
    assert.deepEqual(p.tests,[])
    assert.equal(await readFile(join(p.root,'desk.css'),'utf8'),p.phase==='original'?input:fixed)
    // A trusted host runs this fixed, local compiler. Never evaluate package scripts from the site.
    await promisify(execFile)(process.execPath,[resolve('node_modules/typescript/bin/tsc'),
      '--ignoreConfig','--noEmit','--strict','--target','es2022','--module','esnext','--moduleResolution','bundler',
      '--typeRoots',resolve('node_modules/@types'),'--jsx','react-jsx','--types','react,react-dom','--skipLibCheck',
      '--noUncheckedSideEffectImports','false',join(p.root,'kiosk.tsx')],{windowsHide:true,timeout:30000})
    runs.push({source:p.source,phase:p.phase})
    return {phase:p.phase,source:p.source,results:[{kind:'task',name:'typecheck',exitCode:0}]}
  }
  const opts={request,root,driverRoot:process.cwd(),toolchain:resolve('benchmarks/react'),synthetic:true,checks:verify}
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await runOptimization(opts)
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.equal(result.status,'unchanged')
  assert.deepEqual(result.files,[])
  assert.equal(await readFile(join(root,'kiosk.tsx'),'utf8'),component)
  assert.equal(await readFile(join(root,'desk.css'),'utf8'),input)
  assert.ok(result.acceptance?.passed,JSON.stringify(result))
  assert.deepEqual(result.changes,['desk.css'])
  const candidate=await readFile(join(result.candidate,'desk.css'))
  assert.equal(candidate.toString(),fixed)
  assert.deepEqual(result.project,{original:true,preview:true})
  assert.deepEqual(runs.map(r=>r.phase),['original','preview'])
  assert.notEqual(runs[0].source,runs[1].source)
  for(const entry of runs){
    const receipt=JSON.parse(await readFile(join(result.work,'project-'+entry.phase+'.json')))
    assert.equal(receipt.source,entry.source)
    assert.deepEqual(receipt.results,[{kind:'task',name:'typecheck',exitCode:0}])
  }
  assert.equal(sha(candidate),sha(await readFile(join(result.candidate,'dist','desk.css'))))
  assert.equal(result.operations.total,29)
  assert.equal(result.operations.verified,29)
})
