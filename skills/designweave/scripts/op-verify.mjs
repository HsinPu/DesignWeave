import {join} from 'node:path'
import {ensure,digest,json,sha} from './spec-model.mjs'
import {readBytes,readJSON,writeNew} from './spec-io.mjs'
import {driver} from './qa-plan.mjs'
import {score} from './qa-decision.mjs'
import {serial} from './auto-plan.mjs'
import {attempts,resultFor,session,copyInputs} from './qa-session.mjs'
import {materialize,achieved,improvesText} from './op-fix.mjs'
import {focusComparisons} from './op-states.mjs'
import {protectStyle} from './op-style.mjs'
import {fence,readTree} from './auto-source.mjs'
import {replayOperations,compareOperations} from './op-replay.mjs'

// Decode only Chromium screenshots whose hashes are covered by the QA receipt.
async function differences({a,b,regions}){
  const raster=async url=>{
    const image=new Image()
    image.src=url
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=image.width
    canvas.height=image.height
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(image,0,0)
    return {width:canvas.width,height:canvas.height,pixels:ctx.getImageData(0,0,canvas.width,canvas.height).data}
  }
  const left=await raster(a),right=await raster(b)
  if(left.width!==right.width||left.height!==right.height)return {missing:'page-size-changed'}
  // Count the complement of the union, including the overlapping before/after boxes.
  const width=left.width,height=left.height
  const boxes=regions.map(([x,y,w,h])=>[Math.max(0,Math.floor(x)),Math.max(0,Math.floor(y)),
    Math.min(width,Math.ceil(x+w)),Math.min(height,Math.ceil(y+h))]).filter(([x,y,r,b])=>x<r&&y<b)
  const bands=[...new Set(boxes.flatMap(([,top,,bottom])=>[top,bottom]))].sort((a,b)=>a-b)
  let protectedArea=width*height
  for(let i=1;i<bands.length;i++){
    const y=bands[i-1],rows=bands[i]-y
    let end=0
    for(const [x,,right] of boxes.filter(([,t,,b])=>t<=y&&y<b).sort(([x],[u])=>x-u)){
      protectedArea-=Math.max(0,right-Math.max(end,x))*rows
      end=Math.max(end,right)
    }
  }
  let inside=0,outside=0
  for(let i=0;i<left.pixels.length;i+=4){
    if(left.pixels[i]===right.pixels[i]&&left.pixels[i+1]===right.pixels[i+1]&&
      left.pixels[i+2]===right.pixels[i+2]&&left.pixels[i+3]===right.pixels[i+3])continue
    const x=(i/4)%left.width,y=Math.floor(i/4/left.width)
    if(regions.some(([l,t,w,h])=>x>=Math.floor(l)&&y>=Math.floor(t)&&x<Math.ceil(l+w)&&y<Math.ceil(t+h)))inside++
    else outside++
  }
  return {inside,outside,protectedArea}
}
export async function imageCheck(ctx,item){
  const browser=await driver(ctx.driverRoot).chromium.launch()
  try{
    const page=await browser.newPage(),results=[],focused=new Set(),captures={}
    const get=async(run,record)=>{
      const img=record.images.find(v=>v.kind==='full')
      ensure(img&&/^images\/[a-z0-9-]+\.png$/.test(img.file),'Missing full-page capture')
      const bytes=await readBytes(join(run.out,img.file),80*1024*1024)
      ensure(img.sha===sha(bytes),'Screenshot changed')
      return 'data:image/png;base64,'+bytes.toString('base64')
    }
    for(const left of ctx.baseQA.records){
      const p=left.point,right=item.run.records.find(r=>r.point.id===p.id)
      ensure(right,'Missing matched screenshot')
      const before=ctx.frames.find(f=>f.point.case===p.case&&f.point.size[0]===p.size[0]&&f.point.theme===p.theme)
      const after=item.frames.find(f=>f.point.id===before.point.id)
      const regions=[]
      for(const target of item.targets)for(const o of target.observations.filter(o=>o.point===before.point.id)){
        for(const frame of [before,after]){
          const n=frame.nodes.find(v=>v.key===o.key)
          if(n?.visible){
            const [x,y,w,h]=n.bounds,[left,top]=frame.offset||[0,0]
            regions.push([x+left,y+top,w,h])
          }
        }
      }
      if(before.focus&&!focused.has(before.point.id)){
        focused.add(before.point.id)
        results.push(...await focusComparisons(item,page,differences,regions,before,after))
        for(const f of [before,after])for(const s of Object.values(f.focus||{}))captures['focus/'+s.sha+'.png']=s.image
      }
      const diff=await page.evaluate(differences,{a:await get(ctx.baseQA,left),b:await get(item.run,right),regions})
      results.push({point:p.id,case:p.case,size:p.size,theme:p.theme,...diff})
    }
    if(Object.keys(captures).length)await writeNew(ctx.work,captures)
    return {passed:results.length>0&&results.every(r=>r.outside===0&&r.protectedArea>0&&!r.missing)&&results.some(r=>r.inside>0),results}
  }finally{await browser.close()}
}
// Only a trusted host callback may run existing project checks. Test both snapshots outside
// the original tree, bind the observed inputs and never interpret project shell commands here.
// Only keep results for the declared tasks and test files. A prior pass, a
// summary boolean or the receipt from the other snapshot is not current proof.
export function projectResults(proof,result){
  if(!result||typeof result!=='object'||result.phase!==proof.phase||!proof.source||
    result.source!==proof.source||!Array.isArray(result.results))return null
  const required=[...proof.tasks.map(name=>['task',name]),...proof.tests.map(name=>['test',name])]
  if(!required.length||result.results.length!==required.length)return null
  const rows=[]
  for(const [kind,name] of required){
    const matches=result.results.filter(row=>row?.kind===kind&&row.name===name)
    if(matches.length!==1)return null
    const code=matches[0].exitCode
    if(!Number.isSafeInteger(code)||code<0||code>255)return null
    rows.push({kind,name,exitCode:code})
  }
  return rows
}
export async function projectTrial(ctx,phase,sources){
  const tests=[...ctx.scope.tests],tasks=[...ctx.scope.tasks]
  if(!tests.length&&!tasks.length)return
  ensure(['original','preview'].includes(phase),'Unexpected project verification phase')
  const proof={phase,tasks,tests,passed:false}
  if(typeof ctx.checks==='function'&&tests.every(file=>sources.has(file))){
    await ctx.access.check('measure')
    const copies=new Map(sources)
    for(const [file,hash] of Object.entries(ctx.tree.rules)){
      const data=await readBytes(join(ctx.root,file),8*1024*1024)
      ensure(sha(data)===hash,'Project configuration changed')
      copies.set(file,data)
    }
    const root=join(ctx.work,'project-'+phase)
    await copyInputs(root,copies)
    const hashes=Object.fromEntries([...sources].map(([name,bytes])=>[name,sha(bytes)]))
    const inspect=async()=>{
      const tree=await readTree(root)
      ensure(digest(tree.hashes)===digest(hashes)&&digest(tree.rules)===digest(ctx.tree.rules),'Project check changed its inputs')
      return tree.id
    }
    proof.source=await inspect()
    try{
      const result=await ctx.checks({root,phase,source:proof.source,tasks:[...tasks],tests:[...tests]})
      proof.results=projectResults(proof,result)
      proof.passed=proof.source===await inspect()&&!!proof.results?.every(row=>row.exitCode===0)
    }catch{proof.passed=false}
    await ctx.access.check('measure')
    await fence(ctx)
  }
  await writeNew(ctx.work,{['project-'+phase+'.json']:json(proof)})
  return proof
}
export async function baselineOperations(ctx){
  const first=await replayOperations(ctx,ctx.original,ctx.service?.origin,ctx.frames)
  const second=await replayOperations(ctx,ctx.original,ctx.service?.origin,ctx.frames)
  const repeated=compareOperations(first,second)
  ctx.operations=first
  ctx.repeatRun=second
  ctx.repeated=repeated
  await writeNew(ctx.work,{'baseline/operations.json':json(first),'baseline/repeat.json':json(second)})
  await fence(ctx)
}
// The general QA runner cannot classify a custom focus indicator from CSS alone.
// If genuine keyboard focus is pixel-identical to the idle page, it is a measured failure.
// Retain the original QA receipt and report the independent additions separately.
export function measureHiddenFocus(original,frames,targets,pixels){
  const {run,decision}=original,defects=[]
  if(!targets.some(t=>t.restoreRing)||!pixels.passed)return {baseline:decision,defects}
  const cells=decision.cells.map(cell=>{
    if(cell.rule!=='A11Y-01'||cell.status!=='unverified'||cell.reason!=='inspect-custom-focus')return cell
    const record=run.records.find(r=>r.point.id===cell.point)
    if(!record||record.gaps.length)return cell
    const {point:p}=record
    const idle=record.images.find(i=>i.kind==='full')
    if(!idle||!idle.sha||p.stress!=='normal'||p.role!=='visitor'||p.query&&Object.keys(p.query).length||
       idle.width!==p.size[0]||idle.height!==p.size[1])return cell
    const frame=frames.find(f=>f.point.case===p.case&&f.point.theme===p.theme&&digest(f.point.size)===digest(p.size))
    const unknown=record.rows.filter(r=>r.rule===cell.rule&&r.status!=='passed')
    if(!frame||!unknown.length||!unknown.every(r=>{
      if(r.status!=='unverified'||r.why!=='inspect-custom-focus')return false
      const key=r.target?.replace(/^body:nth-child\(\d+\)/,'body'),focus=frame.focus?.[key]
      if(!focus||focus.clipped||focus.position[0]||focus.position[1]||focus.style.outlineStyle!=='none'||
         focus.sha!==idle.sha||!focus.image||sha(focus.image)!==idle.sha)return false
      const matching=targets.some(t=>t.restoreRing&&t.observations.some(o=>o.point===frame.point.id&&o.key===key))
      return matching&&pixels.results.some(d=>d.state==='focus'&&d.key===key&&d.case===p.case&&d.theme===p.theme&&
        digest(d.size)===digest(p.size)&&d.before===idle.sha&&d.inside>0&&d.outside===0&&!d.missing)
    }))return cell
    defects.push({point:cell.point,keys:unknown.map(r=>r.target),idle:idle.sha})
    return {...cell,status:'failed',reason:'no-visible-focus-change'}
  })
  if(!defects.length)return {baseline:decision,defects}
  const result=score(cells,{minimum:run.plan.minimum,missing:decision.missing})
  return {baseline:{...decision,...result,cells},defects}
}
export function passCriteria({source,scope,stable,behavior,style,pixels,goals,baseline,decision,project}){
  const blockers=[]
  if(!source)blockers.push('source')
  if(project&&(!project.before?.passed||!project.after?.passed))blockers.push('project-checks-required')
  if(scope.length)blockers.push('missing-scope')
  if(!stable.passed||!stable.total)blockers.push('unstable-baseline')
  if(!behavior.passed||behavior.total!==stable.total)blockers.push('behavior')
  if(!style.passed)blockers.push('style')
  if(!pixels.passed)blockers.push('protected-pixels')
  if(!goals)blockers.push('no-improvement')
  if(baseline.missing.length||baseline.coverage!==1||baseline.blocks.some(b=>b.level==='P0'))blockers.push('baseline-qa')
  if(decision.exit!==0||decision.coverage!==1||decision.missing.length||decision.blocks.length)blockers.push('candidate-qa')
  const after=new Map(decision.cells.map(c=>[c.point+'|'+c.rule,c]))
  if(!baseline.cells.length||baseline.cells.length!==decision.cells.length||baseline.cells.some(c=>{
    const row=after.get(c.point+'|'+c.rule)
    return !row||c.status==='passed'&&row.status!=='passed'||c.status!=='excluded'&&row.status==='excluded'
  }))blockers.push('lost-checks')
  return {passed:!blockers.length,blockers}
}
export async function verifyCandidate(ctx,item){
  const s=await session(ctx.qa,serial(ctx))
  const event=attempts(s).find(e=>e.name===item.name)
  const original=await resultFor(s,attempts(s)[0],{verifySource:true})
  const saved=await resultFor(s,event,{verifySource:true})
  ensure(saved.run.receipt.id===item.receipt&&original.run.receipt.id===ctx.advice.receipt,'Receipt mismatch')
  ensure(digest(await readJSON(join(ctx.work,'baseline/operations.json'),16*1024*1024))===digest(ctx.operations),'Baseline changed')
  const {changes}=materialize(ctx,item.targets)
  const source=digest(item.changes)===digest(changes)&&Object.entries(changes).every(([k,h])=>saved.run.inputs.hashes[k]===h)
  const style=protectStyle(ctx.frames,item.frames,item.targets)
  const operations=await replayOperations(ctx,item.view,item.server?.origin,item.frames)
  ctx.afterRun=operations
  const behavior=compareOperations(ctx.operations,operations)
  const pixels=await imageCheck(ctx,item)
  const project=ctx.precheck?{before:ctx.precheck,after:await projectTrial(ctx,'preview',item.sources)}:null
  const {baseline,defects}=measureHiddenFocus(original,ctx.frames,item.targets,pixels)
  const criteria=passCriteria({source,project,scope:ctx.advice.missing,stable:ctx.repeated,behavior,style,pixels,
    goals:item.targets.length>0&&item.targets.every(t=>achieved(item.frames,t)&&improvesText(original.run,saved.run,ctx.frames,t))&&
      ctx.advice.items.filter(i=>i.action==='propose').every(i=>item.targets.some(t=>t.id===i.id)),baseline,decision:saved.decision})
  const proof={...criteria,project,focusDefects:defects,source:ctx.tree.id,changes,baseline:ctx.operations.hash,receipt:item.receipt,
    candidate:operations.hash,style,pixels,behavior,stable:ctx.repeated}
  await fence(ctx)
  await writeNew(ctx.work,{'verification.json':json(proof),'operations.json':json(operations)})
  return proof
}
