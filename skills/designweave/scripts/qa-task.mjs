import {isDeepStrictEqual} from 'node:util'
import {step} from './check.mjs'
import {withPage} from './qa-browser.mjs'
import {finding} from './qa-layout.mjs'

// Use rendered text, not DOM source, aria metadata, private IDs or ordinal position.
export async function visibleTarget(page,t){
  const groups=page.locator(t.group)
  const matches=await groups.evaluateAll((els,label)=>{
    const norm=s=>s.normalize('NFKC').replace(/\s+/g,' ').trim()
    const query=norm(label),hits=[]
    for(const [i,e] of els.entries()){
      if(!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue
      const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT)
      let found=false
      while(w.nextNode()){
        const n=w.currentNode,a=n.parentElement,s=norm(n.data)
        if(!s.includes(query)||!a.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue
        const j=s.indexOf(query)
        if(/[a-z0-9_-]/i.test(query.at(0))&&/[a-z0-9_-]/i.test(s[j-1]||'')||
           /[a-z0-9_-]/i.test(query.at(-1))&&/[a-z0-9_-]/i.test(s[j+query.length]||''))continue
        const range=document.createRange()
        range.selectNodeContents(n)
        const b=range.getBoundingClientRect()
        if(b.width<=0||b.height<=0)continue
        let clipped=false
        for(let p=a;p;p=p.parentElement){
          const style=getComputedStyle(p),r=p.getBoundingClientRect()
          if(style.clipPath!=='none'||style.clip!=='auto'||parseFloat(style.fontSize)===0||
            /hidden|clip/.test(style.overflowX)&&(b.left<r.left-1||b.right>r.right+1)||
            /hidden|clip/.test(style.overflowY)&&(b.top<r.top-1||b.bottom>r.bottom+1))clipped=true
        }
        if(!clipped){found=true;break}
      }
      if(found)hits.push(i)
    }
    return hits
  },t.label)
  const result={matchingRows:matches.length,rows:await groups.count(),controls:0}
  if(matches.length!==1)return {result}
  const control=groups.nth(matches[0]).getByRole(t.role,{name:t.name,exact:true})
  result.controls=await control.count()
  if(result.controls!==1||!await control.isVisible())return {result}
  return {result,control}
}
async function path(ctx,method){
  const {c,task,page,timeout,events}=ctx
  const result={method,completed:0,rows:[]}
  const add=(id,status,why,target,actual,expected)=>result.rows.push(finding(id,status,why,{target},actual,expected))
  const t=task.target
  for(const [idx,instruction] of c.steps.entries()){
    const [op,selector]=instruction
    try{
      if(method!=='exact'&&idx+1===t.at){
        const {result:counts,control}=await visibleTarget(page,t)
        if(method==='visible')add('TXT-01',control?'passed':'failed','visible-choice',t.group,counts,1)
        if(!control){
          add('INT-01','unverified','no-unique-target',t.group)
          return result
        }
        const handle=await control.elementHandle()
        if(await page.locator(selector).count()!==1||!await page.locator(selector).evaluate((e,h)=>e===h,handle)){
          add('REG-01','failed','different-control',t.group)
          return result
        }
        if(method==='keyboard'){
          if(!await control.evaluate(e=>document.activeElement===e))await step(page,['tabTo',selector],timeout)
          await page.keyboard.press(t.keys||'Enter')
        }else if(ctx.touch)await control.tap()
        else await control.click()
      }else await step(page,instruction,timeout)
      result.completed++
    }catch{
      const key=method==='keyboard'&&idx+1===t?.at
      add(key?'A11Y-01':'REG-01','failed',key?'keyboard-activation':'step-'+(idx+1)+'-'+op,selector,method)
      return result
    }
  }
  if(task.feedback){
    const {selector,text}=task.feedback
    try{await step(page,['text',selector,text],timeout);add('INT-01','passed','feedback',selector)}
    catch{add('INT-01','failed','wrong-feedback',selector,method,text)}
  }else if(t)add('INT-01','passed','completed',t.group,method)
  for(const [name,details] of Object.entries(c.events||{})){
    const observed=events.get(name)
    add('REG-01',isDeepStrictEqual(observed,details)?'passed':'failed','event-payload-and-count',name,
      {method,count:observed.length,...ctx.masked?{}:{details:observed}},details)
  }
  add('REG-01','passed','outcome',c.id,method)
  return result
}
export async function replay(env){
  const task=env.plan.tasks.find(t=>t.id===env.point.case)
  const paths=[]
  for(const method of task.target?['exact','visible','keyboard']:['exact']){
    try{
      const {result,gaps,loaded}=await withPage(env,async ctx=>path({...ctx,masked:env.plan.data==='masked',touch:env.point.input==='touch'},method))
      if(gaps.length)result.rows.push(finding('REG-01','unverified','incomplete-resources',{},gaps))
      paths.push({...result,loaded,gaps})
    }catch{
      paths.push({method,completed:0,rows:[finding('REG-01','unverified','task-environment',{},method)]})
    }
  }
  return paths
}
