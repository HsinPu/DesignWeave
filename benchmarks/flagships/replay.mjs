// Execute real UI workflows and kill a deliberately faulty source variant at a named checkpoint.
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,readFile,writeFile,cp} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {baseline,digest} from './protocol.mjs'
import {domains,validateProduct} from '../../skills/designweave/scripts/flagship-data.mjs'

export const original=resolve('library/flagships')
const load=path=>readFile(path,'utf8').then(JSON.parse)
export async function workspace(){
  await mkdir('.artifacts',{recursive:true})
  return mkdtemp(resolve('.artifacts','flagship-run-'))
}
export async function testPage(browser,dir,id,settings={}){
  const {width=1440,height=900,theme,task,view,palette}=settings
  const p=await browser.newPage({viewport:{width,height},offline:true,locale:'zh-TW',reducedMotion:'reduce',acceptDownloads:true})
  p.setDefaultTimeout(5500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push(r.url().split('/').at(-1)+' failed'))
  await p.route(/^https?:/,route=>{errors.push('network');return route.abort()})
  const url=pathToFileURL(join(dir,id,'site/index.html'))
  if(task)url.searchParams.set('task',task)
  if(view)url.hash=view
  await p.goto(url.href)
  assert.deepEqual(errors,[])
  const $=selector=>p.locator(selector)
  const role=async name=>{
    await p.click('.lab-btn')
    await p.selectOption('#role',name)
    await $('#lab').waitFor({state:'hidden'})
  }
  if(theme&&theme!==await $('body').getAttribute('data-theme'))await p.click('[data-do=theme]')
  if(palette){
    await p.click('.lab-btn')
    await p.selectOption('#palette',palette)
    await p.click('[data-do=dismiss]')
    assert.equal(await $('body').getAttribute('data-palette'),palette)
  }
  const route=async name=>{
    if(!await $('.rail').isVisible())await p.click('[data-do=nav]')
    await p.click('[data-page="'+name+'"]')
    await $('body[data-view="'+name+'"]').waitFor()
  }
  const op=(action,key)=>'[data-do="'+action+'"]'+(key==null?'':'[data-id="'+key+'"]')
  const hit=(action,key)=>p.click(op(action,key))
  const done=async()=>{
    const check=await p.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-innerWidth,
      title:document.title,heading:document.querySelector('main h1')?.textContent,
      active:document.querySelectorAll('nav [aria-current=page]').length,
      missing:[...document.querySelectorAll('button,a,input,textarea,select')].filter(el=>{
        if(!el.getClientRects().length)return false
        return !(el.innerText.trim()||el.getAttribute('aria-label')||el.getAttribute('aria-labelledby')||
          el.getAttribute('title')||el.labels?.length||el.getAttribute('alt'))
      }).map(el=>el.outerHTML.slice(0,110))
    }))
    assert.deepEqual(errors,[])
    assert.equal(check.active,1)
    assert.ok(check.title&&check.heading,'Missing heading')
    assert.deepEqual(check.missing,[],id+' unnamed control')
    assert.ok(check.overflow<=1,id+' '+check.title+' overflows by '+check.overflow+' at '+width)
    if(theme)assert.equal(await $('body').getAttribute('data-theme'),theme)
    if(palette)assert.equal(await $('body').getAttribute('data-palette'),palette)
  }
  return {p,$,hit,route,op,role,done}
}

export async function replay(ids,{root=original,sizes=baseline.resolutions,themes=baseline.themes,faults=true,views=true,shots=false,flow=true}={}){
  const output=await workspace()
  const result={schemaVersion:1,browser:'',views:[],flows:[],faults:[],images:[]}
  const browser=await chromium.launch()
  result.browser=browser.version()
  try{
    for(const id of ids){
      assert.ok(domains.includes(id))
      const data=validateProduct(await load(join(original,id,'patterns.json')))
      const {cases}=await import('./'+id+'.mjs')
      assert.deepEqual(Object.keys(cases),data.patterns.map(p=>p.flow))
      for(const [width,height] of sizes)for(const theme of themes){
        const settings={width,height,theme}
        if(views)for(const view of data.views){
          const t=await testPage(browser,root,id,{...settings,view})
          try{
            assert.equal(await t.$('body').getAttribute('data-view'),view)
            await t.done()
            await t.p.reload()
            await t.done()
            assert.equal(await t.$('body').getAttribute('data-view'),view)
            const other=data.views[(data.views.indexOf(view)+1)%data.views.length]
            await t.route(other)
            await t.p.goBack()
            await t.$('body[data-view="'+view+'"]').waitFor()
            await t.done()
            result.views.push([id,view,width,theme])
          }catch(e){throw Error([id,view,width,theme,e.message].join(' '),{cause:e})}
          finally{await t.p.close()}
        }
        if(flow)for(const [task,c] of Object.entries(cases)){
          const t=await testPage(browser,root,id,{...settings,task})
          try{
            await t.done()
            await c.run(t,assertion(task))
            await t.done()
            result.flows.push([task,width,theme])
            if(shots){
              const name=[task,width,theme].join('-')+'.png'
              const img=await t.p.screenshot({path:join(output,name),animations:'disabled',fullPage:true})
              result.images.push([name,digest(img)])
            }
          }catch(e){throw Error([task,width,theme,e.message].join(' '),{cause:e})}
          finally{await t.p.close()}
        }
      }
      if(faults)for(const [task,c] of Object.entries(cases)){
        const dir=join(output,task)
        await cp(join(root,'shared'),join(dir,'shared'),{recursive:true})
        await cp(join(root,id,'site'),join(dir,id,'site'),{recursive:true})
        const name=join(dir,id,'site/app.js')
        const src=await readFile(name,'utf8')
        const [before,after]=c.fault
        assert.equal(src.split(before).length,2,task+' fault anchor')
        assert.notEqual(before,after)
        await writeFile(name,src.replace(before,()=>after))
        const t=await testPage(browser,dir,id,{task})
        try{
          await assert.rejects(c.run(t,assertion(task)),e=>e.code==='DW_ORACLE'&&e.flow===task)
          await t.done()
          result.faults.push([task,baseline.flows[task]])
        }finally{await t.p.close()}
      }
      await writeFile(join(output,'evidence.json'),JSON.stringify(result,null,2)+'\n')
    }
  }finally{await browser.close()}
  const summary={output,views:result.views.length,flows:result.flows.length,faults:result.faults.length}
  return summary
}
function assertion(task){
  return ok=>{
    if(ok!==true)throw Object.assign(Error('Wrong outcome '+task+' '+baseline.flows[task]),{code:'DW_ORACLE',flow:task})
  }
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const args=process.argv.slice(2)
  const ids=args.filter(n=>!n.startsWith('--'))
  const fast=args.includes('--fast')
  console.log(JSON.stringify(await replay(ids.length?ids:domains,{
    ...(fast?{sizes:[[390,844]],themes:['light']}:{}),
    flow:!args.includes('--views'),views:!args.includes('--actions'),
    shots:args.includes('--shots'),faults:!args.includes('--views')&&!args.includes('--no-faults')
  })))
}
