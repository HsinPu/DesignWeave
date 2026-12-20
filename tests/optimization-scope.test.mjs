import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {fixture,source,css,html,request} from '../benchmarks/optimization/controls.mjs'
import {main} from '../skills/designweave/scripts/auto-optimize.mjs'
import {inspectSite} from '../skills/designweave/scripts/op-scope.mjs'
const driverRoot=process.cwd()

test('OP2 | map shared CSS, both routes, forms, responsive breakpoints and role gaps',async t=>{
  const root=await fixture({'desk.css':css+'@media (max-width:600px){h1{font-size:22px}}',
    'DESIGN.md':'Roles: reviewer, reader',
    'list.html':html.replace('Travel desk</h1>','List</h1><input aria-label="Filter" type="search">').replace('<main>','<main data-role="reviewer">')})
  const before=await source(root)
  t.after(()=>rm(root,{recursive:true,force:true}))
  const result=await main(['map','--root',root,'--driver',driverRoot,'--synthetic','--request',request])
  t.after(()=>rm(result.work,{recursive:true,force:true}))
  assert.equal(result.status,'observed',JSON.stringify(result.missing))
  assert.deepEqual(result.routes,['index.html','list.html'])
  assert.deepEqual(result.consumers,[{file:'desk.css',routes:result.routes}])
  assert.equal(result.controls.filter(c=>c.type==='search').length,8)
  assert.ok(result.missing.includes('unverified-role:reader'))
  assert.equal(JSON.parse(await readFile(join(result.work,'inventory.json'))).points.length,16)
  assert.deepEqual(await source(root),before)
})
test('OP2 | do not run without synthetic data or treat a shadow tree as covered',async t=>{
  const root=await fixture({'desk.js':`document.body.appendChild(document.createElement('div')).attachShadow({mode:'open'}).innerHTML='<button>Launch</button>'`})
  t.after(()=>rm(root,{recursive:true,force:true}))
  const a=await inspectSite({root,request,driverRoot})
  t.after(()=>rm(a.work,{recursive:true,force:true}))
  assert.deepEqual(a.controls,[])
  assert.ok(a.missing.includes('confirm-synthetic-data'))
  const b=await inspectSite({root,request,driverRoot,synthetic:true})
  t.after(()=>rm(b.work,{recursive:true,force:true}))
  assert.ok(b.controls?.find(c=>c.name==='Launch'),JSON.stringify(b.missing))
  assert.ok(b.missing.some(g=>g.includes('shadow-needs-replay')))
  assert.equal((await inspectSite({root,request:'請規劃'+request})).status,'not-started')
})
