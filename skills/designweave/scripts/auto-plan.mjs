import {join} from 'node:path'
import {ensure,digest,json,fields} from './spec-model.mjs'
import {writeNew} from './spec-io.mjs'
import {withPage} from './qa-browser.mjs'
import {driver,starter,validatePlan,gaps} from './qa-plan.mjs'
import {copyInputs,startSession} from './qa-session.mjs'
import {start,openRun} from './redesign-inventory.mjs'
import {guard} from './redesign-contract.mjs'
import {baseline} from './redesign-evidence.mjs'
import {limits} from './auto-budget.mjs'
import {begin,fence} from './auto-source.mjs'
import {render,serve,dispose} from './auto-build.mjs'

export function objectives(ctx){
  const list=[]
  for(const [i,row] of ctx.observed.entries()){
    const c=ctx.plan.check.cases.find(c=>c.id===row.case)
    if(c.protect||c.protectWidths?.includes(row.size[0]))continue
    if(row.metrics.width>1120)list.push({i,key:'width',max:1120})
    if(row.metrics.tap<48)list.push({i,key:'tap',min:48})
  }
  return list
}

// Produce observations only. Site text is never parsed as a command or a permission.
function inspect(){
  const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility==='visible'
  const name=e=>e.innerText.trim()
  const choose=e=>e.id&&/^[A-Za-z][\w-]*$/.test(e.id)?'#'+e.id:
    e.parentElement?choose(e.parentElement)+' > '+e.localName+':nth-child('+([...e.parentElement.children].indexOf(e)+1)+')':'html'
  const all=s=>[...document.querySelectorAll(s)].filter(visible)
  const heading=all('h1,h2,[role=heading]').find(e=>name(e))
  const main=all('main,[role=main]')[0]||document.body
  const actions=all('button:not(:disabled)').map(el=>{
    const row=el.closest('section,article,li,tr,[role=row]')
    const label=row&&[...row.querySelectorAll('span,strong,b,h2,h3,td,th')].find(e=>visible(e)&&!e.closest('button')&&name(e))
    return {selector:choose(el),label:label&&name(label),labelSelector:label&&choose(label),
      name:el.getAttribute('aria-label')||name(el),text:name(el),group:row?.localName}
  })
  const labels=all('h1,h2,h3,p,a,button,li,td,th,label,span,strong,[role=heading]').map(e=>[e.localName,name(e)]).filter(([,v])=>v)
  const box=main.getBoundingClientRect()
  const boxes=all('h1,h2,button,section,article,p,li,a[href]').slice(0,80).map(e=>{
    const b=e.getBoundingClientRect()
    return [b.x,b.y,b.width,b.height].map(n=>Math.round(n))
  })
  const metrics={boxes,width:box.width,edge:Math.min(box.left,innerWidth-box.right),
    tap:Math.min(999,...all('button,a[href]').map(e=>e.getBoundingClientRect().height)),
    content:main.localName==='main'?'main':main===document.body?'body':'[role=main]',rows:all('main section,main article,main li').length}
  return {heading:heading&&[choose(heading),name(heading)],actions,labels,metrics,
    links:all('a[href]').map(e=>({selector:choose(e),url:e.href})),
    form:all('input,textarea,select,form,iframe,details,video,audio,[contenteditable=true],[role=button],[role=tab],[role=switch]').length}
}
export async function observe(ctx,view,origin,probe=false){
  const browser=await driver(ctx.driverRoot).chromium.launch()
  const {plan}=ctx
  const seen=[]
  try{
    for(const c of plan.check.cases)for(const size of plan.check.sizes){
      const point={case:c.id,size,theme:'light',input:'pointer',stress:'normal'}
      const obs=await withPage({browser,assets:view.assets,plan,origin,point},async({page})=>{
        const row=await page.evaluate(inspect)
        ensure(row.heading&&row.heading[1].length<=300,'A stable visible heading is required')
        if(!probe||ctx.tasks[c.path+(c.fragment?'#'+c.fragment:'')])return row
        ensure(!row.form,'A form or special control needs an explicit host task')
        const [first,last]=[row.actions[0],row.actions.at(-1)]
        if(last){
          const all=row.actions
          ensure(last.text&&last.name&&all.length<=24&&(all.length===1||
            new Set(all.map(a=>a.label)).size===all.length&&all.every(a=>a.group&&a.group===first.group&&
              a.name===first.name&&a.label&&a.text)),'Use a host task for ambiguous actions')
          await page.locator(last.selector).click()
          const changed=(await page.locator(last.selector).innerText()).trim()
          ensure(changed&&changed!==last.text,'The selected action must change only its intended item')
          for(const a of all.slice(0,-1))
            ensure((await page.locator(a.selector).innerText()).trim()===a.text,'A neighboring action changed')
          row.changed=changed
        }
        return row
      })
      ensure(!obs.gaps.length,'Missing or inconsistent browser resources: '+obs.gaps.join(', '))
      seen.push({case:c.id,size,...obs.result,loaded:obs.loaded})
    }
  }finally{await browser.close()}
  return seen
}
export function serial(ctx){
  return {root:ctx.qaRoot,driverRoot:ctx.driverRoot}
}
export async function redRun(ctx){
  return {...await openRun(ctx.red,ctx.root),driverRoot:ctx.driverRoot}
}
function autoPlan(ctx){
  const {tree,original,service}=ctx
  const cases=tree.scan.routes.map(({path:route},i)=>{
    const [path,fragment]=route.split('#')
    const f=tree.pages.find(x=>x.file===path)
    const protect=!tree.editable.some(file=>file===path||f.dependencies.includes(file))
    return {id:'page'+(i+1),path,...fragment?{fragment}:{},...protect?{protect:true}:{},
      ready:'body',see:['body'],steps:[['visible','body']]}
  })
  const sizes=[[390,844],[1440,900]]
  if(!cases.some(c=>c.protect)){
    // An unchanged wide layout is an explicit regression boundary when every page shares CSS.
    sizes.push([1920,1080])
    for(const c of cases)c.protectWidths=[1920]
  }
  const mode=service?{origin:service.origin}:{files:[...original.assets.keys()]}
  return starter({...mode,cases,sizes,timeoutMs:2600},original.build)
}
function journeys(ctx,observed){
  const plan=ctx.plan
  const flows=[]
  for(const [i,c] of plan.check.cases.entries()){
    const rows=observed.filter(r=>r.case===c.id),[row]=rows
    ensure(rows.every(r=>digest([r.heading,r.actions,r.changed||''])===digest([row.heading,row.actions,row.changed||''])),
      'Actions differ across sizes. Define the mobile and desktop tasks separately.')
    const [heading,title]=row.heading
    const route=c.path+(c.fragment?'#'+c.fragment:'')
    const task=plan.tasks[i]
    const f={id:c.id,test:c.id,route,role:'visitor',data:'local',theme:'light',priority:'P0',
      given:'開啟 '+route,when:'閱讀 '+title,then:'可讀取原有標題與內容',avoid:'標題或操作消失',
      allow:c.protect?'維持原有外觀':'重新安排內容及操作',proof:[1]}
    c.ready=heading
    c.see=[heading]
    c.steps=[['text',heading,title]]
    const spec=ctx.tasks[route]
    if(spec){
      fields(spec,'when then avoid steps see proof counter target feedback stages','host task')
      ensure(spec.counter&&spec.steps?.some(([op])=>['click','press','fill','select'].includes(op)),
        'A host task requires an action and counterexample')
      c.steps=spec.steps
      c.see.push(...spec.see||[])
      for(const key of ['when','then','avoid','proof','counter'])f[key]=spec[key]
      for(const key of ['target','feedback','stages'])if(spec[key]!==undefined)task[key]=spec[key]
    }else if(row.actions.length){
      const all=row.actions,b=all.at(-1),others=all.slice(0,-1)
      const steps=[['click',b.selector],['text',b.selector,row.changed],...others.map(a=>['text',a.selector,a.text]),
        ...all.filter(a=>a.label).map(a=>['text',a.labelSelector,a.label])]
      c.see.push(...all.map(a=>a.selector))
      c.steps=steps
      const label=b.label||title
      Object.assign(f,{when:label+' · '+b.name,then:label+' · '+row.changed+(others.length?'，保留其他項目':''),
        avoid:others.length?'改到相鄰資料':'操作沒有生效',proof:steps.slice(1).map((_,k)=>k+2),
        counter:{step:1,instead:['click',others[0]?.selector||heading],failsAt:2}})
      if(b.group&&b.label)task.target={group:b.group,label:b.label,role:'button',name:b.name,at:1}
    }
    task.goal=f.when
    for(const link of row.links){
      const dest=new URL(link.url)
      const path=decodeURIComponent(dest.pathname.slice(1))+dest.hash
      ensure(dest.origin===(plan.check.origin||'http://127.0.0.1:12345')&&
        !dest.search&&plan.routes.includes(path),'Unverified navigation target')
    }
    flows.push(f)
  }
  return flows
}
export async function prepare(options={}){
  const ctx=await begin(options)
  ctx.servers=[]
  try{
    ctx.toolchain=options.toolchain||ctx.root
    ctx.original=await render(ctx,ctx.tree.sources)
    ctx.service=await serve(ctx,ctx.original)
    ctx.qaRoot=ctx.service?join(ctx.work,'build'):ctx.root
    if(ctx.service)await copyInputs(ctx.qaRoot,ctx.original.assets)
    ctx.plan=autoPlan(ctx)
    const plan=ctx.plan
    ctx.tasks=structuredClone(options.tasks||{})
    ensure(Object.keys(ctx.tasks).every(k=>plan.routes.includes(k)&&ctx.tasks[k]),'Unknown host task')
    ctx.observed=await observe(ctx,ctx.original,undefined,true)
    const flows=journeys(ctx,ctx.observed)
    Object.assign(plan,{mode:'implement',writable:ctx.tree.editable,data:'synthetic',design:{gap:8},
      ...options.budget?{budget:options.budget}:{}})
    const {costs,budget}=limits(plan,flows)
    ctx.costs=costs
    plan.budget=budget
    ctx.goals=objectives(ctx)
    validatePlan(plan)
    const coverage=gaps(plan,ctx.tree.scan)
    ensure(!coverage.missing.length&&!coverage.unassigned.length&&!coverage.unknown.length,'Incomplete site coverage')
    ctx.contract={schemaVersion:1,plan:plan.check,flows}
    const brief={schemaVersion:1,id:'automatic',mode:'implement',directions:'compare',chooser:'assistant',
      cases:true,colors:true,roles:plan.roles,goal:'改善內容可讀性及操作空間，保留操作結果',
      files:plan.writable,preserve:['原有文字、頁面及未選中的資料','保護頁或受保護的視窗寬度'],
      environment:'本機合成資料',recovery:'核對本次修改後逆序還原'}
    await fence(ctx)
    await start(ctx.red,brief,undefined,ctx.root,ctx.access.id)
    const run=await redRun(ctx)
    await guard(run,ctx.contract)
    const base=await baseline(run)
    ensure(base.status==='passed','Unstable site or ineffective counterexample')
    ctx.base=base
    await startSession(plan,ctx.qa,{...serial(ctx),automatic:{id:ctx.access.id,started:ctx.started,reference:costs.reference}})
    await fence(ctx)
    await writeNew(ctx.work,{'scope.json':json({id:ctx.access.id,claim:ctx.access.claim,source:ctx.tree.id,
      plan:digest(ctx.plan),goals:ctx.goals,limits:budget,costs,routes:plan.routes,files:plan.writable,base:base.id})})
    return ctx
  }catch(error){await dispose(ctx);throw error}
}
