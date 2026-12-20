import {digest,sha,ensure,fields,text,isId} from './spec-model.mjs'
import {isolate,observePage,settle,fromURL,routeURL} from './sr-browser.mjs'
import {step} from './check.mjs'

const assertions=new Set(['text','count','value','attribute','checked','visible','hidden','url'])
const operations=new Set(['click','fill','select','tabTo','press','back','reload'])
const mutation=/delete|remove|付款|支付|刪除|checkout|pay\b|upload|寄送|通知|transfer|submit|sign.in|register|login|logout|password|登入|登出|匯款|上傳/i
export const functional=c=>!c.disabled&&!['hidden','reset'].includes(c.type)
export const identity=c=>digest([c.tag,c.role,c.id,c.row,c.name,c.field,c.href,c.type])
const within=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi
function instruction(row){
  ensure(Array.isArray(row)&&row.length>=1&&row.length<=4,'Invalid instruction')
  const [op,selector,value]=row
  ensure(assertions.has(op)||operations.has(op),'Unknown interaction')
  if(['reload','back'].includes(op))ensure(row.length===1,'Unexpected navigation input')
  else text(selector,'selector',400)
  if(op==='press')ensure(/^(?:Enter|Space|Tab|Escape|Arrow(?:Up|Down|Left|Right)|Home|End)$/.test(value),'Unsupported key')
  if(['click','fill','select','press','tabTo','visible','hidden','url'].includes(op))
    ensure(row.length===(['fill','select','press'].includes(op)?3:2),'Invalid action parameters')
  if(op==='url')routeURL(selector)
  if(['text','value','count','checked','attribute'].includes(op))ensure(row.length===(op==='attribute'?4:3),'Missing assertion value')
  for(const v of row)ensure(v===null||typeof v==='boolean'||Number.isFinite(v)||typeof v==='string'&&v.length<=512,'Invalid step value')
  return row
}
export function validateTasks(tasks,graph){
  ensure(Array.isArray(tasks)&&tasks.length<=90&&new Set(tasks.map(t=>t.id)).size===tasks.length,'Unique bounded tasks required')
  const facts=new Map(graph.files.flatMap(f=>f.facts.map(e=>[e.id,f.file])))
  for(const t of tasks){
    fields(t,'id path role goal branch steps counter proof mocks fields sources','task')
    ensure(isId(t.id),'Invalid task id')
    text(t.goal,'goal',300);text(t.role,'role',60);text(t.branch,'branch',100)
    routeURL(t.path)
    ensure(graph.entries.includes(t.path.split(/[?#]/)[0]),'Task needs a known entry')
    ensure(Array.isArray(t.sources)&&t.sources.length>0&&t.sources.length<=50&&t.sources.every(id=>facts.has(id)),'Unknown source witness')
    ensure(Array.isArray(t.steps)&&within(t.steps.length,1,50),'Task length')
    t.steps.forEach(instruction)
    ensure(Array.isArray(t.proof)&&t.proof.length&&t.proof.every(i=>within(i,1,t.steps.length)&&assertions.has(t.steps[i-1][0])),
      'Observable result required')
    if(t.fields)ensure(Array.isArray(t.fields)&&t.fields.length<=32&&t.fields.every(k=>typeof k==='string'&&
      graph.files.some(f=>f.fields?.includes(k))),'Unknown data field')
    if(t.steps.some(([op])=>operations.has(op))){
      const c=t.counter
      fields(c,'step instead failsAt mocks','counterexample')
      ensure(within(c.step,1,t.steps.length)&&t.proof.includes(c.failsAt)&&c.failsAt>c.step&&
        operations.has(t.steps[c.step-1][0])&&operations.has(instruction(c.instead)[0])&&
        digest(c.instead)!==digest(t.steps[c.step-1]),'Counterexample must challenge a named outcome')
      ensure(['text','value','attribute','checked','count','url'].includes(t.steps[c.failsAt-1][0]),'Counterexample must challenge a measured value')
    }else ensure(!t.counter,'Unexpected counterexample')
    ensure(!t.mocks||Array.isArray(t.mocks)&&t.mocks.length<=40,'Mock budget exceeded')
    ensure(!t.counter?.mocks||Array.isArray(t.counter.mocks)&&t.counter.mocks.length<=40,'Counter mock budget exceeded')
    for(const m of [...t.mocks||[],...t.counter?.mocks||[]]){
      fields(m,'url method body response status delay abort','isolated response')
      ensure(/^\/(?!\/)[^\\#\s]{1,300}$/.test(m.url)&&['GET','POST','PUT','PATCH','DELETE'].includes(m.method)&&
        (!m.status||within(m.status,200,599)&&!(m.status>=300&&m.status<400))&&(!m.delay||within(m.delay,0,1000))&&
        (!m.body||typeof m.body==='string')&&Buffer.byteLength(JSON.stringify(m))<32000,'Invalid isolated response')
    }
  }
}
async function execute(page,row,timeout,frame=page){
  const [op,selector]=row
  if(op==='back')return page.goBack({waitUntil:'load'})
  if(op==='reload')return page.reload({waitUntil:'load'})
  if(op==='url'){ensure(fromURL(page.url())===selector,'Outcome did not match: url');return}
  if(op==='fill')ensure(!await frame.locator(selector).evaluate(el=>el.matches('input[type=file],input[type=password]')),'Private input')
  if(op==='press'||op==='tabTo'){
    const target=frame.locator(selector)
    // document.activeElement is the host outside an open shadow tree.
    if(await target.evaluate(e=>e.getRootNode()!==document)){
      if(op==='press'){
        ensure(await target.evaluate(e=>e.getRootNode().activeElement===e),'Key target does not have focus')
        return page.keyboard.press(row[2])
      }
      for(let i=0;i<60;i++){
        await page.keyboard.press('Tab')
        if(await target.evaluate(e=>e.getRootNode().activeElement===e)){
          ensure(await target.evaluate(e=>{
            const s=getComputedStyle(e),b=e.getBoundingClientRect()
            const x=b.left+b.width/2,y=b.top+b.height/2
            let hit=document.elementFromPoint(x,y)
            while(hit?.shadowRoot){
              const child=hit.shadowRoot.elementFromPoint(x,y)
              if(!child||child===hit)break
              hit=child
            }
            return e.contains(hit)&&b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&
              e.matches(':focus-visible')&&((s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0&&
              s.outlineColor!=='rgba(0, 0, 0, 0)')||s.boxShadow!=='none')
          }),'Focus inside the component is obscured or invisible')
          return
        }
      }
      throw Error('Keyboard navigation did not reach the component')
    }
  }
  await step(frame,row,timeout)
}
// Re-read the actual assertion after the wait, also on a negative. A missing target is not a wrong value.
async function readback(page,row){
  const [op,selector,field]=row
  if(op==='url')return fromURL(page.url())
  const target=page.locator(selector)
  if(op==='count')return target.count()
  if(op==='visible'||op==='hidden')return (await target.isVisible())===(op==='visible')
  ensure(await target.count()===1,'Unobservable result for '+op)
  if(op==='text'){
    ensure(await target.isVisible(),'Cannot compare invisible results')
    return (await target.innerText()).trim()
  }
  if(op==='attribute')return target.getAttribute(field)
  if(op==='checked')return target.isChecked()
  ensure(op==='value'&&!await target.evaluate(e=>e.matches('input[type=password],input[type=file]')),'Private result')
  return target.inputValue()
}
function observed(row,value,negative=false){
  const [op,selector,field,expected]=row
  const wanted=op==='url'?selector:op==='attribute'?expected:['visible','hidden'].includes(op)?true:field
  ensure((value===wanted)!==negative,'Assertion changed before readback')
  const secret=/password|secret|authorization|token|api.key|密碼|金鑰/i.test(selector+' '+(op==='attribute'?field:''))
  return {op,actual:secret||String(value).length>512?{hidden:true,sha:digest(value)}:value}
}
export async function replayTask(browser,view,t,point={},counter=false,witness){
  const path=t.path,timeout=point.timeout??2200
  const recipe={...point,path,timeout,mocks:(counter?t.counter.mocks:undefined)??t.mocks??[]}
  const out=await isolate(browser,view,recipe,async(page,env)=>{
    const before=await observePage(page),trace=[],used=[]
    let rejected=false,alternative=null
    for(const [idx,row] of t.steps.entries()){
      const i=idx+1,cmd=counter&&t.counter.step===i?t.counter.instead:row
      if(operations.has(cmd[0])&&!['back','reload'].includes(cmd[0])){
        const locator=page.locator(cmd[1])
        if(await locator.count()===1)used.push(await locator.evaluate(e=>e.id||e.getAttribute('data-id')||e.outerHTML.slice(0,120)))
      }
      const started=performance.now()
      try{await execute(page,cmd,counter?Math.min(timeout,450):timeout)}
      catch(err){
        if(counter&&i===t.counter.failsAt&&/^Outcome did not match: /.test(err.message)){
          alternative={i,...observed(cmd,await readback(page,cmd),true)}
          rejected=true
          break
        }
        throw Error('Task '+t.id+' failed at '+i+' ('+cmd[0]+')')
      }
      if(operations.has(cmd[0])){
        await settle(page)
        point.timing?.('interaction',performance.now()-started)
      }
      const obs=await observePage(page)
      ensure(!obs.gaps.length,'Unverified task state')
      const result=t.proof.includes(i)?observed(cmd,await readback(page,cmd)):undefined
      trace.push({i,op:cmd[0],at:obs.path,proof:obs.proof,requests:env.calls.length,...result?{result}:{}})
      if(!counter&&witness&&t.proof.includes(i))await witness(page,obs,i,trace)
    }
    ensure(!counter||rejected,'Counterexample was accepted')
    return {before:before.proof,trace,rejected,alternative,used:used.map(sha),end:(await observePage(page)).proof}
  })
  ensure(!out.gaps.length,'Task has gaps: '+out.gaps.join(','))
  return {...out.result,calls:out.calls,loaded:out.loaded}
}
export async function proveTask(browser,view,t,point={},witness){
  const positive=await replayTask(browser,view,t,point,false,witness)
  const negative=t.counter?await replayTask(browser,view,t,point,true):null
  const signature=({before,trace,rejected,alternative,end,calls})=>({before,trace,rejected,alternative,end,calls})
  return {id:t.id,role:t.role,branch:t.branch,route:t.path,status:'confirmed',positive,negative,
    hash:digest([signature(positive),negative&&signature(negative)])}
}
function controlsOf(obs){
  return [obs,...obs.frames].flatMap(f=>f.controls.map(c=>({...c,frame:f.frame})))
}
export const controlsFor=controlsOf
export function automaticControls(obs,available){
  const controls=controlsOf(obs).filter(functional)
  return controls.map(c=>{
    const key=identity(c),same=controls.filter(o=>o.frame===c.frame&&identity(o)===key)
    let reason
    if(same.length!==1)reason='ambiguous control'
    else if(c.href&&c.tag==='a'){
      try{
        const path=fromURL(new URL(c.href,routeURL((c.frame?obs.frames[c.frame-1]:obs).path)))
        if(!available.has(path.split(/[?#]/)[0]))reason='unknown link'
      }catch{reason='external destination'}
    }else if(!['button','summary'].includes(c.tag)&&!['tab','button','switch'].includes(c.role)||c.form||mutation.test(c.name))
      reason='needs a bounded task'
    return {key,c,reason}
  })
}
export async function automaticProbe(browser,view,point,target,access,discover,witness){
  await access?.check('measure')
  const out=await isolate(browser,view,point,async page=>{
    for(const prior of target.history||[]){
      const state=await observePage(page)
      ensure(state.proof===prior.before,'Unstable state before interaction')
      const candidates=controlsOf(state).filter(c=>c.frame===prior.frame&&identity(c)===prior.key)
      ensure(candidates.length===1,'Unstable interaction history')
      await page.frames()[prior.frame].locator(candidates[0].selector).click()
      await settle(page)
    }
    const start=await observePage(page)
    const frame=page.frames()[target.c.frame]
    const current=controlsOf(start).filter(c=>c.frame===target.c.frame&&identity(c)===target.key)
    ensure(current.length===1,'Lost or duplicated control')
    const locator=frame.locator(current[0].selector)
    ensure(await locator.count()===1,'Need a stable control')
    const started=performance.now()
    await locator.click()
    await settle(page)
    point.timing?.('interaction',performance.now()-started)
    const end=await observePage(page)
    ensure(!end.gaps.length,'Unverified destination')
    if(current[0].href){
      const expected=new URL(current[0].href,routeURL(target.c.frame?start.frames[target.c.frame-1].path:start.path))
      ensure(frame.url()===expected.href,'Link did not reach the recorded destination')
      if(expected.hash&&!expected.hash.startsWith('#/')){
        const anchor=decodeURIComponent(expected.hash.slice(1))
        ensure(await frame.evaluate(a=>!!document.getElementById(a)||!!document.getElementsByName(a).length,anchor)||end.proof!==start.proof&&start.textHash!==end.textHash,
          'Missing fragment target')
      }
    }
    ensure(start.proof!==end.proof,'No observable outcome')
    await discover?.(start,end)
    if(witness)await witness(page,end)
    return {before:start.proof,after:end.proof,route:end.path,labels:end.titles.slice(0,4),changed:end.proof!==start.proof}
  })
  ensure(!out.gaps.length,'Unverified action: '+out.gaps.join(','))
  return {id:target.key,frame:target.c.frame,history:target.history||[],...out.result,calls:out.calls,loaded:out.loaded}
}
