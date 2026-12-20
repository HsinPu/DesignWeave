import {ensure,digest} from './spec-model.mjs'
import {withPage} from './qa-browser.mjs'
import {driver} from './qa-plan.mjs'
import {inspectDocument} from './op-document.mjs'

function state(){
  const inventory=[...document.querySelectorAll('a,button,input,textarea,select,summary,[role],[aria-live],[data-id]')]
  const controls=inventory.map(e=>[e.localName,e.id,e.dataset.id,e.innerText?.trim(),e.value,e.checked,e.disabled,
    e.getAttribute('aria-pressed'),e.getAttribute('aria-expanded'),e.getAttribute('aria-selected'),e.checkVisibility()])
  const appearance=inventory.map(e=>{
    const s=getComputedStyle(e)
    return [s.backgroundColor,s.backgroundImage,s.borderRadius,s.fontFamily,s.opacity,s.visibility,s.pointerEvents,
      s.filter,s.transform,s.boxShadow,s.outlineStyle,s.outlineOffset,e.matches('button,a,input,select,[role=button]')?s.color:null]
  })
  const store=s=>Object.keys(s).sort().map(k=>[k,s.getItem(k)])
  return {path:location.pathname+location.search+location.hash,text:document.body.innerText.replace(/\s+/g,' ').trim(),
    controls,appearance,persistent:store(localStorage),session:store(sessionStorage),
    focus:inventory.indexOf(document.activeElement),scrollX:document.documentElement.scrollWidth>innerWidth+1}
}
const functional=a=>digest({...a,appearance:null,focus:null})
const keyFor=c=>digest([c.key,c.name,c.role,c.record,c.type,c.disabled])
async function activate(page,c,method){
  const el=page.locator(c.key)
  ensure(await el.count()===1&&await el.isVisible(),'Missing or ambiguous control')
  if(c.disabled){
    ensure(await el.isDisabled(),'Disabled controls must stay disabled')
    return
  }
  const key=method==='keyboard'
  if(key){
    let n=0
    while(!await el.evaluate(e=>document.activeElement===e)&&n++<60)await page.keyboard.press('Tab')
    ensure(await el.evaluate(e=>document.activeElement===e),'Unreachable keyboard control')
  }
  if(c.tag==='select'){
    const index=await el.evaluate(e=>Array.from(e.options).findIndex(o=>!o.disabled&&!o.selected))
    ensure(index>=0,'No testable choice')
    await el.selectOption({index})
  }else if(c.tag==='textarea'||c.tag==='input'&&['search','text','number','email','tel','url'].includes(c.type)){
    const sample=({number:'2',email:'qa@example.invalid',url:'https://example.invalid',tel:'123456'})[c.type]||'Test'
    if(key){await el.press('ControlOrMeta+A');await page.keyboard.type(sample)}
    else await el.fill(sample)
    if(c.type==='search')await el.press('Enter')
  }else{
    ensure(c.tag!=='input'||['checkbox','radio','reset','submit','button'].includes(c.type),'Needs a dedicated input fixture')
    if(key)await el.press(['checkbox','radio','switch'].includes(c.type||c.role)?'Space':'Enter')
    else if(method==='touch')await el.tap()
    else await el.click()
  }
}
function contract(ctx){
  const scripts=[...ctx.tree.sources].filter(([f])=>/\.(?:[cm]?[jt]sx?|html?)$/.test(f)).map(([,b])=>b.toString()).join('\n')
  const events=[...new Set([...scripts.matchAll(/new\s+CustomEvent\s*\(\s*['"]([a-z][\w:.-]*)['"]/gi)].map(m=>m[1]))]
  return {events,persistent:/\b(?:localStorage|sessionStorage)\b/.test(scripts)}
}
async function exercise(ctx,env,c,method,policy){
  const {point}=env
  const run=await withPage(env,async({page,ready})=>{
    const events=[]
    if(policy.events.length){
      await page.exposeFunction('__opCapture',(name,data)=>{if(events.length<=100)events.push([name,data])})
      await page.evaluate(names=>{
        for(const n of names)document.addEventListener(n,e=>window.__opCapture(n,e.detail),true)
      },policy.events)
    }
    const start=await page.evaluate(state)
    if(!c)return {start:digest(start)}
    const changes=[],covers=[]
    const perform=async item=>{
      await ctx.access.check('measure')
      const old=await page.evaluate(state),prior=events.length
      await activate(page,item,method)
      await ready('body')
      const next=await page.evaluate(state),sent=events.slice(prior)
      ensure(!next.scrollX||old.scrollX,'Overflow after interaction')
      const effect=functional(old)!==functional(next)
      if(item.href){
        const url=new URL(item.href)
        ensure(page.url()===url.href,'Wrong route after activation')
      }else if(!item.disabled)ensure(effect||sent.length>0,'No verifiable action result')
      ensure(new Set(sent.map(e=>digest(e))).size===sent.length,'Repeated event during one action')
      if(item.disabled)ensure(!effect&&!sent.length,'Disabled control sent a result')
      if(item.record){
        for(const [,detail] of sent)if(detail&&Object.hasOwn(detail,'id'))
          ensure(String(detail.id)===item.record,'Wrong record targeted')
      }
      covers.push(item.key)
      changes.push({control:keyFor(item),state:digest(next),effect,events:digest(events)})
      return next
    }
    const next=await perform(c)
    if(!c.disabled&&!c.href){
      const active=await page.evaluate(inspectDocument)
      const known=new Set(env.frame.controls.filter(x=>!x.disabled).map(keyFor))
      const opened=active.controls.filter(x=>!x.disabled&&!known.has(keyFor(x))&&x.key!==c.key)
      const cancel=opened.find(x=>/^(cancel|close|dismiss|back|undo|取消|關閉|返回|復原)$/i.test(x.name))
      if(cancel){
        const cancelled=await perform(cancel)
        ensure(digest([cancelled.persistent,cancelled.session])===digest([start.persistent,start.session]),'Cancel changed persisted data')
        ensure(!await page.locator(cancel.key).isVisible(),'Cancel failed to close the interaction')
      }
      const remaining=opened.filter(x=>x!==cancel)
      ensure(!remaining.length,'New branch needs separate replay')
      if(c.type==='search'){
        await page.locator(c.key).fill('')
        await ready('body')
        changes.push({reset:digest(await page.evaluate(state))})
      }
    }
    if(policy.persistent||digest(start.persistent)!==digest(next.persistent)){
      await page.reload()
      await ready('body')
      changes.push({reload:digest(await page.evaluate(state))})
    }
    ensure(events.length<=100,'Event limit exceeded')
    return {start:digest(start),changes,covers,events:digest(events)}
  })
  ensure(!run.gaps.length,'Unverified operation: '+run.gaps.join(', '))
  return {at:point.id,key:c?.key||'page',method,...run.result.covers?{covers:run.result.covers}:{},proof:digest(run.result)}
}
export function tasksFor(frames){
  const tasks=[]
  for(const frame of frames){
    tasks.push({frame,c:null,method:'open'})
    for(const c of frame.controls){
      tasks.push({frame,c,method:'pointer'})
      if(!c.disabled){
        tasks.push({frame,c,method:'keyboard'})
        if(frame.point.size[0]<500)tasks.push({frame,c,method:'touch'})
      }
    }
  }
  return tasks
}
export async function replayOperations(ctx,view,origin,frames,phase='measure'){
  const jobs=tasksFor(frames)
  ensure(jobs.length&&jobs.length<=800,'Operation matrix incomplete or too large')
  const policy=contract(ctx),browser=await driver(ctx.driverRoot).chromium.launch()
  let cursor=0
  const tests=new Array(jobs.length)
  const access={check:()=>ctx.access.check(phase)}
  const taskContext={access}
  async function worker(){
    while(cursor<jobs.length){
      const i=cursor++,{frame,c,method}=jobs[i]
      const point={...frame.point,input:method==='touch'?'touch':'pointer'}
      try{
        ensure(!ctx.deadline||Date.now()<ctx.deadline,'Operation deadline reached')
        await access.check()
        tests[i]=await exercise(taskContext,{browser,point,assets:view.assets,plan:ctx.discovery,frame,origin},c,method,policy)
      }catch(error){
        tests[i]={at:point.id,key:c?.key||'page',method,missing:error.message.split('\n')[0].slice(0,160)}
      }
    }
  }
  try{await Promise.all(Array.from({length:Math.min(4,jobs.length)},worker))}
  finally{await browser.close()}
  // A hidden control must be exercised on another applicable view or exposed by a replay.
  const routes=new Map(frames.map(f=>[f.point.id,f.point.route]))
  for(const f of frames){
    const seen=new Set(tests.filter(r=>r.proof&&routes.get(r.at)===f.point.route).flatMap(r=>r.covers||[]))
    const untested=f.hiddenActions.filter(k=>!seen.has(k))
    if(untested.length){
      const record=tests.find(r=>r.at===f.point.id&&r.method==='open')
      delete record.proof
      record.missing='Unverified hidden controls: '+untested.slice(0,4).join(', ')
    }
  }
  const total=tests.length,verified=tests.filter(r=>r.proof).length
  return {hash:digest(tests),total,verified,tests}
}
export function compareOperations(reference,current){
  const missing=[],changed=[]
  for(const [i,b] of reference.tests.entries()){
    const a=current.tests[i]
    const key={at:b.at,key:b.key,method:b.method}
    if(!a?.proof||!b.proof)missing.push({...key,reason:a?.missing||b.missing||'not-run'})
    else if(digest(a)!==digest(b))changed.push(key)
  }
  if(!reference.tests.length||current.tests.length!==reference.tests.length||reference.hash!==digest(reference.tests)||
    current.hash!==digest(current.tests))missing.push({reason:'matrix-mismatch'})
  return {passed:!missing.length&&!changed.length,total:reference.tests.length,missing,changed}
}
