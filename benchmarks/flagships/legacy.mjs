import {execFileSync} from 'node:child_process'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readTree} from '../../skills/designweave/scripts/auto-source.mjs'
import {inventory} from '../../skills/designweave/scripts/redesign-inventory.mjs'
import {step} from '../../skills/designweave/scripts/check.mjs'
import {digest} from './protocol.mjs'

const root=execFileSync('python',['-B','-X','utf8','tools/flagship_legacy.py'],{encoding:'utf8'}).trim()
const map=JSON.parse(await readFile(join(root,'mapping.json')))
const {entries}=JSON.parse(await readFile('skills/designweave/assets/cases.json'))
const requested=process.argv.slice(2)
const selected=requested.length?entries.filter(e=>requested.includes(e.id)):entries
assert.equal(selected.length,requested.length||81)
const audit={sites:[],replays:0}
const browser=await chromium.launch()
async function play(dir,c,width,height){
  const page=await browser.newPage({viewport:{width,height},offline:true,locale:'zh-TW',reducedMotion:'reduce'})
  try{
    page.setDefaultTimeout(6000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route(/^https?:/,r=>{errors.push('network');return r.abort()})
    const url=pathToFileURL(join(dir,'index.html'))
    url.search=new URLSearchParams(c.query||{}).toString()
    await page.goto(url.href)
    // Reading a form field can finish before the hashchange handler switches pages.
    // Compare settled states, including visible pages and the integration with the site's own nav.
    async function shape(){
      await page.waitForFunction(()=>{
        const pages=[...document.querySelectorAll('[data-page]')]
        const key=location.hash.slice(1)
        const current=pages.find(p=>p.dataset.page===key)||document.getElementById(key)?.closest('[data-page]')||
          pages.find(p=>p.dataset.page==='home')
        return current&&pages.every(p=>p.hidden===(p!==current))
      })
      return page.evaluate(()=>({
        title:document.title,hash:location.hash,
        pages:[...document.querySelectorAll('[data-page]')].map(p=>[p.dataset.page,p.hidden]),
        nav:[...document.links].map(a=>[a.getAttribute('href'),a.textContent.trim()]),
        controls:[...document.querySelectorAll('button,input,select,textarea')].map(n=>[n.id,n.type,n.disabled,n.getAttribute('aria-label')])
      }))
    }
    const before=await shape()
    for(const selector of c.see)await page.locator(selector).first().waitFor({state:'visible'})
    for(const s of c.steps)await step(page,s,3500)
    const after=await shape()
    assert.deepEqual(errors,[])
    return {before,after}
  }finally{await page.close()}
}
try{
  for(const {id,source} of selected){
    const site=join(root,id),original=resolve('examples',id)
    const row=map[id]
    assert.equal(row.source,source)
    for(const [name,pair] of Object.entries(row.files)){
      assert.equal(digest(await readFile(site+'/'+name)),pair.after)
      if(name!=='index.html')assert.equal(pair.after,pair.before)
    }
    const scan=await inventory(site)
    let scanned=false
    const reasons=new Set(scan.unknown.map(u=>u.reason))
    if(scan.routes.some(r=>r.kind!=='static'||!/\.html?(?:#|$)/i.test(r.path)))reasons.add('non-HTML location')
    try{await readTree(site);scanned=true}catch(e){if(!reasons.size)throw e}
    const plan=JSON.parse(await readFile(join(original,'check.json')))
    let replays=0
    for(const [w,h] of plan.sizes)for(const c of plan.cases){
      assert.deepEqual(await play(original,c,w,h),await play(site,c,w,h),id+' '+c.id+' '+w)
      replays++
    }
    audit.replays+=replays
    audit.sites.push({id,replays,scanned,reasons:[...reasons],qa:'untested',write:'untested'})
    await writeFile(join(root,'report.json'),JSON.stringify(audit,null,2)+'\n')
  }
}finally{await browser.close()}
console.log(JSON.stringify({root,count:audit.sites.length,replays:audit.replays,
  restricted:audit.sites.filter(s=>!s.scanned).map(s=>s.id)}))
