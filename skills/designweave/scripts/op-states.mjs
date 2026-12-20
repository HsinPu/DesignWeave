import {digest,ensure,sha} from './spec-model.mjs'
import {inspectDocument} from './op-document.mjs'

// Drive the real Tab order and native radio selection in this isolated context
// and observe only selectors declared by the original site.
export async function interactiveFrame(page,focus=false,tokens=[]){
  const frame=await page.evaluate(inspectDocument,{focus,tokens})
  const states={}
  const pending=new Set(frame.sheets.filter(s=>s.focus).flatMap(s=>s.matches))
  if(pending.size>12){
    frame.gaps.push('focus-state-limit')
    return frame
  }
  let arrow=false
  for(let i=0;pending.size&&i<Math.min(60,frame.controls.length+4);i++){
    await page.keyboard.press(arrow?'ArrowRight':'Tab')
    const item=await page.evaluate(keys=>{
      const e=document.activeElement,key=keys.find(k=>e?.matches(k))
      const peer=e instanceof HTMLInputElement&&e.type==='radio'&&!!e.name&&keys.some(k=>{
        const r=document.querySelector(k)
        return r!==e&&r instanceof HTMLInputElement&&r.type==='radio'&&r.name===e.name&&r.form===e.form&&!r.disabled
      })
      if(!key||!e.matches(':focus-visible'))return {peer}
      const r=e.getBoundingClientRect(),s=getComputedStyle(e)
      const clipped=r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight
      const margin=Math.ceil(Math.max(0,parseFloat(s.outlineWidth)+parseFloat(s.outlineOffset)))+1
      const box=[r.x-margin,r.y-margin,r.width+margin*2,r.height+margin*2]
      const style=Object.fromEntries(['outlineWidth','outlineStyle','outlineOffset','outlineColor',
        'backgroundColor','color','fontFamily','fontSize','opacity','boxShadow','filter','visibility'].map(k=>[k,s[k]]))
      return {peer,key,box,clipped,style,position:[scrollX,scrollY,r.x,r.y,r.width,r.height]}
    },[...pending])
    arrow=item.peer
    if(!item.key)continue
    delete item.peer
    pending.delete(item.key)
    const image=await page.screenshot({animations:'disabled',scale:'css',timeout:10000})
    states[item.key]={...item,sha:sha(image),image}
  }
  if(pending.size)frame.gaps.push('unverified-focus-state')
  if(Object.keys(states).length)frame.focus=states
  return frame
}
export const stateKey=(p,key)=>digest([p.id,'focus',key]).slice(0,20)
export const stateDigest=frame=>Object.values(frame.focus||{}).map(({image,...data})=>data)
export function verifyStates(before,after,targets,issue){
  const all=Object.keys(before.focus||{})
  if(digest(all)!==digest(Object.keys(after.focus||{})))issue(before.point.id,'page','missing-focus-states')
  for(const key of all){
    const a=before.focus[key],b=after.focus?.[key]
    if(!b||b.clipped){issue(before.point.id,key,'unverified-focus');continue}
    const allowed=targets.find(t=>t.focus&&t.observations.some(o=>o.point===before.point.id&&o.key===key))
    const restore=allowed?.restoreRing
    const valid=restore&&a.style.outlineStyle==='none'&&b.style.outlineStyle==='solid'&&
      b.style.outlineColor===restore.color&&b.style.outlineWidth===restore.width
    if(restore&&!valid)issue(before.point.id,key,'focus-restore')
    for(const k of Object.keys(a.style))if(a.style[k]!==b.style[k]&&!(allowed&&k==='outlineWidth')&&
      !(valid&&['outlineStyle','outlineColor'].includes(k)))
      issue(before.point.id,key,'focus-'+k)
    if(allowed&&(b.style.outlineStyle==='none'||b.style.outlineColor==='rgba(0, 0, 0, 0)'||
      digest(a.position)!==digest(b.position)))issue(before.point.id,key,'focus-indicator')
  }
}
export async function focusComparisons(item,page,differences,regions,frame,other){
  const results=[]
  for(const [key,a] of Object.entries(frame.focus||{})){
    const b=other.focus?.[key]
    ensure(b&&a.sha===sha(a.image)&&b.sha===sha(b.image),'Missing focus capture')
    const target=item.targets.some(t=>t.focus&&t.observations.some(o=>o.point===frame.point.id&&o.key===key))
    const url=x=>'data:image/png;base64,'+x.image.toString('base64')
    ensure(a.position[0]===b.position[0]&&a.position[1]===b.position[1],'Focus viewport moved')
    const visible=regions.map(([x,y,w,h])=>[x-a.position[0],y-a.position[1],w,h])
    const boxes=target?[...visible,a.box,b.box]:visible
    const diff=await page.evaluate(differences,{a:url(a),b:url(b),regions:boxes})
    const point=stateKey(frame.point,key)
    results.push({point,case:frame.point.case,size:frame.point.size,theme:frame.point.theme,state:'focus',
      key,before:a.sha,after:b.sha,...diff})
  }
  return results
}
