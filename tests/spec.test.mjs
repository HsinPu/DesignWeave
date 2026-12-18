import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {digest,emptySpec,gaps,parse,validateSpec} from '../skills/designweave/scripts/spec-model.mjs'
import {coreFiles,esc,matrix,requirements,shell} from '../skills/designweave/scripts/spec-view.mjs'

const samples=parse(await readFile('skills/designweave/assets/spec-examples.json'))
const sample=()=>structuredClone(samples.find(s=>s.layout==='SP-07'))
async function temp(t){
  const root=await mkdtemp(join(tmpdir(),'dw-spec-'))
  t.after(()=>rm(root,{force:true,recursive:true}))
  return root
}
test('spec identities survive reorder, with explicit many-to-many coverage and no authored result',()=>{
  assert.equal(emptySpec().layout,'SP-07')
  const s=validateSpec(sample())
  assert.deepEqual(gaps(s),[])
  const ids=s.requirements.map(r=>r.id)
  s.requirements.reverse()
  assert.deepEqual(validateSpec(s).requirements.map(r=>r.id),ids.reverse())
  assert.equal(digest({x:s,y:1}),digest({y:1,x:s}))
  s.acceptance.shift()
  assert.deepEqual(gaps(s),['FR-02'])
  for(const change of [
    d=>d.requirements.push(d.requirements[0]),
    d=>d.acceptance[0].requirements=['FR-99'],
    d=>d.acceptance[0].status='passed',
    d=>d.acceptance[1].id=d.requirements[0].id,
    d=>d.acceptance[0].requirements=[],
    d=>d.requirements[0].region=100,
    d=>d.requirements[0].id='../a',
    d=>d.version='0x',
    d=>d.layout='SP-00',
    d=>d.schemaVersion=2
  ]){
    const bad=sample()
    change(bad)
    assert.throws(()=>validateSpec(bad))
  }
  assert.throws(()=>parse(Buffer.from('{"id":"a","\\u0069d":"b"}')))
  assert.match(esc('<script>"&'),/^&lt;script&gt;&quot;&amp;$/)
})
test('offline acceptance matrix filters details, deep links to rules and restores the screen after print',async t=>{
  const root=await temp(t)
  const s=sample()
  s.acceptance[0].given='<img src="https://invalid.test/x" onerror="alert(1)">'
  const files=coreFiles(s)
  for(const [key,content] of Object.entries({acceptance:matrix(s),requirements:requirements(s)}))
    files[key+'.html']=shell({s,key,content})
  for(const [name,body] of Object.entries(files)){
    await mkdir(join(root,dirname(name)),{recursive:true})
    await writeFile(join(root,name),body)
  }
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const p=await browser.newPage({offline:true})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(join(root,'acceptance.html')).href+'#AC-01')
  assert.equal(await p.locator('img').count(),0)
  assert.ok(await p.locator('#AC-01[open]').count())
  assert.equal(await p.locator('.pending').count(),12)
  await p.locator('input').fill('jobs-khh-02')
  assert.equal(await p.locator('details:visible').count(),1)
  await p.click('[data-expand]')
  assert.ok(await p.locator('#AC-02[open]').count())
  await p.pdf({format:'A4'})
  assert.equal(await p.locator('details:visible').count(),1)
  await p.selectOption('select','passed')
  await p.click('[data-clear]')
  assert.equal(await p.locator('details:visible').count(),12)
  assert.equal(await p.locator('#AC-02 a').count(),3)
  await p.locator('#AC-02 a[href$="#FR-01"]').click()
  await p.waitForURL('**/requirements.html#FR-01')
  await p.locator('#FR-01 a[href$="#AC-01"]').click()
  await p.waitForSelector('#AC-01[open]')
  await p.click('[data-theme-switch]')
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark')
  for(const width of [320,390,680,681,881,1440]){
    await p.setViewportSize({width,height:860})
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width))
  }
  assert.deepEqual(errors,[])
})
