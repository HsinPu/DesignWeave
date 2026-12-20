import {join} from 'node:path'
import {digest,ensure,json,sha} from './spec-model.mjs'
import {writeNew,readJSON} from './spec-io.mjs'
import {snapshot} from './qa-plan.mjs'
import {append,attempts,mutate,mutable,note,charge,usage,copyInputs,resultFor} from './qa-session.mjs'
import {changed,regression} from './qa-repair.mjs'
import {measure} from './qa-run.mjs'
import {available} from './auto-budget.mjs'
import {serial} from './auto-plan.mjs'
import {fence} from './auto-source.mjs'
import {render,serve} from './auto-build.mjs'
import {collect} from './op-scope.mjs'
import {protectStyle} from './op-style.mjs'
import {beforeValue} from './op-diagnose.mjs'

const pixels=/^(?:\d{1,2}(?:\.\d{1,2})?|100)px$/
const enumerated={'text-align':['start','end','left','right','center'],'overflow-wrap':['anywhere','break-word'],
  'white-space':['normal'],'flex-wrap':['wrap']}
const rgb=v=>'rgb('+v.slice(1).match(/../g).map(b=>parseInt(b,16)).join(', ')+')'
function safeValue(t,frames){
  const k=t.property,v=t.goal
  if(Object.hasOwn(enumerated,k))return enumerated[k].includes(v)
  if(k==='color'){
    if(!/^#[0-9a-f]{6}$/.test(v)||t.basis!=='site-rule'||/(?:brand|logo|error|danger|success|warning|alert)/i.test(t.selector))return false
    return t.observations.every(o=>{
      const frame=frames.find(f=>f.point.id===o.point)
      if(!frame)return false
      const nodes=new Map(frame.nodes.map(n=>[n.key,n]))
      let node=nodes.get(o.key)
      if(!node||node.interactive)return false
      for(let depth=0;node&&depth<=nodes.size;depth++,node=nodes.get(node.group)){
        const roles=[node.attributes?.role,node.attributes?.id,...node.classes||[]]
        if(roles.some(v=>/(?:brand|logo|warning|alert|success|danger|error|destructive)/i.test(v)))return false
      }
      return frame.nodes.some(n=>n.visible&&n.tag===o.tag&&n.key!==o.key&&n.style.color===rgb(v)&&
        n.style.opacity==='1'&&n.style.filter==='none')
    })
  }
  if(k==='line-height'&&/^1\.\d{1,2}$/.test(v))return Number(v)>=1.2&&t.observations.every(o=>Number.isFinite(o.fontPx)&&/px$/.test(o.computed[0])&&
    Number(v)*o.fontPx>=parseFloat(o.computed[0]))
  if(!pixels.test(v))return false
  const n=parseFloat(v)
  if(['min-width','min-height'].includes(k))return n>=24&&n<=64
  if(k==='gap'||k==='padding')return n>=1&&n<=64
  if(k==='outline-width')return n>=1&&n<=5
  if(['font-size','line-height'].includes(k))return n>=12&&n<=64&&t.observations.every(o=>n>=parseFloat(o.computed[0]))
  return false
}
// Preserve all original bytes except one known declaration. Ignore comments, strings
// and nested rules while locating it. CSSOM and a fresh render provide independent checks.
function offset(text,selector,property,restoreRing,restoreValue){
  const masked=text.replace(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,m=>' '.repeat(m.length))
  const found=[]
  let start=0,head='',depth=0,complex=false
  for(let i=0;i<masked.length;i++){
    const c=masked[i]
    if(c===';'&&!depth)start=i+1
    if(c==='{'){
      if(depth++===0){
        head=masked.slice(start,i).trim().replace(/\s+/g,' ')
        start=i+1
        complex=false
      }else complex=true
    }
    if(c==='}'){
      ensure(depth>0,'Malformed stylesheet')
      if(--depth!==0)continue
      if(!complex&&head===selector){
        const body=masked.slice(start,i)
        for(const m of body.matchAll(/(?:^|;)\s*([-\w]+)\s*:\s*([^;]+)/g)){
          const name=m[1].toLowerCase()
          const short=property==='outline-width'&&name==='outline'
          if(name!==property&&!short)continue
          let value=m[2].trimEnd(),at=start+m.index+m[0].length-m[2].length
          if(restoreRing){
            if(!short||text.slice(at,at+value.length)!==value)return
            found.push({value,at,end:at+value.length})
            continue
          }
          if(short){
            const sizes=[...value.matchAll(/(?:^|\s)(\d+(?:\.\d+)?px|0)(?=\s|$)/g)]
            if(sizes.length!==1||/!important/.test(value))return
            value=sizes[0][1]
            at+=sizes[0].index+sizes[0][0].length-value.length
          }
          if(!value||/!|[{}\\<>]|\/\*/.test(text.slice(at,at+value.length)))return
          found.push({value,at,end:at+value.length})
        }
      }
      start=i+1
    }
  }
  if(restoreRing){
    if(depth||found.length!==2||found[1].value!=='none')return
    const ring=found[0].value.match(/^([1-5]px)\s+solid\s+(#[a-f0-9]{6})$/i)
    if(!ring||ring[1]!==restoreRing.width||rgb(ring[2])!==restoreRing.color)return
    return {...found[1],restore:found[0].value}
  }
  if(restoreValue){
    if(depth||found.length!==2||found[0].value.toLowerCase()!==restoreValue)return
    return found[1]
  }
  if(!depth&&found.length===1)return found[0]
}
export function patchDeclaration(bytes,t,frames){
  ensure(t.evidence.length&&t.observations.length&&t.values.length===1&&!t.condition,'Missing local design evidence')
  ensure(t.selector.length<240&&!/(?:^|[\s,>])(?:html|body|:root|\*)(?:$|[,\s])|[\\{}@,]|::/i.test(t.selector),'Unsupported global selector')
  ensure(safeValue(t,frames),'Unapproved style value or property')
  const text=new TextDecoder('utf8',{fatal:true,ignoreBOM:true}).decode(bytes)
  const candidates=[]
  if(t.restoreRing)ensure(t.file.endsWith('.css')&&t.focus&&t.property==='outline-width'&&t.basis==='site-rule'&&
    t.restoreRing.width===t.goal&&t.values[0]==='none','Unsupported focus reset')
  if(t.restoreValue)ensure(t.file.endsWith('.css')&&!t.focus&&t.basis==='site-rule'&&
    ['gap','color','white-space','overflow-wrap','flex-wrap','line-height','font-size'].includes(t.property)&&
    t.restoreValue===(t.property==='color'?rgb(t.goal):t.goal)&&t.restoreValue!==t.values[0],'Unsupported rule reset')
  if(t.file.endsWith('.css'))candidates.push(offset(text,t.selector,t.property,t.restoreRing,t.restoreValue?t.goal:undefined))
  else if(/\.html?$/.test(t.file))for(const m of text.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style\s*>/gi)){
    const result=offset(m[1],t.selector,t.property)
    if(!result)continue
    const base=m.index+m[0].indexOf('>')+1
    candidates.push({value:result.value,at:base+result.at,end:base+result.end})
  }
  const [match]=candidates
  ensure(candidates.length===1&&match,'Missing or ambiguous declaration')
  const raw=match.value.toLowerCase().replace(/\s+/g,' ')
  const fraction=t.property==='line-height'&&/^(?:\d+|\d*\.\d+)$/.test(raw)&&String(Number(raw))===t.values[0]
  ensure(fraction||raw===t.values[0]||raw==='0'&&t.values[0]==='0px'||/^#[a-f0-9]{6}$/.test(raw)&&rgb(raw)===t.values[0],'Computed rule differs from source')
  ensure(!/url\s*\(|!important|expression\s*\(|[{};<>]/i.test(raw),'Unsupported declaration')
  const token=t.evidence[0]?.token
  const useToken=token&&/^--[A-Za-z][\w-]*$/.test(token)&&t.evidence.every(v=>v.token===token)&&
    t.observations.every(o=>o.tokens?.[token]?.toLowerCase()===t.goal)
  const result=Buffer.from(text.slice(0,match.at)+(match.restore||(useToken?'var('+token+')':t.goal))+text.slice(match.end))
  ensure(!bytes.equals(result)&&result.length<=2*1024*1024,'Repeated or oversized candidate')
  return result
}
export function materialize(ctx,targets){
  const sources=new Map(ctx.tree.sources)
  for(const target of targets){
    const record=ctx.style.targets.find(t=>t.id===target.id)
    ensure(record&&digest(record)===digest(target)&&ctx.tree.editable.includes(target.file),'Outside original style evidence')
    sources.set(target.file,patchDeclaration(sources.get(target.file),target,ctx.frames))
  }
  const changes=Object.fromEntries([...sources].filter(([f,v])=>!ctx.tree.sources.get(f).equals(v)).map(([f,v])=>[f,sha(v)]))
  return {sources,changes}
}
export function achieved(frames,t){
  return t.observations.every(o=>{
    const f=frames.find(x=>x.point.id===o.point)
    if(!f)return false
    const n=f.nodes.find(n=>n.key===o.key)
    const v=beforeValue(f,t,o.key)
    if(v===null)return false
    if(typeof v==='number')return v+0.01>=parseFloat(t.goal)
    if(t.property==='line-height'&&!t.goal.endsWith('px'))return Math.abs(parseFloat(v)-parseFloat(n.style.fontSize)*Number(t.goal))<0.1
    return v===(t.property==='color'?rgb(t.goal):t.goal)
  })
}

// A documented foreground color must actually improve the affected text. Do not
// trade a regression on one page, viewport or theme for a higher overall score.
export function improvesText(before,after,frames,target){
  if(target.property!=='color')return true
  let improved=false
  for(const o of target.observations){
    const p=frames.find(f=>f.point.id===o.point)?.point
    if(!p)return false
    const rows=before.records.filter(r=>r.point.case===p.case&&r.point.theme===p.theme&&digest(r.point.size)===digest(p.size))
    if(!rows.length)return false
    const match=r=>r.rule==='COL-01'&&r.target?.replace(/^body:nth-child\(\d+\)/,'body')===o.key
    for(const row of rows){
      const left=row.rows.filter(match)
      const right=after.records.find(r=>r.point.id===row.point.id)?.rows.filter(match)
      if(!left.length||right?.length!==left.length)return false
      for(const [i,prev] of left.entries()){
        const next=right[i]
        const original=prev.status==='passed'?prev.actual:prev.status==='failed'?prev.actual?.ratio:null
        if(next.status!=='passed'||next.target!==prev.target||prev.expected!==next.expected||
           !Number.isFinite(original)||!Number.isFinite(next.actual)||next.actual<original||next.actual<next.expected)return false
        if(next.actual>original)improved=true
      }
    }
  }
  return improved
}

async function evaluateCopy(ctx,s,job,parent,index){
  await ctx.access.check('candidate')
  await fence(ctx)
  const name='round-'+index,targets=[...parent?.targets||[],job]
  const {sources,changes}=materialize(ctx,targets)
  const identity=digest(changes)
  ensure(!ctx.tried.has(identity),'Repeated candidate')
  ctx.tried.add(identity)
  const {qa,reserve}=ctx.costs
  ensure(available(s,qa+(ctx.access.intent.apply?reserve:0),ctx.access.intent.apply?30000:0),'Verification reserve unavailable')
  await charge(s,name,{screens:qa,rounds:1})
  const view=await render(ctx,sources)
  const path=join(ctx.qa,name,'site')
  await copyInputs(path,view.assets)
  const server=await serve(ctx,view)
  const frames=await collect(ctx,view,server?.origin)
  const protection=protectStyle(ctx.frames,frames,targets)
  const goal=targets.every(t=>achieved(frames,t))
  const before=await snapshot(ctx.plan,path)
  const files=changed(ctx.plan,ctx.baseQA.inputs.hashes,before.hashes)
  ensure(Object.entries(changes).every(([k,v])=>view.assets.get(k)&&sha(view.assets.get(k))===v),'Candidate differs from generated sources')
  const measured=await measure(ctx.plan,{root:path,driverRoot:ctx.driverRoot,origin:server?.origin,deadline:usage(s).deadline,
    out:join(ctx.qa,name,'qa'),baseline:join(ctx.qa,'baseline','qa')})
  ensure(measured.inputs.source===before.id,'Candidate changed during measurement')
  const event=await note(s,measured,name,{changed:files,direction:'A',parent:parent?.name||null})
  const {run,decision}=await resultFor(s,event,{verifySource:true})
  await fence(ctx)
  const reasons=[]
  if(!goal)reasons.push('target-not-met')
  if(!targets.every(t=>improvesText(ctx.baseQA,run,ctx.frames,t)))reasons.push('contrast-not-improved')
  if(!protection.passed)reasons.push('style-drift')
  if(decision.coverage!==1||decision.missing.length)reasons.push('missing-evidence')
  if(regression(ctx.initial,decision)||parent&&regression(parent.decision,decision))reasons.push('qa-regression')
  if(decision.blocks.some(i=>i.level==='P0'))reasons.push('protected-regression')
  const better=!reasons.length
  const decisionRecord={name,targets:targets.map(t=>t.id),changes,goal,better,reasons,
    violations:protection.violations,receipt:run.receipt.id,source:ctx.tree.id,qa:decision.status}
  await writeNew(ctx.work,{['rounds/'+name+'.json']:json(decisionRecord)})
  return {...decisionRecord,evidence:digest(JSON.parse(json(decisionRecord))),id:'A',layout:identity,run,decision,targets,view,sources,frames,path,server}
}
export async function repairCopies(ctx){
  ensure(ctx.access.intent.copy,'No candidate authorized')
  const stored=await readJSON(join(ctx.work,'findings.json'),16*1024*1024)
  ensure(digest(stored)===digest(JSON.parse(json(ctx.advice))),'Suggestions changed')
  const jobs=ctx.advice.items.filter(i=>i.action==='propose').map(i=>ctx.style.targets.find(t=>t.id===i.id))
  ctx.tried=new Set()
  ctx.rounds=[]
  if(!jobs.length)return
  return mutate(ctx.qa,serial(ctx),async s=>{
    mutable(s)
    ensure(s.meta.automatic===ctx.access.id&&!attempts(s).some(e=>e.direction),'Invalid or reused optimization session')
    let best,stall=0
    for(const job of jobs){
      if(usage(s).rounds>=s.limits.rounds||ctx.rounds.length>=s.limits.rounds||stall===2)break
      const index=ctx.rounds.length+1
      let item
      try{item=await evaluateCopy(ctx,s,job,best,index)}
      catch(e){
        ctx.rounds.push({job:job.id,reason:e.message})
        await append(s,{kind:'declined',job:job.id,reason:e.message})
        if(!/Unsupported|Missing or ambiguous|Unapproved style|Computed rule differs/.test(e.message))throw e
        stall++
        continue
      }
      ctx.rounds.push({job:job.id,name:item.name,better:item.better,receipt:item.receipt,reasons:item.reasons,evidence:item.evidence})
      if(item.better){best=item;stall=0}else stall++
      if(item.reasons.some(r=>['qa-regression','protected-regression','missing-evidence'].includes(r)))break
    }
    return best
  })
}
