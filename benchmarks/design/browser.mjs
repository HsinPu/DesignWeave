import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {mount} from './client.mjs'
import {conditions,devices} from './criteria.mjs'
import {digest} from './prompt.mjs'

const css=await readFile(new URL('design.css',import.meta.url),'utf8')
const frame='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>操作驗證</title>'
export const launchOptions={args:['--disable-gpu','--num-raster-threads=1','--force-color-profile=srgb','--disable-lcd-text']}
function check(ok,code){if(!ok)throw new Error(code)}
const shot=(page,path)=>page.screenshot({path,animations:'disabled',caret:'hide',fullPage:true,timeout:15000})

async function open(browser,width,height,inputs,issues){
  const page=await browser.newPage({offline:true,locale:'zh-TW',viewport:{width,height},reducedMotion:'reduce'})
  page.setDefaultTimeout(1800)
  page.on('request',()=>issues.push('network'))
  page.on('pageerror',()=>issues.push('page-error'))
  try{
    if(inputs.task?.family==='job'&&!inputs.protectedPage)await page.clock.install()
    await page.setContent(frame+'<style>'+css+'</style><body></body></html>')
    await page.evaluate(mount,inputs)
    return page
  }catch(err){await page.close();throw err}
}

const visibleFit=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
  [...document.querySelectorAll('main,.intro,.area,.work,button,label,h1,p')].every(e=>!e.offsetWidth||e.scrollWidth<=e.clientWidth+2))

async function keyboard(page,id,key='Enter'){
  const el=page.locator('#'+id)
  await el.waitFor({state:'visible'})
  for(let i=0;i<22;i++){
    if(await el.evaluate(n=>n===document.activeElement))break
    await page.keyboard.press('Tab')
  }
  check(await el.evaluate(n=>{
    const {x,y,width,height}=n.getBoundingClientRect()
    const p=document.elementFromPoint(x+width/2,y+height/2)
    return document.activeElement===n&&n.matches(':focus-visible')&&
      getComputedStyle(n).outlineStyle!=='none'&&n.contains(p)
  }),'keyboard-'+id)
  await page.keyboard.press(key)
}

async function baseline(browser,width,height,issues){
  const page=await open(browser,width,height,{protectedPage:true},issues)
  try{
    const before=digest(await shot(page))
    await keyboard(page,'open')
    check(await page.innerText('#saved')==='北區 · 已完成','control-action')
    return before
  }finally{await page.close()}
}
export async function baselines(browser){
  const results={}, issues=[]
  for(const [w,h] of devices)results[w]=await baseline(browser,w,h,issues)
  check(!issues.length,'bad-control')
  return results
}

// Navigate away in the same document so leaked global state and styles can affect a second route.
async function protect(page,width,original){
  try{
    await page.evaluate(()=>{document.body.replaceChildren();window.scrollTo(0,0)})
    await page.evaluate(mount,{protectedPage:true})
    check(digest(await shot(page))===original[width],'protected-pixels')
    await keyboard(page,'open')
    check(await page.innerText('#saved')==='北區 · 已完成','protected-result')
    return 'passed'
  }catch(err){return normalizeError(err)}
}

function normalizeError(error){
  return /^[a-zA-Z0-9-]+$/.test(error.message)?error.message:error.name==='TimeoutError'?'action-timeout':'browser-error'
}

async function exercise(page,task){
  const {items,details}=task
  const rule=conditions[task.id]
  const tap=(id,key)=>keyboard(page,id,key)
  const focused=id=>page.evaluate(id=>document.activeElement.id===id,id)
  const value=id=>page.inputValue('#'+id)
  const status=()=>page.innerText('#status')
  const data=key=>page.locator('#status').getAttribute('data-'+key)
  const enter=async(id,str)=>{
    await page.locator('#'+id).focus()
    await page.keyboard.insertText(str)
  }
  const record=async entries=>{
    check(await data('record')===JSON.stringify(entries),'result-record')
    check((await status()).startsWith('已完成')&&entries.every(v=>v.length),'confirmation')
    check(await visibleFit(page),'result-overflow')
  }
  if(task.family==='pick'){
    check(await page.isVisible('#i0')&&await page.isDisabled('#i0')&&
      (await page.innerText('#area')).includes(details[0]),'unavailable')
    await tap('run')
    check(!await data('record')&&!!(await status()),'invalid-selection')
    const wanted=rule.selection==='pair'?[1,2]:[1]
    for(const i of wanted)await tap('i'+i,'Space')
    await tap('run')
    const labels=wanted.map(i=>items[i]+' '+details[i])
    const review=await status()
    check(labels.every(s=>review.includes(s))&&await page.isVisible('#back'),'review-detail')
    await tap('back')
    for(const i of wanted)check(await page.isChecked('#i'+i),'restore-choice')
    await tap('run')
    await tap('confirm')
    await record(labels)
  }
  if(task.family==='form'){
    await enter('i0',details[0])
    await tap('run')
    check(!await data('record')&&await focused('i1')&&(await status()).includes(items[1]),'invalid-feedback')
    check(await value('i0')===details[0],'retain-field')
    await enter('i1',details[1])
    await tap('run')
    if(rule.review==='yes'){
      const review=await status()
      check(details.every(s=>review.includes(s)),'review-form')
      await tap('back')
      check(await value('i0')===details[0]&&await value('i1')===details[1],'restore-form')
      await tap('run')
      await tap('confirm')
    }
    await record(details)
  }
  if(task.family==='read'){
    for(const i of [2,1]){
      await tap('i'+i)
      check(await page.isVisible('#detail')&&await page.isVisible('#story'),'missing-story')
      check(await page.innerText('#story')===details[i],'story-content')
      check(await visibleFit(page),'detail-overflow')
      await page.keyboard.press('Escape')
      check(await page.isHidden('#detail')&&await focused('i'+i),'opener-focus')
    }
  }
  if(task.family==='batch'){
    await tap('i0','Space')
    await tap('t1')
    await tap('i3','Space')
    check(await data('selected')==='[0,3]','cross-panel')
    await tap('run')
    check(await data('excluded')==='[0,3]'&&await page.isHidden('#i3'),'batch-removed')
    await tap('undo')
    check(await data('excluded')==='[]'&&await page.isVisible('#i3'),'batch-restored')
    if(rule.restore)check(await page.isChecked('#i3'),'restore-checked')
    await tap('t0')
    check(await page.isVisible('#i0')&&(!rule.restore||await page.isChecked('#i0')),'restore-other-panel')
  }
  if(task.family==='job'){
    await tap('run')
    await enter('draft',items[1])
    await tap('stop')
    await page.clock.runFor(3500)
    check((await status())==='已停止'&&await value('draft')===items[1],'job-cancelled')
    await tap('retry')
    await page.clock.runFor(3500)
    check(await value('draft')===items[1]&&await status()==='處理完成','job-completion')
    const rows=await page.locator('.record').allInnerTexts()
    check(rows.at(-1)===details[1],'job-result')
    check(rule.rerun==='append'?rows.length===2&&rows[0].includes('中止'):rows.length===1,'job-history')
  }
  if(task.family==='find'){
    const result=()=>page.innerText('#result')
    check((await result()).includes(details[0]),'initial-filter')
    await tap('filter','ArrowDown')
    await tap('run')
    check((await status()).includes('失敗'),'filter-error')
    check(rule.failure==='clear'?await result()==='':await result()==='先前資料・'+items[0]+'・'+details[0],'stale-data')
    await tap('retry')
    check(await result()===items[1]+'・'+details[1]&&await value('filter')==='1','retry-result')
    await tap('filter','End')
    await tap('run')
    check(await result()==='沒有結果','empty-results')
  }
}

export async function inspect(browser,task,spec,original,folder){
  const checks=[]
  for(const [width,height] of devices){
    const issues=[]
    const page=await open(browser,width,height,{task,spec},issues)
    let protectedResult='unverified'
    try{
      check(await visibleFit(page),'initial-overflow')
      if(folder)await shot(page,join(folder,String(width)+'.png'))
      await exercise(page,task)
      check(await visibleFit(page),'end-overflow')
      if(folder)await shot(page,join(folder,String(width)+'-end.png'))
    }catch(error){issues.push(normalizeError(error))}
    try{
      protectedResult=await protect(page,width,original)
    }finally{await page.close()}
    checks.push({width,height,issues,protected:protectedResult})
  }
  return checks
}
