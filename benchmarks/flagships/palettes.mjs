// Run on an extracted gallery with a verified file list. A sample operation is not a site certification.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {palettes,inspect,paletteScript} from '../../tools/flagship-palette.mjs'
import {domains} from '../../skills/designweave/scripts/flagship-data.mjs'
import {verifyGallery} from '../../skills/designweave/scripts/flagships.mjs'
import {baseline,digest} from './protocol.mjs'
import {testPage,workspace} from './replay.mjs'

const primary={ops:'ops-03',admin:'admin-02',work:'work-02',cut:'cut-02',ai:'ai-02'}
export async function mapping(root){
  const colors=await palettes()
  const script=await readFile(join(root,'shared/palettes.js'),'utf8')
  assert.equal(script,paletteScript(colors))
  const samples=new Map(),rows=[]
  for(const [key,item] of Object.entries(colors)){
    if(!samples.has(item.series))samples.set(item.series,key)
    for(const id of domains)for(const mode of baseline.themes){
      inspect(item[mode],id)
      rows.push([id,key,mode,digest(JSON.stringify(item[mode]))])
    }
  }
  assert.equal(samples.size,12)
  assert.equal(rows.length,1200)
  return {colors,rows,samples:[...samples.values()]}
}

async function presented({p,$},tokens,id){
  await p.focus('.lab-btn')
  await p.keyboard.press('Shift+Tab')
  await p.keyboard.press('Tab')
  const actual=await p.evaluate(keys=>{
    const root=getComputedStyle(document.body)
    const vars=Object.fromEntries(keys.map(k=>[k,root.getPropertyValue('--'+k).trim()]))
    const scheme=root.colorScheme
    const mount=document.querySelector('main')
    const native=Array.from(mount.querySelectorAll('input,select,textarea')).filter(el=>!!el.offsetWidth)
    const chips=Array.from(mount.querySelectorAll('.badge,.bar,.clip,.destination,[role=alert]')).filter(el=>!!el.offsetWidth)
    const selected=chips.map(el=>[el.tagName,el.textContent,getComputedStyle(el).color,getComputedStyle(el).backgroundColor])
    const key=document.querySelector('.lab-btn')
    return {vars,scheme,selected,controls:native.map(el=>getComputedStyle(el).colorScheme),
      focused:document.activeElement===key,outline:getComputedStyle(key).outlineStyle}
  },Object.keys(tokens))
  assert.deepEqual(actual.vars,tokens,id)
  assert.ok(actual.focused&&actual.outline!=='none','Missing keyboard focus')
  assert.ok(actual.controls.every(s=>s===actual.scheme))
  return digest(JSON.stringify(actual))
}
export async function sample(root,{sites=domains,fast=false}={}){
  const pack=await verifyGallery(root)
  const {colors,samples,rows}=await mapping(root)
  const output=await workspace(),runs=[],browser=await chromium.launch()
  const version=browser.version()
  try{
    for(const id of sites){
      const task=primary[id],{cases}=await import('./'+id+'.mjs')
      for(const key of fast?samples.slice(0,1):samples){
        for(const [width,height] of fast?baseline.resolutions.slice(0,1):baseline.resolutions)for(const theme of baseline.themes){
          const t=await testPage(browser,root,id,{task,width,height,theme,palette:key})
          try{
            await t.done()
            const before=await presented(t,colors[key][theme],id)
            await cases[task].run(t,ok=>assert.strictEqual(ok,true))
            await t.done()
            const after=await presented(t,colors[key][theme],id)
            const state=()=>t.p.evaluate(()=>JSON.stringify([...document.querySelectorAll('main input,main select,main textarea')].map(el=>[el.id,el.value,el.checked]))+document.querySelector('main').innerText)
            const snapshot=await state()
            await t.p.click('.lab-btn')
            await t.p.selectOption('#palette','')
            await t.p.keyboard.press('Escape')
            assert.equal(await t.$('body').getAttribute('data-palette'),'')
            assert.equal(await t.$('body').getAttribute('style'),null)
            assert.equal(await state(),snapshot)
            runs.push([id,task,key,theme,width,height,before,after])
          }catch(e){throw Error([id,task,key,width,theme,e.message].join(' '),{cause:e})}
          finally{await t.p.close()}
        }
        await writeFile(join(output,'sample.json'),JSON.stringify({version,pack,rows,runs,samples})+'\n')
        console.log(id,key,runs.length)
      }
    }
  }finally{await browser.close()}
  return {output,mappings:rows.length,flows:runs.length,version,pack:pack.digest}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [folder,...args]=process.argv.slice(2)
  const sites=args.filter(x=>!x.startsWith('--'))
  assert.ok(sites.every(x=>domains.includes(x)))
  console.log(JSON.stringify(await sample(resolve(folder),{sites:sites.length?sites:domains,fast:args.includes('--fast')})))
}
