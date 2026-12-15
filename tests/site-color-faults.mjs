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
  const map=await json('library/site-colors/cartograph/coverage.json')
  for(const fault of ['valid','missing line','moved pin']){
    const page=await b.newPage(contextOptions)
    await page.goto(pathToFileURL(resolve(base,'sites/cartograph/preview.html')).href)
    await page.mouse.move(0,0)
    // Inject at the real application boundary after the original is sampled.
    await page.evaluate(fault=>{
      const preview=window.dwPreview
      window.dwPreview={...preview,apply(msg){
        const result=preview.apply(msg)
        if(fault==='missing line')document.querySelector('#trail').style.setProperty('stroke',msg.values['surface.page'],'important')
        if(fault==='moved pin')document.querySelector('#pin-0').style.left='72%'
        return result
      }}
    },fault)
    const [row]=await page.evaluate(auditBatch,{...params,profile:map,protect:[],target:'route/home'})
    if(fault==='valid')assert.deepEqual([...row.failures,...row.manual],[])
    else assert.ok(row.failures.some(s=>s.includes(fault==='missing line'?'mark stroke':'changed chart')),fault)
    await page.close()
  }
  const habit=await b.newPage(contextOptions)
  await habit.goto(pathToFileURL(resolve(base,'sites/habitbox/preview.html')).href)
  const reset=await habit.evaluate(async paint=>{
    const api=window.dwPreview
    if(!api.apply(paint).ok)throw Error('Expected a valid weekly chart')
    document.querySelector('.day').style.setProperty('--meter','none')
    return [api.apply(paint).ok,document.documentElement.hasAttribute('data-dw-theme'),
      document.querySelectorAll('[style*="--dw-portion"]').length]
  },one)
  assert.deepEqual(reset,[false,false,0])
  const clips=await json('library/site-colors/cutline/coverage.json')
  const editor=await b.newPage(contextOptions)
  await editor.goto(pathToFileURL(resolve(base,'sites/cutline/preview.html')).href)
  const footage={...params,profile:clips,protect:Object.keys(clips.preserve)}
  const [normal]=await editor.evaluate(auditBatch,footage)
  assert.deepEqual([...normal.failures,...normal.manual],[])
  await editor.evaluate(()=>{
    const preview=window.dwPreview
    window.dwPreview={...preview,apply(msg){
      const result=preview.apply(msg)
      document.querySelector('#clips button').style.setProperty('background-color',msg.values['surface.selected'],'important')
      return result
    }}
  })
  const [tinted]=await editor.evaluate(auditBatch,footage)
  assert.ok(tinted.failures.includes('protected pixels'))
  await editor.close()
  console.log('Changed backing under translucent filmstrip rejected.')
  const notes=await json('library/site-colors/noteboard/coverage.json')
  const board=await b.newPage(contextOptions)
  await board.goto(pathToFileURL(resolve(base,'sites/noteboard/preview.html')).href)
  await board.evaluate(()=>{
    const preview=window.dwPreview
    window.dwPreview={...preview,apply(msg){
      const result=preview.apply(msg)
      // Even a valid token is wrong when the user chose the paper.
      document.querySelector('.note').style.setProperty('background-color',msg.values['surface.panel'],'important')
      return result
    }}
  })
  const [note]=await board.evaluate(auditBatch,{...params,profile:notes,protect:[],target:'route/home'})
  assert.ok(note.failures.some(s=>s.includes('changed authored ink or paper')))
  console.log('Theme overwriting user-selected paper rejected.')
  console.log('Invisible route, moved pin and invalid chart data rejected.')
  console.log('Control passed. Incorrect page color, changed art, lost focus, missing components and removed route rejected.')
}finally{await b.close()}
