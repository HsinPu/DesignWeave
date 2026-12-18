import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {mkdtemp,writeFile,readFile,rm,readdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {main} from '../skills/designweave/scripts/spec.mjs'
import {readJSON} from '../skills/designweave/scripts/spec-io.mjs'
import {portableIndex} from '../skills/designweave/scripts/colors.mjs'
import {resolveEntry} from '../skills/designweave/scripts/color-query.mjs'
async function temp(t){
  const root=await mkdtemp(join(tmpdir(),'dw-spec-context-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  return root
}
test('case pins resolve to exact states and never imply passing checks',async t=>{
  const root=await temp(t),dir=join(root,'spec')
  for(const [arg,value,msg] of [['--palette','fake',/palette/],['--case','fake:start',/case/],
    ['--case','beacon:missing',/state/],['--case','beacon',/CASE:STATE/]])
    await assert.rejects(main(['init',dir,arg,value]),msg)
  await assert.rejects(main(['init',dir,'--case','beacon:start','--case','beacon:start']),/Duplicate/)
  assert.deepEqual(await readdir(root),[])
  await main(['init',dir,'--case','beacon:start','--case','beacon:host-ack','--palette','deep-tide','--theme','dark'])
  const source=join(dir,'data/spec.json'),screen=join(dir,'interfaces.html')
  const s=await readJSON(source),html=await readFile(screen,'utf8')
  assert.deepEqual(s.references.map(r=>r.state),['start','host-ack'])
  assert.equal(s.palette.id,'deep-tide')
  assert.match(html,/不適用情境/)
  assert.match(html,/host-ack/)
  assert.deepEqual(await readJSON(join(dir,'data/acceptance.json')),[])
  for(const field of ['references','palette']){
    const bad=structuredClone(s)
    const pin=field==='references'?bad.references[0]:bad.palette
    pin.version='99.0.1'
    await writeFile(source,JSON.stringify(bad))
    await assert.rejects(main(['build',dir]),/Version mismatch/)
    assert.equal(await readFile(screen,'utf8'),html)
  }
})
test('SP-07 uses both palette modes and matching swatches on screen, neutral paper for print',async t=>{
  const root=await temp(t),dir=join(root,'spec')
  const {index}=await main(['example','SP-07',dir])
  const keys=resolveEntry((await portableIndex()).entries.find(r=>r.id==='deep-tide'))
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const p=await browser.newPage({offline:true,viewport:{width:320,height:800}})
  await p.goto(pathToFileURL(index).href)
  assert.equal(await p.locator('[data-count]').innerText(),'顯示 12 / 12 筆')
  await p.fill('[data-filter] input','no-such-condition')
  assert.equal(await p.locator('[data-count]').innerText(),'顯示 0 / 12 筆')
  assert.ok(await p.getByText('Beacon・多機監控牆').isVisible())
  await p.click('[data-clear]')
  for(const mode of ['light','dark']){
    const bg=keys[mode]['surface.page']
    const actual=await p.evaluate(()=>({
      color:getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),
      overflow:document.documentElement.scrollWidth>innerWidth,
      sample:document.querySelector('.theme-note:not([hidden]).'+document.documentElement.dataset.theme+' .swatch.bg code').textContent
    }))
    assert.deepEqual(actual,{color:bg,overflow:false,sample:bg})
    assert.equal(await p.locator('.theme-note:visible').count(),1)
    assert.ok(await p.locator('.theme-note.'+mode).isVisible())
    assert.equal(await p.locator('[data-result="pending"]').count(),12)
    await p.click('[data-theme-switch]')
  }
  await p.click('[data-theme-switch]')
  await p.emulateMedia({media:'print'})
  assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor),'rgb(255, 255, 255)')
  assert.ok((await main(['check',dir])).consistent)
})
