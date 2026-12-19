// Run on the same host before and after. Each sample uses a fresh offline document.
import { chromium } from 'playwright'
import { readFile, writeFile, stat } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { cpus, platform, arch } from 'node:os'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]||fileURLToPath(new URL('../..',import.meta.url)))
const tested=process.env.DW_PRODUCTS_ROOT?resolve(process.env.DW_PRODUCTS_ROOT):root
const output=resolve(process.argv[3]||'profile.json')
const json=async file=>JSON.parse(await readFile(join(root,file)))
const ids=[...(await json('library/extended/workflows.json')).map(r=>r.id),'ops','admin','work','cut','ai']
assert.equal(new Set(ids).size,86)
const browser=await chromium.launch({args:['--mute-audio']})
const version=(await json('package.json')).version
if(root!==tested){
  for(const f of ['gallery/data.js','examples/site.js','examples/site.css']){
    assert.ok((await readFile(join(root,f))).equals(await readFile(join(tested,f))),f+' differs from the measured source')
  }
}
const report={version,host:[platform(),arch(),cpus()[0].model,browser.version()],samples:5,
  runtimeBytes:(await stat(join(root,'examples/site.js'))).size,sites:{}}
const sorted=a=>a.sort((a,b)=>a-b)
const stats=a=>({median:sorted(a)[2],max:a.at(-1)})
const select=process.argv.slice(4)
const queue=ids.filter(id=>!select.length||select.includes(id))
assert.equal(queue.length,select.length||86)
const errors=[]
async function worker(){
  while(queue.length){
    const id=queue.shift(),multi=ids.indexOf(id)>=81
    const entry=pathToFileURL(join(tested,multi?'library/flagships/'+id+'/site':'examples/'+id,'index.html')).href
    const result={}
    report.sites[id]=result
    for(const width of [390,1440]){
      const p=await browser.newPage({viewport:{width,height:width===390?844:900},offline:true,locale:'zh-TW',reducedMotion:'reduce'})
      p.setDefaultTimeout(9000)
      p.on('pageerror',e=>errors.push([id,e.message]))
      p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push([id,'remote URL'])})
      const ready=[],switchMs=[]
      for(let i=0;i<5;i++){
        await p.goto('about:blank')
        await p.goto(entry)
        await p.locator(multi?'body[data-view] main':'dw-next .dw-task').first().waitFor({state:'attached'})
        ready.push(await p.evaluate(async()=>{await document.fonts.ready;return Math.round(performance.now())}))
        // The order table exercises all 80 rows. Other sites measure the existing navigation.
        const t=await p.evaluate(()=>performance.now())
        if(id==='filters'){
          await p.fill('form input','南港')
          await p.click('#submit')
          await p.waitForFunction(()=>document.querySelectorAll('tbody tr').length===27)
        }else if(multi){
          await p.evaluate(()=>{location.hash=[...document.querySelectorAll('nav a[data-page]')].find(a=>a.dataset.page!==document.body.dataset.view).hash})
          await p.waitForFunction(()=>document.body.dataset.view===location.hash.slice(1))
        }else{
          await p.evaluate(()=>{location.hash='workbench'})
          await p.locator('dw-workbench #workspace h1').first().waitFor()
        }
        switchMs.push(await p.evaluate(start=>Math.round(performance.now()-start),t))
      }
      result[width]={readyMs:stats(ready),switchMs:stats(switchMs)}
      await p.close()
    }
    console.log(id,queue.length)
  }
}
try{await Promise.all([worker(),worker()])}finally{await browser.close()}
assert.deepEqual(errors,[])
report.sites=Object.fromEntries(ids.filter(id=>report.sites[id]).map(id=>[id,report.sites[id]]))
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.log('Profile',report.version,Object.keys(report.sites).length,report.runtimeBytes)
