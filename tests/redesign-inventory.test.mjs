import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,link,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fixture,brief} from './redesign-helper.mjs'
import {inventory,openRun} from '../skills/designweave/scripts/redesign-inventory.mjs'

test('inventory connects callers, tracks dynamic routes and separates unvisited and observed role branches',async t=>{
  const {root,run,work,put}=await fixture(t)
  await put('package.json',{dependencies:{react:'19',unrelated:'private'}})
  await put('DESIGN.md','do not repeat this')
  await put('site/ui.css',':root{--fg:#777} [data-page="account"]{display:none}')
  await put('site/shell.js',`document.querySelector('[data-page="home"]')`)
  await put('site/Header.jsx',"import './ui.css'; export function Header(){return <h1>Header</h1>}")
  await put('site/Routes.jsx',"import Header from './Header'; function Routes(){return <ProtectedRoute path=\"/staff/:id\"><Header/></ProtectedRoute>}")
  await put('site/index.html','<main data-page="signed-out"><button>Sign in</button></main><section hidden data-page="team"></section>')
  await put('node_modules/demo/app.js','const secret="SHOULD_NOT_READ"')
  await put('.env','password')
  await put('private.js','return "secret"')
  await link(join(root,'private.js'),join(root,'other.js'))
  const scan=await run('inventory')
  assert.deepEqual(scan.frameworks,['react'])
  assert.deepEqual(scan.rules,['DESIGN.md'])
  assert.ok(scan.routes.some(r=>r.kind==='dynamic'&&r.path==='/staff/:id'))
  assert.deepEqual(scan.routes.filter(r=>r.path.includes('#')).map(r=>r.path),
    ['site/index.html#signed-out','site/index.html#team'])
  assert.ok(scan.unknown.some(x=>x.file==='site/Routes.jsx'))
  assert.equal(scan.files.length,5)
  assert.doesNotMatch(JSON.stringify(scan),/secret|SHOULD_NOT_READ|password|do not repeat this/)
  const probe={files:['site/index.html'],sizes:[[390,844]],entries:[
    {id:'entry',role:'guest',path:'site/index.html',see:['button']},
    {id:'locked',role:'guest',path:'site/index.html',fragment:'team',see:['section']}]}
  await put('probe.json',probe)
  const before=await readdir(root)
  const {runtime}=await run('inventory','probe.json')
  assert.deepEqual(runtime.observations.map(r=>[r.status,r.pages,r.controls]),[
    ['passed',['signed-out'],1],['failed',['signed-out'],1]])
  assert.deepEqual(await readdir(root),before)
  const rec=await run('init',work,'brief.json')
  assert.deepEqual(rec.affected,['site/Header.jsx','site/Routes.jsx','site/ui.css'])
  assert.equal((await openRun(work,root)).run.id,rec.id)
  await assert.rejects(run('init',work,'brief.json'),/fresh/)
  await put('.artifacts/redesign/brief.json',{...brief,files:['other.css']})
  await assert.rejects(openRun(work,root),/changed/)
})
test('embedded clipping styles do not obscure unknown routes, guards or imports',async t=>{
  const {root,put}=await fixture(t)
  await put('index.html','<main data-page="home"></main>')
  await put('site.js','const css=".icon{clip-path:polygon(0 0,0 1px,1px 0)}"')
  await put('theme.css','h1{CLIP-PATH : inset(2px)}')
  assert.deepEqual((await inventory(root)).unknown,[])
  await put('route.js','const config={path:base}')
  await put('entry.js','const css="clip-path:none"; import(moduleName)')
  await put('page.jsx','const page=<Route path={resolvePath()}/>')
  await put('guard.js','function requiresAuth(){}')
  const scan=await inventory(root)
  assert.deepEqual(scan.unknown.filter(u=>u.reason==='runtime route or import').map(u=>u.file).sort(),
    ['entry.js','page.jsx','route.js'])
  assert.ok(scan.unknown.some(u=>u.file==='guard.js'&&u.reason==='conditional access or feature switch'))
})
test('all four original Beacon entries are reachable directly at two sizes',async t=>{
  const {put,run}=await fixture(t)
  const {files,sizes}=JSON.parse(await readFile('examples/beacon/check.json','utf8'))
  for(const file of files)await put(file,await readFile(file))
  const pages=['home','node','alerts','rules']
  await put('probe.json',{files,sizes,entries:pages.map(id=>({id,path:files[0],fragment:id,
    role:'operator',ready:'[data-page="'+id+'"]',see:['[data-page="'+id+'"]']}))})
  const scan=await run('inventory','probe.json')
  assert.deepEqual(scan.unknown,[])
  assert.deepEqual(scan.routes.map(r=>r.path),pages.map(id=>files[0]+'#'+id).sort())
  assert.equal(scan.runtime.observations.length,8)
  for(const row of scan.runtime.observations){
    assert.equal(row.status,'passed')
    assert.deepEqual(row.pages,[row.id])
  }
})
test('read-only requests cannot initialize runs and missing paths fail before output creation',async t=>{
  const {root,run,work,put}=await fixture(t)
  await assert.rejects(run('init',work,'brief.json'))
  await put('brief.json',{mode:'audit',id:'check',goal:'Read only',schemaVersion:1})
  await assert.rejects(run('init',work,'brief.json'),/audit guide/)
  assert.deepEqual(await readdir(root),['brief.json'])
  assert.equal((await inventory(root)).files.length,0)
})
