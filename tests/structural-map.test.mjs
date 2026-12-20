import assert from 'node:assert/strict'
import {test} from 'node:test'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {project} from '../benchmarks/auto/sites.mjs'
import {main} from '../skills/designweave/scripts/auto-redesign.mjs'
import {mapSite,structuralTree,impact} from '../skills/designweave/scripts/sr-map.mjs'
const options={driverRoot:process.cwd()}
test('SR1 | maps a shared component in an import cycle, keeps routes distinct, never evaluates code',async()=>{
  const p=await project({
    'index.html':'<script src="./src/first.tsx"></script>',
    'help.html':'<script src="./src/second.tsx"></script>',
    'src/first.tsx':'import {Row} from "./row"; export const Top=()=> <main><Row /></main>',
    'src/second.tsx':'import {Row} from "./row"; const Second=()=> <Row />',
    'src/row.tsx':'import {Top} from "./first"; throw new Error("never run"); export function Row(item: Job){const [active,pick]=useState(null);return <button key={item.jobId} onClick={()=>pick(item.jobId)}>{item.status}</button>}',
    'tests/backup.test.ts':'throw new Error("test should never run")',
    'DESIGN.md':'Conserve the identity'
  })
  const before=await p.hash(),g=await mapSite(p.root,options)
  assert.deepEqual(g.unknown,[])
  assert.deepEqual(g.entries,['help.html','index.html'])
  assert.deepEqual(impact(g,['src/row.tsx']).routes,['help.html','index.html'])
  const row=g.files.find(f=>f.file==='src/row.tsx')
  assert.deepEqual(row.consumers,['src/first.tsx','src/second.tsx'])
  assert.deepEqual(row.fields,['jobId','key','status'])
  assert.ok(row.facts.some(e=>e.kind==='events'&&e.owner==='Row'&&e.name==='click'))
  assert.ok(row.facts.some(e=>e.kind==='states'&&e.ids?.includes('pick')))
  assert.ok(g.contracts['tests/backup.test.ts'])
  assert.equal(await p.hash(),before)
  assert.equal(g.identity,(await main(['map','--root',p.root,'--parser',options.driverRoot])).identity)
  await writeFile(join(p.root,'DESIGN.md'),'Changed')
  assert.notEqual(g.source,(await mapSite(p.root,options)).source)
})
test('SR1 | dynamic guards, missing sources, syntax, duplicate children and unsupported frames remain visible',async()=>{
  const p=await project({'index.html':'<main><iframe src="https://example.org/frame"></iframe></main>',
    'app.jsx':'const list=[{path:"/records/:id"}]; function Guard(){useSession(); return <Route path="/records/:id" />}',
    'route.js':'import foo from "./unknown.js"; import(variable); const x = ;',
    'other/index.html':'<h1>Also here</h1>','component.vue':'<template>Unread</template>'})
  const g=await mapSite(p.root,options)
  assert.equal(g.routes.filter(x=>x.path==='/records/:id').length,1)
  const reasons=g.unknown.map(i=>i.reason).join()
  for(const rx of [/access/i,/External/,/syntax/,/Missing/,/Dynamic/,/single site/,/adapter/])assert.match(reasons,rx)
  const missing=await mapSite(p.root,{parserRoot:p.root})
  assert.match(JSON.stringify(missing.unknown),/parse5/)
  await assert.rejects(main(['map','--root',p.root,'--request','anything']),/read only/)
})
test('SR1 | markup offsets preserve Unicode and CRLF, imports resolve against documents, secrets stay local',async()=>{
  const p=await project({'index.html':'<!doctype html>\r\n<title>🍵 茶</title><main id="cup"><a href="help.html#tea">Go</a></main><script>fetch("/api?token=SECRET");run.addEventListener("click",go)</script>',
    'help.html':'<h1 id="tea">Tea</h1>'})
  const {graph,docs}=await structuralTree(p.root,p)
  const el=docs.get('index.html').elements.find(e=>e.tag==='main')
  assert.equal(p.files['index.html'].slice(el.start,el.end),'<main id="cup"><a href="help.html#tea">Go</a></main>')
  assert.ok(graph.files.flatMap(f=>f.facts).some(x=>x.handler==='go'))
  assert.doesNotMatch(JSON.stringify(graph),/SECRET|\/api|token=/)
  assert.deepEqual(graph.unknown,[])
  assert.deepEqual((await mapSite((await project('react')).root,options)).unknown,[])
})
