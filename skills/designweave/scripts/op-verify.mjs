import {join} from 'node:path'
import {ensure,digest,json,sha} from './spec-model.mjs'
import {readBytes,readJSON,writeNew} from './spec-io.mjs'
import {driver} from './qa-plan.mjs'
import {serial} from './auto-plan.mjs'
import {attempts,resultFor,session} from './qa-session.mjs'
import {materialize,achieved} from './op-fix.mjs'
import {focusComparisons} from './op-states.mjs'
import {protectStyle} from './op-style.mjs'
import {fence} from './auto-source.mjs'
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
          if(n?.visible)regions.push(n.bounds)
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
export function passCriteria({source,scope,stable,behavior,style,pixels,goals,baseline,decision}){
  const blockers=[]
  if(!source)blockers.push('source')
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
  const criteria=passCriteria({source,scope:ctx.advice.missing,stable:ctx.repeated,behavior,style,pixels,
    goals:item.targets.length>0&&item.targets.every(t=>achieved(item.frames,t))&&
      ctx.advice.items.filter(i=>i.action==='propose').every(i=>item.targets.some(t=>t.id===i.id)),baseline:original.decision,decision:saved.decision})
  const proof={...criteria,source:ctx.tree.id,changes,baseline:ctx.operations.hash,receipt:item.receipt,
    candidate:operations.hash,style,pixels,behavior,stable:ctx.repeated}
  await fence(ctx)
  await writeNew(ctx.work,{'verification.json':json(proof),'operations.json':json(operations)})
  return proof
}
