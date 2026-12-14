import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {step} from '../../skills/designweave/scripts/check.mjs'
import {resolveEntry} from '../../skills/designweave/scripts/color-query.mjs'
import {portableIndex} from '../../skills/designweave/scripts/colors.mjs'
import {auditBatch} from './audit.mjs'

const phase=process.argv[2]||'c4'
const files=process.env.DW_COLORS||'dist/colors'
const load=async name=>JSON.parse(await readFile(name,'utf8'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const index=await portableIndex()
const catalog=JSON.parse((await readFile(files+'/catalog.js','utf8')).replace(/^window\.dwCatalog=/,''))
assert.deepEqual(JSON.parse(catalog.raw),index)
const out='.artifacts/colors/'+phase
await mkdir(out,{recursive:true})
const pilots=['cove','beacon']
const special=[...pilots,'filters','gatehouse','cutline','mist-lodge']
const choices=['deep-tide','cedar-sand','dusk-iris']
const widths=[[1440,900],[390,844]]
const all=catalog.cases
const supplied=process.argv.slice(3)
const selected=supplied.length?supplied:phase==='c4'?pilots:phase==='c5'?special:
  Object.keys(all).filter(k=>all[k].tier!=='none')
const browser=await chromium.launch()
const rows=[],failures=[],manual=[],errors=[],repairs=[],slices=[]
const report={schemaVersion:1,phase,catalogVersion:index.catalogVersion,paletteHash:catalog.lock.sha256,
  runtime:catalog.runtime,engineVersion:index.engineVersion,environment:{chromium:browser.version(),platform:process.platform,
    locale:'zh-TW',timezone:'Asia/Taipei',scale:1,reducedMotion:true,devices:widths},slices}
const context=await browser.newContext({locale:'zh-TW',timezoneId:'Asia/Taipei',deviceScaleFactor:1,reducedMotion:'reduce',
  colorScheme:'light',serviceWorkers:'block',offline:true,acceptDownloads:false})
const urlFor=(key,preview=true)=>pathToFileURL(resolve(files,'sites',key,preview?'preview.html':'index.html'))
const guard=await context.newPage()
await guard.goto(urlFor('cove',false).href)
const protectGuard=()=>guard.evaluate(()=>[document.body.innerText,getComputedStyle(document.body).backgroundColor,
  getComputedStyle(document.querySelector('.primary')).color,document.documentElement.getAttribute('style')])
const untouched=await protectGuard()
async function run(key,width,height){
  const binding=all[key],caseData=await load('library/cases/'+key+'/case.json')
  const plan=await load('examples/'+key+'/check.json')
  const paletteRows=index.entries.filter(e=>phase==='c4'?choices.includes(e.id):
    phase==='c5'?firstTwelve.has(e.id):
    pilots.includes(key)||(special.includes(key)&&firstTwelve.has(e.id))||binding.samples.includes(e.id))
  assert.equal(binding.caseVersion,caseData.version)
  assert.equal(binding.tier!=='none',true,key)
  const entries=paletteRows.flatMap(row=>Object.entries(resolveEntry(row)).map(([mode,values])=>({id:row.id,mode,values})))
  const page=await context.newPage()
  page.setDefaultTimeout(6000)
  page.on('pageerror',e=>errors.push([key,width,e.message.slice(0,160)]))
  page.on('requestfailed',r=>errors.push([key,width,'resource '+r.url().split('/').pop()]))
  page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:'))errors.push([key,width,'network'])})
  await page.setViewportSize({width,height})
  try{
    for(const test of plan.cases){
      const url=urlFor(key)
      if(test.query)url.search=new URLSearchParams(test.query).toString()
      await page.goto(url.href)
      await page.evaluate(()=>document.fonts.ready)
      await page.mouse.move(0,0)
      assert.equal(await page.evaluate(()=>window.dwPreview?.hash),binding.bindingHash,key+' adapter')
      assert.ok(await page.evaluate(()=>window.dwPreview.intact()),key+' anchors')
      for(const selector of test.see)await step(page,['visible',selector],6000)
      const states=caseData.states.filter(s=>s.test===test.id)
      // Keep a theme active while executing the public interaction plan, and
      // cycle all assigned palettes in-place at each recorded state.
      const active=entries[test.id==='theme'||width===1440?0:1]
      for(let i=0;i<=test.steps.length;i++){
        if(i){
          try{await step(page,test.steps[i-1],6000)}
          catch(e){throw Error([key,width,test.id,i,e.message].join(' / '),{cause:e})}
        }
        for(const state of states.filter(s=>s.step===i)){
          if(state.assert)await step(page,state.assert,6000)
          // Hash navigation may finish after an assertion on a hidden element count.
          await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
          await page.mouse.move(0,0)
          const params={state:state.id,protect:binding.protected,tier:binding.tier}
          const audit=await page.evaluate(auditBatch,{...params,entries})
          assert.equal(audit.length,entries.length)
          for(const item of audit){
            const ref=[key,state.id,width,item.id,item.mode]
            const row={ref,actual:item.actual,pairs:item.pairs,minText:item.minText,minUI:item.minUI,protected:item.protected}
            if(item.failures.length){row.status='fail';failures.push({ref,issues:item.failures})}
            else if(item.manual.length){row.status='manual';manual.push({ref,issues:item.manual})}
            else row.status='pass'
            rows.push(row)
          }
          if(phase==='c4'&&key==='cove'&&state.id==='start'&&width===1440){
            const dark=entries.find(e=>e.id==='deep-tide'&&e.mode==='dark')
            const [broken]=await page.evaluate(auditBatch,{...params,entries:[dark],inject:'white'})
            assert.ok(broken.failures.some(v=>v.includes('action.on-fill')))
            repairs.push({scenario:'Cove original fixed white foreground on a light action fill',
              role:'action.on-fill',palette:dark.id,mode:dark.mode,failures:broken.failures})
            await page.evaluate(()=>document.querySelector('#sign .primary').style.removeProperty('color'))
          }
        }
        if(!i||states.some(s=>s.step===i))assert.ok((await page.evaluate(v=>window.dwPreview.apply(v),active)).ok)
      }
    }
    assert.deepEqual(await protectGuard(),untouched,'unselected original changed')
  }finally{await page.close()}
  return {id:key,width,version:binding.caseVersion,source:binding.source,bindingVersion:binding.bindingVersion,
    bindingHash:binding.bindingHash,states:binding.states,tier:binding.tier,palettes:paletteRows.map(e=>e.id)}
}
const firstTwelve=new Set()
for(const entry of index.entries){
  const item=await load('library/palettes/items/'+entry.id+'.json')
  if(['1.13.0','1.16.0'].includes(item.review.release))firstTwelve.add(entry.id)
}
try{
  for(const key of selected){
    for(const [width,height] of widths)slices.push(await run(key,width,height))
    const subset=rows.filter(r=>r.ref[0]===key)
    console.log(key,subset.length,subset.filter(r=>r.status==='pass').length,'pass',
      subset.filter(r=>r.status==='manual').length,'manual',subset.filter(r=>r.status==='fail').length,'fail')
  }
}finally{await browser.close()}
const unique=new Set(rows.map(r=>r.ref.join('/')))
assert.equal(unique.size,rows.length)
assert.equal(rows.length,slices.reduce((n,s)=>n+s.states.length*s.palettes.length*2,0),'missing cell')
if(!supplied.length&&phase==='c4')assert.equal(rows.length,120)
if(!supplied.length&&phase==='c5')assert.equal(rows.length,1680)
const count=type=>rows.filter(r=>r.status===type).length
Object.assign(report,{total:rows.length,pass:count('pass'),manual:count('manual'),fail:count('fail'),
  pairs:rows.reduce((n,r)=>n+r.pairs,0),digest:sha(JSON.stringify(rows)),errors,repairs})
const record={...report,rows,manualItems:manual,failures}
await writeFile(out+'/cells.json',JSON.stringify(record,null,2)+'\n')
await writeFile(out+'/summary.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({total:rows.length,pairs:report.pairs,failures:failures.slice(0,3),manual:manual.slice(0,2),errors:errors.slice(0,4)}))
if(failures.length||errors.length||phase==='c4'&&manual.length)process.exitCode=1
