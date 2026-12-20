import {realpath} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {digest,ensure,fields,json} from './spec-model.mjs'
import {directory,writeNew,fresh} from './spec-io.mjs'
import {classify,mandate} from './auto-intent.mjs'
import {implementation} from './auto-source.mjs'
import {separate} from './qa-plan.mjs'
import {structuralTree,trustedHost} from './sr-map.mjs'
import {localAssistant} from './sr-assistant.mjs'
import {launchSR,snapshot,isolate,observePage,routeURL} from './sr-browser.mjs'
import {automaticControls,automaticProbe,proveTask,validateTasks} from './sr-tasks.mjs'

export const widths=[320,390,768,1024,1440,1920]
export {trustedHost}
export const pointFor=(path,width)=>({path,width,height:width<500?844:900})
export async function beginStudy(options){
  const intent=classify(options.request,options.source)
  ensure(intent.write,'No current direct request for automatic redesign')
  ensure(options.synthetic===true,'Use verified local synthetic data only')
  if(options.assistant)ensure(options.assistant===true&&options.work&&!options.assist&&!options.journeys,
    'Use a new private workspace and one assistant for this session')
  const base=await realpath(await directory(options.root||process.cwd()))
  const root=intent.site?await realpath(await directory(join(base,intent.site))):base
  const access=mandate(options,root)
  await access.check('inspect')
  const driverRoot=await trustedHost(root,options.driverRoot)
  if(options.parserRoot)await trustedHost(root,options.parserRoot)
  const tree=await structuralTree(root,{...options,driverRoot})
  const workBase=resolve(options.work||tmpdir())
  const dest=options.work?workBase:join(workBase,'dw-study-'+randomUUID())
  separate(root,dest)
  const work=await fresh(dest)
  separate(root,await realpath(work))
  options.onWorkspace?.(work)
  const toolchain=await trustedHost(root,options.toolchain||driverRoot)
  const runtime=await implementation()
  const scope={schema:1,session:access.id,root,request:digest(options.request),source:tree.id,graph:tree.graph.identity,runtime}
  const started=Date.now()
  const limits={screens:240,seconds:1800,rounds:3,modelCalls:12,observations:500,...options.budget}
  for(const [key,max] of Object.entries({screens:5000,seconds:86400,rounds:3,modelCalls:100,observations:5000}))
    ensure(Number.isSafeInteger(limits[key])&&limits[key]>=(key==='rounds'?0:1)&&limits[key]<=max,'Invalid '+key+' budget')
  await writeNew(work,{'scope.json':json({...scope,limits}),'site-map.json':json(tree.graph)})
  const ctx={scope,access,work,root,tree,driverRoot,toolchain,runtime,limits,started,options,
    deadline:started+limits.seconds*1000,usage:{screens:0,observations:0,modelCalls:0,rounds:0}}
  if(options.assistant)ctx.options={...options,assist:localAssistant(ctx)}
  return ctx
}
export async function charge(ctx,what='observations',n=1){
  await ctx.access.check(ctx.recovering?'restore':'measure')
  ensure(Date.now()<ctx.deadline,'Measurement deadline')
  ensure(ctx.usage[what]+n<=ctx.limits[what],'Insufficient '+what+' budget')
  ctx.usage[what]+=n
}
export async function ask(ctx,stage,packet){
  const fn=ctx.options.assist
  if(!fn)return
  await charge(ctx,'modelCalls')
  const request={schema:1,stage,source:ctx.tree.id,graph:ctx.scope.graph,...packet}
  const response=await fn(structuredClone(request))
  await ctx.access.check('measure')
  ensure(Date.now()<ctx.deadline,'Assistant reply deadline')
  ensure(response&&response.schema===1&&response.stage===stage&&response.source===request.source&&response.graph===request.graph,
    'Stale or malformed assistant evidence')
  const size=Buffer.byteLength(JSON.stringify(response))
  ensure(size<128*1024,'Assistant response exceeds working limit')
  const result=JSON.parse(JSON.stringify(response))
  const audit={schema:1,session:ctx.access.id,stage,turn:ctx.usage.modelCalls,previous:ctx.previous||ctx.access.claim,
    prompt:digest(request),response:digest(result),size,via:ctx.options.assistant?'local':'host'}
  await writeNew(ctx.work,{['consultation-'+audit.turn+'.json']:json(audit)})
  ctx.consultations??=[]
  ctx.consultations.push(audit)
  ctx.previous=digest(audit)
  const live=await structuralTree(ctx.root,{driverRoot:ctx.driverRoot,parserRoot:ctx.options.parserRoot})
  ensure(live.id===ctx.scope.source&&live.graph.identity===ctx.scope.graph,'Site changed while awaiting assistant')
  return result
}
export const testPoint=async(browser,view,point,hook)=>isolate(browser,view,point,async page=>{
  const data=await observePage(page)
  const aria=await page.locator('body').ariaSnapshot({timeout:1800})
  const evidence=hook?await hook(page,data):undefined
  return {data,aria:digest(aria),evidence}
})
export async function study(ctx){
  const {tree,options,work}=ctx
  const {graph}=tree
  const paths=new Set(graph.routes.filter(r=>r.kind!=='dynamic'&&graph.entries.includes(r.path.split(/[?#]/)[0])).map(r=>r.path))
  for(const path of graph.entries)paths.add(path)
  const blocked=[...graph.unknown],samples=[],proofs=[],discoveries=[]
  const available=new Set(graph.entries)
  const screenWidths=[390,1440]
  const block=(path,reason,id)=>blocked.push({path,reason,id})
  const view=ctx.view=await snapshot(tree,ctx)
  const browser=ctx.browser=await launchSR(ctx.driverRoot)
  const inspect=async path=>{
    routeURL(path)
    for(const width of screenWidths){
      const point=pointFor(path,width)
      await charge(ctx)
      const given=(options.entryMocks||{})[path]||[]
      const row=await testPoint(browser,view,{...point,mocks:given})
      const {data,aria}=row.result
      const id='B'+(samples.length+1)
      for(const reason of new Set([...row.gaps,...data.gaps]))block(path,reason,id)
      if(data.path!==path)block(path,'Unverified redirect',id)
      samples.push({id,point,data,aria,loaded:row.loaded,calls:row.calls})
      for(const c of data.controls)if(c.href){
        try{
          const u=new URL(c.href,routeURL(path))
          if(u.origin!==new URL(routeURL(path)).origin)continue
          const file=decodeURIComponent(u.pathname.slice(1)),target=file+u.search+u.hash
          if(available.has(file)&&!paths.has(target)){
            routeURL(target)
            ensure(paths.size<90,'Route exploration limit')
            paths.add(target)
            discoveries.push({from:id,path:target})
          }
        }catch{block(path,'Unresolved navigation target',id)}
      }
    }
  }
  ensure(paths.size&&paths.size<=90,'Bounded routes required')
  for(const path of paths)await inspect(path)
  const summary=samples.map(({id,point,data})=>({id,point,titles:data.titles,sample:data.example.slice(0,12),
    controls:data.controls.map(c=>({selector:c.selector,name:c.name,row:c.row,kind:c.role||c.tag,id:c.id,disabled:c.disabled})),
    frames:data.frames.map(f=>({path:f.path,titles:f.titles})),shadow:data.shadow}))
  const hints=await ask(ctx,'tasks',{samples:summary,blocked,files:graph.files.map(f=>({file:f.file,fields:f.fields,facts:f.facts}))})
  if(hints)fields(hints,'schema source graph stage tasks','task response')
  const tasks=structuredClone(hints?.tasks??options.journeys??[])
  validateTasks(tasks,graph)
  for(const t of tasks){
    if(!paths.has(t.path)){ensure(paths.size<90,'Route exploration limit');paths.add(t.path);await inspect(t.path)}
    const witnessFiles=graph.files.filter(f=>f.facts.some(a=>t.sources.includes(a.id)))
    const related=new Set([t.path.split(/[?#]/)[0]])
    for(const name of related)for(const file of graph.files.find(f=>f.file===name)?.dependencies||[])related.add(file)
    ensure(witnessFiles.every(f=>related.has(f.file)&&f.kind==='app'),'Unrelated source witness')
    ensure(!t.fields||t.fields.every(name=>witnessFiles.some(f=>f.fields?.includes(name))),'Field outside task evidence')
    for(const width of screenWidths){
      const point=pointFor(t.path,width)
      await charge(ctx,'observations',t.counter?2:1)
      try{
        const proof=await proveTask(browser,view,t,point)
        proofs.push({id:'T'+(proofs.length+1),task:t.id,width,proof})
      }catch(e){block(t.path,e.message,t.id)}
    }
  }
  // Never treat a layer of recorded selectors as coverage of every other button.
  for(const sample of samples){
    sample.automatic=[]
    const {point,data}=sample
    const planned=tasks.filter(t=>t.path===point.path)
    const targets=automaticControls(data,available)
    const known=new Set(targets.map(t=>t.c.frame+':'+t.key))
    for(const target of targets){
      const {c}=target
      const covered=planned.some(t=>t.steps.some(([action,s])=>['click','select','fill','press'].includes(action)&&s===c.selector))
      if(covered)continue
      if(target.reason){block(point.path,target.reason,sample.id);continue}
      await charge(ctx)
      try{
        const discover=(start,end)=>{
          if(end.path!==point.path){
            if(!paths.has(end.path))block(point.path,'Unresolved transition',sample.id)
            return
          }
          // Revisit newly exposed controls from a clean state. Limit loops and retain unexamined work.
          const history=[...target.history||[],{frame:c.frame,key:target.key,before:start.proof}]
          for(const child of automaticControls(end,available)){
            const key=child.c.frame+':'+child.key
            if(known.has(key))continue
            known.add(key)
            if(history.length>=5||known.size>60)block(point.path,'State exploration limit',sample.id)
            else targets.push({...child,history})
          }
        }
        const probe=await automaticProbe(browser,view,{...point,mocks:options.entryMocks?.[point.path]},target,ctx.access,discover)
        sample.automatic.push(probe)
      }catch{block(point.path,'Action needs a verifiable task',sample.id)}
    }
  }
  const record={schema:1,source:tree.id,graph:graph.identity,build:view.id,browser:browser.version(),
    paths:[...paths],widths:screenWidths,samples,discoveries,tasks,proofs,blocked}
  record.id=digest(record)
  await writeNew(work,{'tasks.json':json(record)})
  ctx.study=record
  ctx.summary=summary
  return record
}
export async function closeStudy(ctx){
  ctx?.access.close()
  await ctx?.browser?.close()
}
export async function explore(options){
  let ctx
  try{
    ctx=await beginStudy(options)
    const record=await study(ctx)
    return {status:record.blocked.length?'incomplete':'observed',stage:'study',files:[],work:ctx.work,
      source:ctx.tree.id,graph:ctx.scope.graph,study:record.id,paths:record.paths,observations:record.samples.length,
      confirmed:record.proofs.length,blocked:record.blocked,usage:ctx.usage}
  }finally{await closeStudy(ctx)}
}
