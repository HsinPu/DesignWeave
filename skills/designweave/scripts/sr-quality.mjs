import {join} from 'node:path'
import {ensure,sha,digest} from './spec-model.mjs'
import {writeNew,readBytes} from './spec-io.mjs'
import {inspectLayout} from './qa-browser.mjs'
import {inspectColors} from './qa-color.mjs'
import {focusResults} from './qa-layout.mjs'
import {score} from './qa-decision.mjs'
import {comparePixels} from './check.mjs'
import {charge} from './sr-study.mjs'
import {textProbes,regressions} from './sr-text.mjs'

const levels=['failed','unverified','pending','stale','passed','excluded']
export function quality(records,additional=[]){
  const cells=[]
  for(const r of records){
    const map=new Map()
    for(const row of [...r.rows,...additional.filter(x=>x.point===r.key)]){
      const prior=map.get(row.rule)
      ensure(levels.includes(row.status),'Unrecognized QA finding')
      if(!prior||levels.indexOf(row.status)<levels.indexOf(prior.status))map.set(row.rule,row)
    }
    for(const [rule,row] of map)cells.push({point:r.key,rule,status:row.status,reason:row.why,reference:r.sha})
  }
  return {...score(cells),cells}
}
export async function imageBytes(ctx,file,expected){
  const bytes=await readBytes(join(ctx.work,file),32*1024*1024)
  ensure(sha(bytes)===expected&&bytes.length>24,'Screenshot differs from its receipt')
  return bytes
}
async function capture(ctx,page,file,extra={}){
  await charge(ctx,'screens')
  const data=await page.screenshot({type:'png',fullPage:true,timeout:6500,animations:'disabled',caret:'hide',...extra})
  ensure(data.length<32*1024*1024,'Oversized screenshot')
  await writeNew(ctx.work,{[file]:data})
  return {file,sha:sha(data),width:data.readUInt32BE(16),height:data.readUInt32BE(20)}
}
// Freeze the outside in the original layout. Only the main element may grow in normal flow.
// Also measure every visible sibling in the actual, unmodified layout before taking the normalized second shot.
async function envelope(page){
  return page.evaluate(()=>{
    const main=document.querySelector('main,[role=main]')
    if(!main||document.querySelectorAll('main,[role=main]').length!==1)return null
    const rect=n=>{const r=n.getBoundingClientRect();return [r.left+scrollX,r.top+scrollY,r.width,r.height].map(k=>Math.round(k*64)/64)}
    const [x,y,w,h]=rect(main)
    const outside=[],round=n=>Math.round(n*64)/64
    let overlaps=false
    for(const el of document.body.querySelectorAll('*')){
      if(el===main||main.contains(el)||el.contains(main)||!el.getClientRects().length)continue
      const [a,b,c,d]=rect(el),s=getComputedStyle(el)
      if(c===0||d===0||s.visibility==='hidden')continue
      const after=b>=y+h&&s.position!=='fixed'
      if(a<x+w&&a+c>x&&b<y+h&&b+d>y)overlaps=true
      outside.push([el.localName,el.id,a,after?round(b-h):b,c,d,s.font,s.color,s.backgroundColor,s.position,after])
    }
    return {x,y,w,h,overlaps,outside}
  })
}
export async function inspectScreen(ctx,page,obs,spec,original){
  const {key,name,entry,point,change,task}=spec
  const qaPlan={design:{gap:8}}
  ensure(!obs.gaps.length&&obs.height>0&&obs.height<=12000&&obs.width===point.width&&obs.height*obs.width<=18000000,
    'Unverified or oversized viewport')
  const file='screens/'+name+'/'+key
  const evidence=await capture(ctx,page,file+'.png')
  let outer
  if(change){
    const bounds=await envelope(page)
    ensure(bounds&&bounds.w>0&&bounds.h>0&&!bounds.overlaps,'No independent main boundary')
    const {h,outside,...edges}=bounds
    const fixed=original?.outer?.h??h
    ensure(Number.isFinite(fixed)&&fixed>0&&fixed<=12000,'Missing original main height')
    const box=fixed+'px!important;'
    const style=':is(main,[role=main]){box-sizing:border-box!important;block-size:'+box+'height:'+box+'min-height:'+box+
      'max-height:'+box+'overflow:clip!important}:is(main,[role=main]),:is(main,[role=main]) *{visibility:hidden!important}'
    outer={...await capture(ctx,page,file+'-protected.png',{style}),h,layout:digest({edges,outside})}
  }
  let detail
  if(ctx.options.reviewScreens&&entry&&change&&await page.locator('[data-dw-sr-menu]').count()===1){
    const bounds=await page.locator('[data-dw-sr-menu]').evaluate(e=>{
      const b=e.getBoundingClientRect()
      return [Math.max(0,Math.floor(b.left+scrollX)-4),Math.max(0,Math.floor(b.top+scrollY)-4),Math.ceil(b.width)+8,Math.ceil(b.height)+8]
    })
    const [x,y,w,h]=bounds
    ensure(w>0&&h>0&&x<evidence.width&&y<evidence.height,'Invalid detail bounds')
    const clip={x,y,width:Math.min(evidence.width-x,w),height:Math.min(evidence.height-y,h)}
    detail={...await capture(ctx,page,file+'-detail.png',{clip}),offset:[x,y]}
  }
  const record=await inspectLayout(page,qaPlan)
  await inspectColors(page,qaPlan,record)
  if(entry)record.rows.push(...await focusResults(page,record.facts.items,qaPlan.design))
  if(record.facts.opaque)record.rows.push({rule:'A11Y-01',status:'unverified',why:'nested-surface'})
  const main=obs.style.box
  const identity=obs.controls.map(c=>[c.tag,c.type,c.id,c.row,c.name,c.disabled,c.href,c.valueHash])
  const rows=record.rows.map(r=>({rule:r.rule,status:r.status,why:r.why,...(r.status==='failed'||r.status==='unverified'?
    {target:r.target,actual:r.actual,expected:r.expected}:{})}))
  const duplicate=new Set()
  const ambiguous=obs.controls.some(c=>{
    const key=digest([c.name,c.row,c.type,c.href])
    if(c.disabled)return false
    if(duplicate.has(key))return true
    duplicate.add(key)
    return false
  })
  rows.push({rule:'TXT-01',status:ambiguous?'unverified':'passed',why:ambiguous?'same visible name and row':'distinct action cues'})
  const stress=entry&&change?await textProbes(ctx,page):undefined
  const worse=stress&&original?regressions(original.stress,stress):[]
  if(worse.length)rows.push({rule:'RWD-01',status:'failed',why:'text-stress-'+worse.join('-')})
  return {key,point,entry,change,task,...evidence,outer,detail,main,rows,stress,proof:obs.proof,controls:digest(identity.map(digest).sort()),
    advisory:record.advice.map(r=>[r.rule,r.why,r.target]),aria:sha(await page.locator('body').ariaSnapshot({timeout:1800}))}
}
export async function compareScreens(ctx,before,after,mode){
  const results=[]
  ensure(before.length===after.length&&after.length>0,'Missing screenshot point')
  for(const [i,r] of after.entries()){
    const b=before[i]
    ensure(r.key===b.key&&digest(r.point)===digest(b.point)&&r.entry===b.entry&&r.change===b.change&&
      r.task===b.task&&r.proof===b.proof&&r.controls===b.controls,'Page, identity, label or result changed at '+r.key)
    if(mode!=='candidate'||!r.change){
      ensure(r.aria===b.aria&&digest(r.stress||[])===digest(b.stress||[]),'Unapproved accessibility difference at '+r.key)
      const result=await comparePixels(ctx.browser,await imageBytes(ctx,b.file,b.sha),await imageBytes(ctx,r.file,r.sha))
      results.push({key:r.key,scope:'whole page',...result})
    }else if(r.entry){
      ensure(r.outer?.layout===b.outer?.layout&&r.outer&&r.aria!==b.aria,'Unchanged structure or changed protected region at '+r.key)
      const result=await comparePixels(ctx.browser,await imageBytes(ctx,b.outer.file,b.outer.sha),await imageBytes(ctx,r.outer.file,r.outer.sha))
      results.push({key:r.key,scope:'outside main',...result})
    }else{
      // Task states are also checked against the unchanged shell. No state can silently waive protection.
      ensure(r.outer&&r.outer.layout===b.outer?.layout,'Unverified task boundary at '+r.key)
      const result=await comparePixels(ctx.browser,await imageBytes(ctx,b.outer.file,b.outer.sha),await imageBytes(ctx,r.outer.file,r.outer.sha))
      results.push({key:r.key,scope:'outside main in task state',...result})
    }
  }
  return results
}
