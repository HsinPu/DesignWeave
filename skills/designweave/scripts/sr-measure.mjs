import {digest,ensure,fields,json} from './spec-model.mjs'
import {writeNew} from './spec-io.mjs'
import {capacity} from './auto-source.mjs'
import {charge,testPoint,pointFor} from './sr-study.mjs'
import {replayTask,proveTask,automaticProbe,identity,controlsFor} from './sr-tasks.mjs'
import {inspectScreen,quality,compareScreens} from './sr-quality.mjs'
import {exerciseNavigation} from './sr-variants.mjs'
import {measureBytes} from './sr-transform.mjs'
import {validateBlueprint} from './sr-plan.mjs'

const same=(a,b)=>digest(a)===digest(b)
const uniq=a=>[...new Set(a)]
const round=v=>Math.round(v*10)/10
const anchor=(ctx,path,width)=>ctx.study.samples.find(s=>s.point.path===path&&s.point.width===(width<768?390:1440))
const targetOf=(ctx,path)=>ctx.plan.targets.find(t=>t.paths.includes(path))
const pointId=(i,w,theme)=>'p'+i+'-'+w+'-'+theme
const measurementAccess=ctx=>ctx.recovering?{check:()=>ctx.access.check('restore')}:ctx.access
const subject=a=>({key:a.id,c:{frame:a.frame},history:a.history})
const identityList=data=>controlsFor(data).map(c=>c.frame+'-'+identity(c)).sort()
const actionOf=(ctx,path)=>ctx.study.tasks.filter(t=>t.path===path)
// Keep every distinct asserted state seen on either original device. Repeated assertions are still replayed.
function counted(ctx,task,i){
  if(task.counter?.failsAt===i)return true
  return ctx.study.proofs.filter(p=>p.task===task.id).some(({proof:{positive:p}})=>{
    const prior=new Set([p.before,...task.proof.filter(k=>k<i).map(k=>p.trace[k-1].proof)])
    return !prior.has(p.trace[i-1].proof)||!task.counter&&i===task.proof[0]
  })
}
const mutable=ctx=>ctx.plan.changes.map(c=>c.file)
function scenarios(ctx){
  const slots=[]
  const {themes,paths,widths}=ctx.plan.obligations
  for(const [index,p] of paths.entries())for(const theme of themes)for(const width of widths){
    const ref=anchor(ctx,p.path,width)
    const tasks=actionOf(ctx,p.path)
    const automatic=ref.automatic
    slots.push({key:pointId(index+1,width,theme),point:{...pointFor(p.path,width),theme},change:p.change,
      sample:ref.id,tasks:tasks.map(t=>t.id),actions:automatic.map(a=>[a.id,a.frame,a.history,a.route])})
  }
  return slots
}
export function reserve(ctx,writing=false){
  const matrix=scenarios(ctx)
  let screens=0,observations=5,actions=0
  for(const r of matrix){
    const tasks=actionOf(ctx,r.point.path)
    screens+=r.change?(ctx.options.reviewScreens?3:2):1
    observations+=1+3*Number(!!r.change)+tasks.reduce((n,t)=>n+(t.counter?2:1),0)+r.actions.length
    actions+=tasks.length+r.actions.length
    for(const t of tasks)screens+=t.proof.filter(i=>counted(ctx,t,i)).length*2
    for(const [, , ,route] of r.actions)if(route===r.point.path)screens+=r.change?2:1
  }
  const budget=ctx.options.performance||{}
  fields(budget,'maxBytes maxLoadMs maxActionMs','project performance limits')
  for(const v of Object.values(budget))ensure(Number.isFinite(v)&&v>0,'Invalid performance limit')
  const required=writing?7:5
  const perRun={screens,observations}
  const totals={screens:required*screens,observations:required*observations,
    disk:required*screens*1024*1024+measureBytes(ctx.tree.sources)*8,
    seconds:Math.ceil(required*(observations*1.2+screens*.5)),modelCalls:ctx.options.reviewScreens?6:0}
  return {schema:1,plan:ctx.plan.id,matrix,perRun,actions,writing,required,totals,budget:{...budget},
    checks:mutable(ctx),limits:{...ctx.limits},fixtures:ctx.plan.obligations.fixtures}
}
export async function preflight(ctx,writing=false){
  validateBlueprint(ctx.plan)
  ensure(ctx.plan.status==='planned','No verified structural target')
  const spec=reserve(ctx,writing)
  const fits=(key)=>ctx.usage[key]+spec.totals[key]<=ctx.limits[key]
  await writeNew(ctx.work,{'acceptance.json':json(spec)})
  for(const key of ['screens','observations','modelCalls'])ensure(fits(key),'Insufficient '+key+' for complete verification')
  ensure(Date.now()+spec.totals.seconds*1000<ctx.deadline,'Insufficient time for complete verification')
  await capacity(ctx.work,spec.totals.disk)
  ctx.testSpec=spec
  ctx.seal=digest(spec)
  return spec
}
export function mayRepeat(ctx,more=1){
  const future=more+(ctx.testSpec.writing?2:0)
  const {perRun,totals,required}=ctx.testSpec
  return ['screens','observations'].every(key=>ctx.usage[key]+future*perRun[key]<=ctx.limits[key])&&
    Date.now()+future*totals.seconds/required*1000<ctx.deadline
}
export function fixedInputs(ctx){
  const {id,...study}=ctx.study
  const {id:links,...matches}=ctx.matches
  validateBlueprint(ctx.plan)
  ensure(ctx.plan.record===id&&digest(study)===id&&ctx.plan.links===links&&digest(matches)===links&&
    ctx.seal===digest(ctx.testSpec)&&ctx.testSpec.plan===ctx.plan.id&&same(ctx.testSpec.limits,ctx.limits)&&
    ctx.testSpec.fixtures===digest(ctx.options.entryMocks||{})&&same(scenarios(ctx),ctx.testSpec.matrix),'Frozen tests changed')
}
export async function fiveRuns(ctx,view){
  const result={bytes:measureBytes(view.assets),load:[],interaction:[]}
  const t=ctx.study.tasks.find(a=>a.counter)
  const sample=ctx.study.samples.find(s=>s.point.width===1440&&s.automatic.length)??ctx.study.samples[0]
  for(let i=0;i<5;i++){
    await charge(ctx)
    const seen=new Set()
    const timing=(key,n)=>{
      if(!seen.has(key))result[key].push(round(n))
      seen.add(key)
    }
    const path=t?.path||sample.point.path
    const point={...pointFor(path,1440),timing,mocks:ctx.options.entryMocks?.[path]}
    if(t)await replayTask(ctx.browser,view,t,point)
    else if(sample.automatic.length)await automaticProbe(ctx.browser,view,point,subject(sample.automatic[0]),measurementAccess(ctx))
    else{
      const observation=await testPoint(ctx.browser,view,point)
      ensure(!observation.gaps.length,'Incomplete load measurement')
    }
  }
  const stat=xs=>xs.length?{samples:xs,median:[...xs].sort((a,b)=>a-b)[2],peak:Math.max(...xs)}:null
  ensure(result.load.length===5&&[0,5].includes(result.interaction.length),'Incomplete timing sample')
  const measured={bytes:result.bytes,load:stat(result.load),interaction:stat(result.interaction),task:t?.id||sample.automatic[0]?.id||null}
  const {maxBytes,maxLoadMs,maxActionMs}=ctx.testSpec.budget
  measured.within=(!maxBytes||result.bytes<=maxBytes)&&(!maxLoadMs||measured.load.median<=maxLoadMs)&&
    (!maxActionMs||!!measured.interaction&&measured.interaction.median<=maxActionMs)
  return measured
}
function checkAssets(baseline,loaded,view,scope,exact){
  for(const [key,hash] of Object.entries(loaded)){
    ensure(hash===view.manifest[key],'Resource not present in the current build')
  }
  if(!baseline)return
  for(const [key,hash] of Object.entries(baseline)){
    ensure(loaded[key]&&(!exact&&scope.has(key)||loaded[key]===hash),'Missing or changed resource '+key)
  }
  ensure(Object.keys(loaded).every(k=>baseline[k]||!exact&&scope.has(k)),'Unplanned resource')
}
const compareRecord=(before,next,key)=>{
  ensure(before.key===next.key&&same(before.calls,next.calls)&&same(before.tasks,next.tasks)&&
    same(before.automatic,next.automatic),'Changed branch, request, role, identity, action handling or result at '+key)
}
export async function measure(ctx,name,view,{candidate,against,exact=false,timing=true}={}){
  fixedInputs(ctx)
  const expected=against?.screens??[]
  const scope=new Set([...mutable(ctx),...Object.keys(view.manifest).filter(f=>ctx.tree.compiled&&
    (/^dw-app-\d+\.js$/.test(f)||ctx.tree.graph.entries.includes(f)))])
  const screens=[],flows=[],effects=[],assets={}
  const save=async(page,data,spec)=>{
    const current=await inspectScreen(ctx,page,data,{...spec,name},expected[screens.length])
    screens.push(current)
    return current
  }
  for(const r of ctx.testSpec.matrix){
    const {point,key}=r
    const sample=ctx.study.samples.find(s=>s.id===r.sample)
    const target=targetOf(ctx,point.path)
    const v=candidate&&target&&ctx.plan.proposals.find(p=>p.id===candidate.id).targets.find(v=>v.id===target.id)
    const start={...point,mocks:ctx.options.entryMocks?.[point.path]}
    const contract=against?.flows[flows.length]
    await charge(ctx)
    const trial=await testPoint(ctx.browser,view,start,async(page,data)=>{
      ensure(same(identityList(data),identityList(sample.data)),'Unverified control at '+key)
      if([390,1440].includes(point.width)&&point.theme==='light')ensure(data.proof===sample.data.proof,'Stale original observation')
      await save(page,data,{key,point,entry:true,change:r.change,task:null})
    })
    if(v){
      await charge(ctx)
      const interaction=await testPoint(ctx.browser,view,start,async(page,data)=>{
        const behavior=await exerciseNavigation(page,v,target)
        const goal=ctx.plan.obligations.goals.find(g=>g.target===target.id)
        const actual=uniq(behavior.visited).length
        ensure(actual>=goal.required&&actual>goal.baseline&&behavior.return,'Navigation goal missed')
        const rects=data.panels
        const box=id=>rects.find(([k])=>k===id)?.[1]
        ensure(rects.length===goal.required&&rects.every(([,box])=>box[2]>1&&box[3]>1),'Hidden destination')
        const [a,b]=[box(v.focus),box(v.follow)]
        const paired=a[0]+a[2]<=b[0]+1||b[0]+b[2]<=a[0]+1
        if(point.width<=390)ensure(!paired,'Narrow layout failed to stack')
        effects.push({key,goal:goal.target,before:goal.baseline,after:actual,paired,behavior,sha:screens.at(-1).sha})
      })
      ensure(!interaction.gaps.length&&same(interaction.calls,trial.calls)&&same(interaction.loaded,trial.loaded)&&
        interaction.result.data.proof===trial.result.data.proof,'Unstable navigation replay')
    }
    ensure(!trial.gaps.length&&same(trial.calls,sample.calls),'Unexpected requests or browser failure at '+key)
    assets[key]=trial.loaded
    checkAssets(against?.assets[key],trial.loaded,view,scope,exact)
    const out={key,calls:trial.calls,tasks:[],automatic:[]}
    const branch=async(page,data,task,postfix)=>{
      await save(page,data,{key:key+postfix,point:{...point,path:data.path},entry:false,
        change:targetOf(ctx,data.path)?.id||null,task})
    }
    for(const [i,id] of r.tasks.entries()){
      const t=ctx.study.tasks.find(a=>a.id===id)
      await charge(ctx,'observations',t.counter?2:1)
      const proof=await proveTask(ctx.browser,view,t,point,async(page,data,step)=>{
        if(counted(ctx,t,step))await branch(page,data,t.id,'-t'+i+'-'+step)
      })
      const initial=ctx.study.proofs.find(p=>p.task===id&&p.width===point.width)
      if(initial&&point.theme==='light')ensure(initial.proof.hash===proof.hash,'Task disagrees with original evidence')
      for(const kind of ['positive','negative']){
        const p=proof[kind]
        if(!p)continue
        const tag=key+'-t'+i+'-'+kind
        assets[tag]=p.loaded
        checkAssets(against?.assets[tag],p.loaded,view,scope,exact)
      }
      out.tasks.push({id,role:t.role,branch:t.branch,hash:proof.hash,used:proof.positive.used,
        results:proof.positive.trace.filter(s=>s.result).map(s=>({i:s.i,...s.result})),alternative:proof.negative?.alternative??null,
        calls:proof.positive.calls,rejected:proof.negative?.rejected??null})
    }
    for(const [i,a] of sample.automatic.entries()){
      await charge(ctx)
      const observed=await automaticProbe(ctx.browser,view,start,subject(a),measurementAccess(ctx),null,async(page,data)=>{
        if(data.path===point.path)await branch(page,data,a.id,'-a'+i)
      })
      ensure(observed.route===a.route,'Unexpected destination')
      const tag=key+'-a'+i
      const {loaded,...outcome}=observed
      const {loaded:initial,...prior}=a
      assets[tag]=loaded
      checkAssets(against?.assets[tag],loaded,view,scope,exact)
      if(point.theme==='light'&&point.width===sample.point.width)ensure(same(outcome,prior),'Unstable original action')
      out.automatic.push(outcome)
    }
    if(contract)compareRecord(contract,out,key)
    flows.push(out)
  }
  const metrics=timing?await fiveRuns(ctx,view):null
  const extra=against?await compareScreens(ctx,expected,screens,exact?'exact':'candidate'):[]
  const qa=quality(screens)
  const result={schema:1,name,seal:ctx.seal,origin:ctx.tree.id,view:view.id,assets,screens,flows,effects,qa,metrics,pixels:extra}
  result.id=digest(result)
  await writeNew(ctx.work,{['measurements/'+name+'.json']:json(result)})
  return result
}
