// Use throwaway preview pages so injected faults never enter an original.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {auditBatch} from '../benchmarks/colors/audit.mjs'
import {json,contextOptions} from '../benchmarks/colors/replay.mjs'
import {portableIndex} from '../skills/designweave/scripts/colors.mjs'
import {resolveEntry} from '../skills/designweave/scripts/color-query.mjs'

const id='cove',base=process.env.DW_COLORS||'dist/colors'
const profile=await json('library/site-colors/'+id+'/coverage.json')
const pick=(await portableIndex()).entries.find(e=>e.id==='deep-tide')
const one={id:pick.id,mode:'dark',values:resolveEntry(pick).dark}
const params={entries:[one],state:'start',target:'state/start',profile,
  tier:'full',protect:Object.keys(profile.preserve)}
const b=await chromium.launch()
try {
  for(const [inject,expected] of [['',null],['leak','backgroundColor'],['art','protected'],['focus','focus'],['absent','expected']]){
    const page=await b.newPage({...contextOptions,viewport:{width:1440,height:900}})
    await page.goto(pathToFileURL(resolve(base,'sites/'+id+'/preview.html')).href)
    await page.mouse.move(0,0)
    const args=structuredClone(params)
    if(inject==='absent')args.profile.checks.push({...profile.checks[0],selector:'#removed'})
    const [result]=await page.evaluate(auditBatch,{...args,inject})
    if(expected)assert.ok(result.failures.some(s=>s.includes(expected)),inject+' '+result.failures.join('; '))
    else assert.deepEqual([...result.failures,...result.manual],[])
    await page.close()
  }
  const p=await b.newPage(contextOptions)
  await p.goto(pathToFileURL(resolve(base,'sites/cove/preview.html')).href)
  const outcome=await p.evaluate(async paint=>{
    const root=document.documentElement,api=window.dwPreview
    const original=getComputedStyle(document.body).backgroundColor
    api.apply(paint)
    const node=document.querySelector('[data-page="recover"]')
    node.remove()
    await Promise.resolve()
    return [root.hasAttribute('data-dw-theme'),api.intact(),api.apply(paint).ok,original===getComputedStyle(document.body).backgroundColor]
  },one)
  assert.deepEqual(outcome,[false,false,false,true])
  console.log('Control passed. Incorrect page color, changed art, lost focus, missing components and removed route rejected.')
}finally{await b.close()}
