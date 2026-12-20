// Reproduce the heading experiment on an extracted, verified 1.104.0 source archive.
// No user project, live network, or mutable results in the installation.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'

const fixed=JSON.parse(await readFile(new URL('./frozen.json',import.meta.url)))
const root=resolve(process.argv[2]||'.')
const bytes=name=>readFile(join(root,name))
const at=name=>pathToFileURL(join(root,name)).href
const meta=JSON.parse(await bytes('tools/release.json'))
assert.equal(meta.version,fixed.version)
for(const [name,hash] of Object.entries(meta.skill))
  assert.equal(createHash('sha256').update(await bytes('skills/designweave/'+name)).digest('hex'),hash)
const {siteReference}=await import(at('skills/designweave/scripts/product-cases.mjs'))
const auth={request:fixed.holdout.prompts[0],source:'user'}
const tasks=JSON.parse(await bytes('library/extended/workflows.json'))
assert.equal(new Set(tasks.map(t=>t.id)).size,fixed.heading.sites)
const browser=await chromium.launch()
try{
  let last
  for(const [width,height] of fixed.heading.sizes){
    const ctx=await browser.newContext({viewport:{width,height},locale:'zh-TW',offline:true})
    const page=await ctx.newPage()
    const observed=[]
    for(const {id,action,recover} of tasks){
      const labels=[]
      for(const part of ['','#workbench']){
        await page.goto('about:blank')
        await page.goto(at('examples/'+id+'/index.html')+part)
        const task=page.locator('dw-workbench #workspace h1')
        if(part)await task.waitFor({state:'visible'})
        await page.evaluate(()=>document.fonts.ready.then(()=>true))
        labels.push(await page.evaluate(()=>[...document.querySelectorAll('h1,h2,[role=heading]')]
          .find(e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible'&&e.innerText.trim())?.innerText.trim()??''))
        if(part)labels.push((await task.innerText()).trim())
      }
      const [home,outer,inner]=labels,row=[]
      for(const signal of [[home],[outer],[inner],[home,inner],[action+' '+recover]]){
        const hit=signal[0]&&(await siteReference(signal,auth))?.caseId
        row.push(!signal[0]?'missing':hit===id?'same':hit?'other':'none')
      }
      observed.push(row)
    }
    for(const key of ['same','other','missing']){
      const counts=fixed.heading.signals.map((_,i)=>observed.filter(row=>row[i]===key).length)
      assert.deepEqual(counts,fixed.heading[key])
      console.log(width,browser.version(),key,counts)
    }
    if(last)assert.deepEqual(observed,last)
    last=observed
    await ctx.close()
  }
}finally{await browser.close()}
