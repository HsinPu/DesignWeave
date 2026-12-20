import {ensure,digest} from './spec-model.mjs'
import {withPage} from './qa-browser.mjs'
import {driver} from './qa-plan.mjs'
import {inspectDocument} from './op-document.mjs'

function state(rings=[]){
  const inventory=[...document.querySelectorAll('a,button,input,textarea,select,summary,[role],[aria-live],[data-id]')]
  const controls=inventory.map(e=>[e.localName,e.id,e.dataset.id,e.innerText?.trim(),e.value,e.checked,e.disabled,
    e.getAttribute('aria-pressed'),e.getAttribute('aria-expanded'),e.getAttribute('aria-selected'),e.checkVisibility()])
  const appearance=inventory.map(e=>{
    const s=getComputedStyle(e)
    const ring=rings.length&&e.matches(':focus-visible')&&rings.find(r=>e.matches(r.key))
    const known=ring&&(s.outlineStyle==='none'||s.outlineStyle==='solid'&&s.outlineColor===ring.color&&s.outlineWidth===ring.width)
    return [s.backgroundColor,s.backgroundImage,s.borderRadius,s.fontFamily,s.opacity,s.visibility,s.pointerEvents,
      s.filter,s.transform,s.boxShadow,known?'measured-ring':s.outlineStyle,s.outlineOffset,e.matches('button,a,input,select,[role=button]')?s.color:null]
  })
  const store=s=>Object.keys(s).sort().map(k=>[k,s.getItem(k)])
  return {path:location.pathname+location.search+location.hash,text:document.body.innerText.replace(/\s+/g,' ').trim(),
    controls,appearance,persistent:store(localStorage),session:store(sessionStorage),
    focus:inventory.indexOf(document.activeElement),scrollX:document.documentElement.scrollWidth>innerWidth+1}
}
const functional=a=>digest({...a,appearance:null,focus:null})
const keyFor=c=>digest([c.key,c.name,c.role,c.record,c.type,c.disabled])
// Native radio groups expose one Tab stop. Follow actual arrow navigation, without
// injecting focus, changing tabindex or setting the checked property in page code.
async function reach(page,el,radio){
  const seen=new Set()
  for(let n=0;n<60;n++){
    const position=await el.evaluate((e,group)=>{
      const a=document.activeElement
      if(a===e)return 'target'
      return group&&a instanceof HTMLInputElement&&a.type==='radio'&&e.name&&a.name===e.name&&
        e.form===a.form&&e.getRootNode()===a.getRootNode()?Array.from(document.querySelectorAll('input')).indexOf(a):null
    },radio)
    if(position==='target')return !!seen.size
    ensure(!seen.size||position!==null,'Radio navigation left its group')
    if(position!==null){
      ensure(position>=0&&!seen.has(position),'Radio selection is trapped')
      seen.add(position)
    }
    await page.keyboard.press(position!==null?'ArrowRight':'Tab')
  }
  throw new Error('Unreachable keyboard control')
}
async function activate(page,c,method){
  const el=page.locator(c.key)
  ensure(await el.count()===1&&await el.isVisible(),'Missing or ambiguous control')
  if(c.disabled){
    ensure(await el.isDisabled(),'Disabled controls must stay disabled')
    return
  }
  const key=method==='keyboard'
  const radio=c.type==='radio'&&c.tag==='input'
  const selected=radio&&await el.isChecked()
  const moved=key&&await reach(page,el,radio)
  if(moved){
    ensure(radio&&await el.isChecked(),'Radio did not become selected')
    return false
  }
  if(c.tag==='select'){
    const {before,index}=await el.evaluate(e=>{
      const selected=e.selectedIndex
      const choices=Array.from(e.options).map((o,i)=>!o.matches(':disabled')&&!o.hidden&&i!==selected?i:-1).filter(i=>i>=0)
      return {before:selected,index:choices.find(i=>i>selected)??choices.at(-1)}
    })
    ensure(index>=0,'No testable choice')
    if(key)await el.press(index>before?'ArrowDown':'ArrowUp')
    else{
      if(method==='touch')await el.tap()
      else await el.click()
      await page.keyboard.press('Escape')
      await el.selectOption({index})
    }
    ensure(await el.evaluate(e=>e.selectedIndex)===index,'Native selection did not reach the expected choice')
  }else if(c.tag==='textarea'||c.tag==='input'&&['search','text','number','email','tel','url'].includes(c.type)){
    const sample=({number:'2',email:'qa@example.invalid',url:'https://example.invalid',tel:'123456'})[c.type]||'Test'
    if(key){await el.press('ControlOrMeta+A');await page.keyboard.type(sample)}
    else{
      if(method==='touch')await el.tap()
      else await el.click()
      await el.fill(sample)
    }
    if(c.type==='search')await el.press('Enter')
  }else{
    ensure(c.tag!=='input'||['checkbox','radio','reset','submit','button'].includes(c.type),'Needs a dedicated input fixture')
    if(key)await el.press(['checkbox','radio','switch'].includes(c.type||c.role)?'Space':'Enter')
    else if(method==='touch')await el.tap()
    else await el.click()
  }
  if(radio)ensure(await el.isChecked(),'Radio lost its selection')
  return selected
}
function contract(ctx){
  const scripts=[...ctx.tree.sources].filter(([f])=>/\.(?:[cm]?[jt]sx?|html?)$/.test(f)).map(([,b])=>b.toString()).join('\n')
  const events=[...new Set([...scripts.matchAll(/new\s+CustomEvent\s*\(\s*['"]([a-z][\w:.-]*)['"]/gi)].map(m=>m[1]))]
  return {events,persistent:/\b(?:localStorage|sessionStorage)\b/.test(scripts)}
}
// Local test data only. Recognize explicit record keys or unique id rows.
// Keep values in memory, and fail closed on ambiguous cross-record mutations.
export function verifyRecord(before,after,record,known){
  if(!record||!known.has(record)||known.size<2)return
  const parse=value=>{
    if(value===undefined)return
    ensure(typeof value==='string'&&value.length<=512*1024,'Storage result requires manual verification')
    try{return JSON.parse(value)}catch{return value}
  }
  function rows(value){
    const out=new Map()
    if(Array.isArray(value)){
      for(const row of value){
        if(!row||typeof row!=='object'||!Object.hasOwn(row,'id')||!known.has(String(row.id)))continue
        const key=String(row.id)
        ensure(!out.has(key),'Duplicate record identity in stored result')
        out.set(key,digest(row))
      }
    }else if(value&&typeof value==='object'){
      for(const key of known)if(Object.hasOwn(value,key))out.set(key,digest(value[key]))
    }
    return out
  }
  for(const storage of ['persistent','session']){
    const old=new Map(before[storage]),current=new Map(after[storage])
    for(const slot of new Set([...old.keys(),...current.keys()])){
      if(old.get(slot)===current.get(slot))continue
      if(known.has(slot))ensure(slot===record,'Another stored record changed')
      const a=parse(old.get(slot)),b=parse(current.get(slot))
      const id=b&&typeof b==='object'&&Object.hasOwn(b,'id')?b.id:b
      if((typeof id==='string'||typeof id==='number')&&known.has(String(id)))
        ensure(record===String(id),'Stored selection targets another record')
      const left=rows(a),right=rows(b)
      for(const key of known)if(key!==record)ensure(left.get(key)===right.get(key),'Another stored record changed')
    }
  }
}
// Require a declared, local result region and a previously disabled reset.
// Visible data identity must come from the selected record or option itself.
function controlledResult(e,key){
  const id=e.getAttribute('aria-controls')
  if(!id||/\s/.test(id))return false
  const matches=document.querySelectorAll('#'+CSS.escape(id))
  const box=matches[0],reset=document.querySelector(key)
  if(matches.length!==1||!reset||!box.contains(reset)||reset.form&&reset.type==='submit')return false
  const outputs=Array.from(box.querySelectorAll('output')).filter(n=>n.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))
  if(outputs.length!==1)return false
  if(e.hasAttribute('aria-pressed')&&e.getAttribute('aria-pressed')!=='true')return false
  const byControl=n=>n.closest('[data-id],[data-key],[data-host],[data-sample],[data-device]')
  const choices=e instanceof HTMLSelectElement?Array.from(e.options):
    Array.from(document.querySelectorAll('[aria-controls]')).filter(n=>n.getAttribute('aria-controls')===id).map(byControl).filter(Boolean)
  const row=e instanceof HTMLSelectElement?e.selectedOptions[0]:byControl(e)
  if(!row||choices.length<2)return false
  const words=new Set(outputs[0].innerText.match(/[\p{L}\p{N}_:-]+/gu)||[])
  let distinct=false
  for(const k of ['id','key','host','sample','device']){
    const value=row.dataset[k]
    if(!value)continue
    if(!words.has(value))return false
    const other=new Set(choices.map(n=>n.dataset[k]).filter(v=>v&&v!==value))
    if(other.size)distinct=true
    for(const token of other)if(words.has(token))return false
  }
  return distinct
}
async function exercise(ctx,env,c,method,policy,branch='primary'){
  const {point}=env
  const run=await withPage(env,async({page,ready})=>{
    const events=[]
    if(policy.events.length){
      await page.exposeFunction('__opCapture',(name,data)=>{if(events.length<=100)events.push([name,data])})
      await page.evaluate(names=>{
        for(const n of names)document.addEventListener(n,e=>window.__opCapture(n,e.detail),true)
      },policy.events)
    }
    // Appearance changes are compared separately by verifyStates and exact protected pixel checks.
    const rings=policy.rings.filter(r=>r.point===point.id)
    const snapshot=()=>page.evaluate(state,rings)
    const start=await snapshot()
    if(!c)return {start:digest(start)}
    const changes=[],covers=[]
    const ids=new Set(env.frame.controls.map(v=>v.record).filter(Boolean))
    const perform=async item=>{
      await ctx.access.check('measure')
      const old=await snapshot(),prior=events.length
      const reselected=await activate(page,item,method)
      await ready('body')
      const next=await snapshot(),sent=events.slice(prior)
      ensure(!next.scrollX||old.scrollX,'Overflow after interaction')
      const effect=functional(old)!==functional(next)
      if(item.href){
        const url=new URL(item.href)
        ensure(page.url()===url.href,'Wrong route after activation')
      }else if(!item.disabled)ensure(effect||sent.length>0||reselected===true,'No verifiable action result')
      ensure(new Set(sent.map(e=>digest(e))).size===sent.length,'Repeated event during one action')
      if(item.disabled)ensure(!effect&&!sent.length,'Disabled control sent a result')
      const intended=c.record||item.record
      if(intended){
        ensure(!item.record||item.record===intended,'Dialog changed the selected record')
        const seen=new Set()
        for(const [name,detail] of sent)if(detail&&Object.hasOwn(detail,'id')){
          ensure(String(detail.id)===intended,'Wrong record targeted')
          ensure(!seen.has(name),'Repeated event for a single record')
          seen.add(name)
        }
        verifyRecord(old,next,intended,ids)
      }
      covers.push(item.key)
      changes.push({control:keyFor(item),state:digest(next),effect,events:digest(events)})
      return next
    }
    let next=await perform(c),fork=false,resetSelection=false
    if(!c.disabled&&!c.href){
      const active=await page.evaluate(inspectDocument)
      const known=new Set(env.frame.controls.filter(x=>!x.disabled).map(keyFor))
      const opened=active.controls.filter(x=>!x.disabled&&!known.has(keyFor(x))&&x.key!==c.key)
      const reset=opened.length===1&&opened.find(x=>x.tag==='button'&&!x.href&&
        /^(?:clear selection|reset selection|back to (?:latest|default)(?: [a-z]+)?|清除選取|清除選擇|取消選取|返回(?:最新|預設)(?:讀值|資料|項目|值)?)$/i.test(x.name)&&
        env.frame.controls.some(y=>y.disabled&&y.key===x.key&&y.name===x.name&&y.tag===x.tag&&y.type===x.type))
      if(reset){
        ensure(await page.locator(c.key).evaluate(controlledResult,reset.key),'Controlled result lacks a matching record identity')
        const restored=await perform(reset)
        ensure(functional(start)===functional(restored)&&await page.locator(c.key).evaluate(e=>e===document.activeElement),
          'Selection reset failed to restore the original view and focus')
        next=restored
        resetSelection=true
      }
      const cancel=opened.find(x=>/^(cancel|close|dismiss|back|取消|關閉|返回)$/i.test(x.name))
      const confirm=opened.find(x=>/^(confirm|save|ok|apply|approve|accept|確定|確認|儲存|套用|核准|同意|送出)(?:\s|$)/i.test(x.name))
      ensure(opened.every(x=>x===cancel||x===confirm||x===reset)&&(!confirm||cancel),'New branch needs separate replay')
      if(confirm){
        const paired=await page.locator(cancel.key).evaluate((button,other)=>{
          const box=button.closest('dialog[open],[role=dialog],[role=alertdialog]')
          return !!box&&box.contains(document.querySelector(other))
        },confirm.key)
        ensure(paired&&[cancel,confirm].every(v=>v.tag==='button'&&!v.href&&!v.disabled),'Ambiguous dialog actions')
        fork=branch==='primary'
      }else ensure(branch==='primary','Confirmation path disappeared')
      if(cancel){
        ensure(digest([next.persistent,next.session])===digest([start.persistent,start.session]),'Opening the dialog changed data')
        const accept=branch==='confirm'
        const eventStart=events.length
        let closed
        if(branch==='escape'){
          await ctx.access.check('measure')
          await page.keyboard.press('Escape')
          await ready('body')
          closed=await snapshot()
          changes.push({action:'escape',state:digest(closed),events:digest(events)})
        }else closed=await perform(accept?confirm:cancel)
        if(!accept){
          ensure(events.slice(eventStart).every(([name])=>/(?:^|[:-])(?:cancel(?:led|ed)?|dismiss(?:ed)?|close(?:d)?)$/i.test(name)),
            'Unverified event during cancellation')
          ensure(digest([closed.persistent,closed.session])===digest([start.persistent,start.session]),'Cancel changed persisted data')
          if(confirm)ensure(functional(start)===functional(closed),'Cancel changed the visible result or control state')
        }else{
          const confirmed=changes.at(-1).events!==changes.at(-2).events||functional(closed)!==functional(start)
          ensure(confirmed,'Confirmation had no independent result')
        }
        ensure(!await page.locator(cancel.key).isVisible()&&(!confirm||!await page.locator(confirm.key).isVisible()),
          'Dialog did not close')
        if(confirm){
          ensure(await page.locator(c.key).evaluate(e=>e===document.activeElement),'Focus did not return to the initiating control')
          const final=await page.evaluate(inspectDocument)
          ensure(!final.controls.some(x=>!x.disabled&&!known.has(keyFor(x))&&x.key!==c.key),'New branch after dialog')
        }
        next=closed
      }
      if(c.type==='search'){
        await page.locator(c.key).fill('')
        await ready('body')
        changes.push({reset:digest(await snapshot())})
      }
    }
    if(policy.persistent||digest(start.persistent)!==digest(next.persistent)){
      await page.reload()
      await ready('body')
      const reloaded=await snapshot()
      for(const key of ['persistent','session'])if(digest(start[key])!==digest(next[key]))
        ensure(digest(reloaded[key])===digest(next[key]),'Stored result did not survive reload')
      changes.push({reload:digest(reloaded)})
    }
    ensure(events.length<=100,'Event limit exceeded')
    return {start:digest(start),changes,covers,events:digest(events),fork,resetSelection}
  })
  ensure(!run.gaps.length,'Unverified operation: '+run.gaps.join(', '))
  const row={at:point.id,key:c?.key||'page',method,...run.result.covers?{covers:run.result.covers}:{},proof:digest(run.result)}
  if(c?.tag==='select'&&method!=='keyboard')row.nativePicker='simulated'
  if(run.result.resetSelection)row.branch='reset'
  if(branch!=='primary')return {...row,branch,initial:digest([run.result.start,run.result.changes[0]])}
  if(run.result.fork){
    // Confirm from a fresh context with the identical opener state, never after a cancellation.
    const branches=[{...row,branch:'cancel'}]
    for(const action of method==='keyboard'?['confirm','escape']:['confirm']){
      const {initial,...other}=await exercise(ctx,env,c,method,policy,action)
      ensure(initial===digest([run.result.start,run.result.changes[0]]),'Unstable dialog baseline')
      branches.push(other)
    }
    return branches
  }
  return row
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
export const restoredRings=ctx=>ctx.optimization?.restoredRings??(ctx.style?.targets||[]).filter(t=>t.restoreRing)
  .flatMap(t=>t.observations.map(o=>({point:o.point,key:o.key,...t.restoreRing})))
export async function replayOperations(ctx,view,origin,frames,phase='measure'){
  const jobs=tasksFor(frames)
  ensure(jobs.length&&jobs.length<=800,'Operation matrix incomplete or too large')
  const policy=contract(ctx),browser=await driver(ctx.driverRoot).chromium.launch()
  policy.rings=restoredRings(ctx)
  let cursor=0
  const slots=new Array(jobs.length)
  const access={check:()=>ctx.access.check(phase)}
  const taskContext={access}
  async function worker(){
    while(cursor<jobs.length){
      const i=cursor++,{frame,c,method}=jobs[i]
      const point={...frame.point,input:method==='touch'?'touch':'pointer'}
      try{
        ensure(!ctx.deadline||Date.now()<ctx.deadline,'Operation deadline reached')
        await access.check()
        slots[i]=await exercise(taskContext,{browser,point,assets:view.assets,plan:ctx.discovery,frame,origin},c,method,policy)
      }catch(error){
        slots[i]={at:point.id,key:c?.key||'page',method,missing:error.message.split('\n')[0].slice(0,160)}
      }
    }
  }
  try{await Promise.all(Array.from({length:Math.min(4,jobs.length)},worker))}
  finally{await browser.close()}
  const tests=slots.flat()
  ensure(tests.length<=800,'Dialog matrix exceeds the operation budget')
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
    const key={at:b.at,key:b.key,method:b.method,...b.branch?{branch:b.branch}:{}}
    if(!a?.proof||!b.proof)missing.push({...key,reason:a?.missing||b.missing||'not-run'})
    else if(digest(a)!==digest(b))changed.push(key)
  }
  if(!reference.tests.length||current.tests.length!==reference.tests.length||reference.hash!==digest(reference.tests)||
    current.hash!==digest(current.tests))missing.push({reason:'matrix-mismatch'})
  return {passed:!missing.length&&!changed.length,total:reference.tests.length,missing,changed}
}
