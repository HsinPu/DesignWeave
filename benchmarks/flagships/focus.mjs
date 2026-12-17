// Observe live viewport geometry during actions, before the transient status disappears.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {verifyGallery} from '../../skills/designweave/scripts/flagships.mjs'
import {domains} from '../../skills/designweave/scripts/flagship-data.mjs'
import {baseline,digest} from './protocol.mjs'
import {testPage,workspace} from './replay.mjs'

export async function measure(page){
  return page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    const active=document.activeElement,live=document.querySelector('#notice')
    const n=live.getBoundingClientRect()
    const area=b=>Math.max(0,Math.min(b.right,n.right)-Math.max(b.left,n.left))*
      Math.max(0,Math.min(b.bottom,n.bottom)-Math.max(b.top,n.top))
    const issues=[]
    if(active.matches('button,input,textarea,select,a,[role=button]')){
      const b=active.getBoundingClientRect()
      if(b.width*b.height===0||b.left< -1||b.top< -1||b.right>innerWidth+1||b.bottom>innerHeight+1)
        issues.push('focus-outside')
      if(area(b)>0)issues.push('focus-covered')
    }
    const text=live.innerText.trim()
    if(text){
      if(!n.width||!n.height||n.top< -1||n.bottom>innerHeight+1)issues.push('status-outside')
      if([...document.querySelectorAll('main [role=alert]')].some(e=>e.innerText.trim()===text))
        issues.push('duplicate-alert')
      const controls=document.querySelectorAll('main :is(a,button,input,textarea,select)')
      if([...controls].some(e=>{
        const b=e.getBoundingClientRect()
        return area(b)>.92*b.width*b.height
      }))issues.push('control-obscured')
    }
    return {view:document.body.dataset.view,focused:active.id||active.dataset.do||active.tagName,issues}
  })
}

export async function checkFocus(root){
  const pack=await verifyGallery(root),output=await workspace()
  const browser=await chromium.launch(),sizes=[...baseline.resolutions,[320,640]]
  const report={schemaVersion:1,browser:browser.version(),pack,results:[],passed:0,actions:0,failures:[]}
  try{
    for(const id of domains){
      const {cases}=await import('./'+id+'.mjs')
      assert.deepEqual(Object.keys(cases).sort(),Array.from({length:5},(_,i)=>id+'-0'+(i+1)))
      for(const [task,c] of Object.entries(cases))for(const [width,height] of sizes)for(const theme of baseline.themes){
        const t=await testPage(browser,root,id,{width,height,theme,task})
        const row={task,width,height,theme,actions:[]},hit=t.hit
        const inspect=async action=>{
          const m=await measure(t.p)
          row.actions.push({action,...m})
          report.actions++
          if(m.issues.length){
            const name=[task,width,theme,row.actions.length].join('-')+'.png'
            await t.p.screenshot({path:join(output,name)})
            report.failures.push({name,action,...m})
          }
        }
        try{
          t.hit=async(...args)=>{
            await hit(...args)
            // Returning from a detail page restores its opener on the next animation frame.
            if(args[0]==='return'&&task==='work-01')await t.$('#open-W-481:focus').waitFor()
            if(args[0]==='return'&&task==='admin-01')await t.$('#open-F-061:focus').waitFor()
            if(args[0]==='reset'&&task==='work-02')await t.$('.l0 [data-card=W-12]').waitFor()
            await inspect(args[0])
          }
          t.mark=inspect
          await c.run(t,ok=>assert.equal(ok,true))
          await t.done()
          await inspect('final')
          report.results.push(row)
          if(row.actions.every(a=>a.issues.length===0))report.passed++
        }finally{await t.p.close()}
      }
      console.log(id,report.results.length,report.actions)
    }
  }finally{await browser.close()}
  assert.deepEqual(await verifyGallery(root),pack)
  assert.equal(report.results.length,200)
  const bytes=JSON.stringify(report,null,2)+'\n'
  await writeFile(join(output,'focus.json'),bytes,{flag:'wx'})
  console.log(JSON.stringify({output,sha256:digest(bytes),runs:report.results.length,
    actions:report.actions,passed:report.passed,failures:report.failures.length}))
  assert.deepEqual(report.failures,[])
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [dir,...extra]=process.argv.slice(2)
  assert.ok(dir&&!extra.length,'Supply an extracted flagships/ directory')
  await checkFocus(resolve(dir))
}
