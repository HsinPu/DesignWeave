// Inspect every public route, including thin flex/grid containers missed by document overflow checks.
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {createHash} from 'node:crypto'

const [out,...select]=process.argv.slice(2)
if(!out)throw Error('Usage: node benchmarks/products/surfaces.mjs NEW_REPORT.json [P2 ... | site IDs]')
const base=JSON.parse(await readFile(new URL('baseline.json',import.meta.url)))
const root=resolve(process.env.DW_PRODUCTS_ROOT||'.')
const rows=base.sites.filter(s=>s.entry.startsWith('examples/')&&(!select.length||select.includes(s.id)||select.includes(s.stage)))
if(!rows.length||select.some(k=>!rows.some(s=>s.id===k||s.stage===k)))throw Error('Unknown product')
const browser=await chromium.launch({args:['--mute-audio']})
const report={source:createHash('sha256').update(await readFile(resolve(root,'examples/site.js'))).digest('hex'),sites:rows.length,routes:0,visible:[],errors:[]}
const widths=process.env.DW_PRODUCTS_WIDTHS?.split(',').map(Number)||[1440,390,320,768]
async function exercise(site,width){
  const p=await browser.newPage({viewport:{width,height:width<768?844:900},offline:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(4600)
  let hash='home'
  const error=(type,detail)=>report.errors.push({id:site.id,width,hash,type,detail})
  p.on('pageerror',e=>error('script',e.message))
  try{
    await p.goto(pathToFileURL(resolve(root,site.entry)).href)
    for(const key of site.views){
      hash=key
      await p.evaluate(v=>{if((location.hash||'#home')!=='#'+v)location.hash=v},key)
      await p.locator('[data-page="'+key+'"]').waitFor()
      const result=await p.evaluate(async route=>{
        await document.fonts.ready
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const root=document.documentElement
        const hosts=document.querySelectorAll('[data-page="'+route+'"] dw-section')
        const panels=[...hosts].flatMap(n=>{
          const el=n.shadowRoot.querySelector('section')
          if(!el.getClientRects().length||!el.innerText.trim())return []
          const {height,width}=el.getBoundingClientRect()
          return [{key:n.dataset.section,w:Math.round(width),h:Math.round(height),spill:el.scrollWidth-el.clientWidth}]
        })
        return {overflow:root.scrollWidth-root.clientWidth,panels}
      },key)
      report.routes++
      if(result.overflow>1)error('document',result.overflow)
      for(const v of result.panels){
        report.visible.push({id:site.id,width,hash,...v})
        if(v.spill>2||v.w<144||v.h<10)error('panel',v)
      }
    }
  }catch(e){error('browser',e.message.slice(0,250))}finally{await p.close()}
}
try{
  const queue=rows.flatMap(row=>widths.map(width=>[row,width]))
  await Promise.all(Array.from({length:3},async()=>{while(queue.length)await exercise(...queue.shift())}))
}finally{await browser.close()}
for(const group of [report.visible,report.errors])group.sort((a,b)=>a.id.localeCompare(b.id)||a.width-b.width||a.hash.localeCompare(b.hash))
await writeFile(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.log('surfaces',{sites:report.sites,routes:report.routes,regions:report.visible.length,errors:report.errors.length})
for(const item of report.errors.slice(0,10))console.log(JSON.stringify(item))
if(report.errors.length)process.exitCode=1
