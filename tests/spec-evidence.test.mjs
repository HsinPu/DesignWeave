import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,readFile,rm,readdir} from 'node:fs/promises'
import {join,relative,dirname,sep} from 'node:path'
import {tmpdir} from 'node:os'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {main} from '../skills/designweave/scripts/spec.mjs'
import {run} from '../skills/designweave/scripts/check.mjs'
import {readJSON} from '../skills/designweave/scripts/spec-io.mjs'
import {emptySpec,json} from '../skills/designweave/scripts/spec-model.mjs'
import {createProject} from '../skills/designweave/scripts/spec-project.mjs'

const cli=promisify(execFile),cmd='skills/designweave/scripts/spec.mjs'
async function setup(t){
  const temp=await mkdtemp(join(tmpdir(),'dw-proof-'))
  t.after(()=>rm(temp,{force:true,recursive:true}))
  const dir=join(temp,'spec')
  return {dir,temp,output:join(dir,'data/acceptance.json'),source:join(dir,'data/spec.json'),plan:join(temp,'plan.json')}
}

test('record a real two-size Beacon replay, open the proof, reject damaged files and detach without deleting',async t=>{
  const {dir,temp,output,source}=await setup(t),plan='examples/beacon/check.json'
  await main(['create','tests/fixtures/spec-beacon.json',dir])
  const check=()=>main(['check',dir,'--plan',plan])
  await assert.rejects(check(),/No recorded/)
  const result=await main(['verify',dir,plan])
  assert.equal(result.status,'passed')
  assert.equal((await check()).record.status,'passed')
  const [{status,result:proof}]=await readJSON(output)
  assert.equal(status,'passed')
  assert.deepEqual(proof.rows.map(r=>r.size),[[390,844],[1440,900]])
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const p=await browser.newPage({offline:true,viewport:{width:320,height:740}})
  await p.goto(pathToFileURL(join(dir,'acceptance.html')).href+'#AC-01')
  await p.locator('#AC-01 .proof').waitFor({state:'visible',timeout:4000})
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320)
  const links=await p.locator('.proof a').evaluateAll(nodes=>nodes.map(n=>n.href))
  assert.equal(links.length,6)
  for(const url of links.slice(0,4)){
    await p.goto(url)
    assert.ok(await p.locator('img').evaluate(img=>img.naturalWidth>0))
  }
  const changed=join(temp,'other.json')
  await writeFile(changed,json({...await readJSON(plan),timeoutMs:3300}))
  await assert.rejects(main(['check',dir,'--plan',changed]),/Stale/)
  await writeFile(source,json({...await readJSON(source),title:'新的需求'}))
  assert.equal((await main(['build',dir])).record.status,'stale')
  assert.equal((await readJSON(output))[0].status,'stale')
  await assert.rejects(check(),/Stale/)
  const path=dirname(result.report)
  for(const [name,reason] of [['run.json',/Changed evidence/],['report.json',/Changed evidence/],[proof.rows[1].after,/Damaged screenshot/]]){
    const file=join(path,name),before=await readFile(file)
    await writeFile(file,'tampered')
    await assert.rejects(main(['check',dir]),reason)
    await writeFile(file,before)
  }
  await rm(join(path,proof.rows[1].before))
  await assert.rejects(main(['check',dir]),/Missing/)
  await main(['build',dir,'--detach-evidence'])
  assert.equal((await readJSON(output))[0].status,'pending')
  assert.equal((await readJSON(result.report)).status,'passed')
  assert.ok((await main(['check',dir])).consistent)
})

test('mapped pass, one failed width, missing resource, pending and excluded are distinct. Fresh executions preserve prior runs',async t=>{
  const {dir,temp,output,plan}=await setup(t)
  await mkdir('.artifacts',{recursive:true})
  const root=await mkdtemp(join('.artifacts','spec-render-'))
  t.after(()=>rm(root,{force:true,recursive:true}))
  const site=relative(process.cwd(),root).split(sep).join('/')
  const files=[site+'/index.html',site+'/missing.html']
  await writeFile(files[0],'<button>OK</button><span></span><script>document.querySelector("span").textContent=innerWidth<600?"small":"big"</script>')
  await writeFile(files[1],'<button>OK</button><img src="missing.png">')
  const names=['ok','failed','unverified']
  const s=emptySpec()
  s.requirements.push({id:'FR-1',priority:'P0',title:'sizes',rule:'test'})
  s.acceptance=[...names,null,null].map((name,i)=>({id:'AC-'+i,given:'start',when:'open',then:'visible',requirements:['FR-1'],
    ...(name?{test:name}:i===4?{notApplicable:'Not available here'}:{})}))
  await createProject(dir,s)
  const data={files,sizes:[[390,640],[900,720]],timeoutMs:800,cases:names.map((id,i)=>({id,path:files[+(i===2)],see:['button'],
    steps:[i===1?['text','span','big']:['text','button','OK']]}))}
  await writeFile(plan,json({...data,cases:data.cases.slice(0,1)}))
  await assert.rejects(main(['verify',dir,plan]),/Missing test/)
  await writeFile(plan,json(data))
  const execute=()=>cli(process.execPath,[cmd,'verify',dir,plan],{windowsHide:true})
  await assert.rejects(execute(),e=>e.code===2&&JSON.parse(e.stdout).status==='unverified')
  const rows=await readJSON(output)
  assert.deepEqual(rows.map(r=>r.status),['passed','failed','unverified','pending','excluded'])
  assert.deepEqual(rows[1].result.rows.map(r=>r.status),['failed','passed'])
  assert.ok((await main(['check',dir,'--plan',plan])).consistent)
  await writeFile(files[1],'<button>OK</button>')
  await assert.rejects(main(['check',dir,'--plan',plan]),/Stale test file/)
  await assert.rejects(execute(),e=>e.code===1&&JSON.parse(e.stdout).status==='failed')
  assert.equal((await readdir(join(dir,'evidence'))).length,2)
  data.cases[0].protect=true
  await writeFile(plan,json(data))
  await assert.rejects(main(['verify',dir,plan]),/require a baseline/)
  const baseline=join(temp,'baseline')
  await run(data,{out:baseline,mode:'capture'})
  const replay=await main(['verify',dir,plan,'--baseline',baseline])
  assert.equal(replay.status,'failed')
  assert.equal((await readJSON(output))[0].status,'passed')
})

test('samples cannot pass, unknown inputs do not run, and a missing project dependency is unverified',async t=>{
  const {dir,temp,output,plan}=await setup(t)
  const sample=join(temp,'example')
  await main(['example','SP-07',sample])
  await assert.rejects(main(['verify',sample,plan]),/illustrative/)
  await main(['create','tests/fixtures/spec-beacon.json',dir])
  const data=await readJSON('examples/beacon/check.json')
  data.files=['absent.html']
  data.cases[0].path='absent.html'
  await writeFile(plan,json(data))
  assert.equal((await main(['verify',dir,plan])).status,'unverified')
  assert.equal((await readJSON(output))[0].status,'unverified')
  assert.equal((await main(['check',dir])).record.status,'unverified')
  const marker=join(dir,'data/build.json')
  const state=await readJSON(marker)
  state.proof.id='../wrong'
  await writeFile(marker,json(state))
  await assert.rejects(main(['check',dir]),/Invalid evidence ID/)
})
