// In-page collection is separate from the acceptance criteria. Coordinates are CSS pixels.
export function layoutFacts({exceptions=[],masks=[]}={}){
  const visible=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.getClientRects().length
  const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x+scrollX,y+scrollY,width,height]}
  const hidden=e=>masks.some(s=>e.closest(s))
  const locator=e=>{
    const path=[]
    while(e&&e!==document.documentElement){
      if(e.id&&document.querySelectorAll('#'+CSS.escape(e.id)).length===1){path.unshift('#'+CSS.escape(e.id));break}
      path.unshift(e.localName+':nth-child('+([...e.parentElement.children].indexOf(e)+1)+')')
      e=e.parentElement
    }
    return path.join(' > ')||'html'
  }
  const interactive='button,a[href],area[href],summary,input:not([type=hidden]),textarea,select,[onclick],[contenteditable=true],'+
    '[role=button],[role=link],[role=radio],[role=checkbox],[role=tab],[role=menuitem],[role=switch],[role=option]'
  const selector=interactive+',[tabindex]'
  const controls=[...document.querySelectorAll(selector)].filter(e=>visible(e)&&!e.matches(':disabled,[aria-disabled=true]')&&
    !e.closest('[inert]')&&(e.matches(interactive)||e.tabIndex>=0))
  const exceptionsFor=e=>exceptions.filter(x=>e.matches(x.selector)).map(x=>x.id)
  const clip=(e,r)=>{
    for(let parent=e.parentElement;parent&&parent!==document.documentElement;parent=parent.parentElement){
      const s=getComputedStyle(parent),b=parent.getBoundingClientRect()
      const x=b.left+parent.clientLeft,y=b.top+parent.clientTop
      if((/hidden|clip/.test(s.overflowX)&&(r.left<x-1||r.right>x+parent.clientWidth+1))||
        (/hidden|clip/.test(s.overflowY)&&(r.top<y-1||r.bottom>y+parent.clientHeight+1)))return locator(parent)
    }
    return null
  }
  const before=[scrollX,scrollY],saved=new Map()
  const items=controls.slice(0,250).map(e=>{
    const rect=box(e),s=getComputedStyle(e),target=locator(e),masked=hidden(e)
    let labelRect
    const unrelated=e.parentElement?.closest(interactive)
    const proxy=e.labels?[...e.labels].filter(l=>visible(l)&&!l.contains(e)):[]
    const name=[e.getAttribute('aria-label'),e.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>document.getElementById(id)?.innerText).join(' '),
      e.innerText,...[...e.labels||[]].map(l=>l.innerText),...Array.from(e.querySelectorAll('img'),img=>img.alt),
      e.getAttribute('title'),e.matches('input[type=button],input[type=submit]')?e.value:''].some(t=>t?.trim())
    const clipped=clip(e,e.getBoundingClientRect())
    for(let a=e.parentElement;a;a=a.parentElement)if(a.scrollWidth>a.clientWidth||a.scrollHeight>a.clientHeight)
      saved.set(a,[a.scrollLeft,a.scrollTop])
    e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
    const r=e.getBoundingClientRect(),hits=[]
    for(const fx of [.16,.5,.84])for(const fy of [.16,.5,.84]){
      const hit=document.elementFromPoint(r.left+r.width*fx,r.top+r.height*fy)
      hits.push(!!hit&&(e.contains(hit)||hit.closest('label')?.control===e))
    }
    const parent=e.closest('label')
    if(parent?.control===e&&parent.getClientRects().length===1&&parent.querySelectorAll(interactive).length===1&&
      getComputedStyle(parent).clipPath==='none'){
      const b=parent.getBoundingClientRect()
      if(b.width>=24&&b.height>=24&&!clip(parent,b)&&[.15,.5,.85].every(u=>[.15,.5,.85].every(v=>{
        const hit=document.elementFromPoint(b.x+b.width*u,b.y+b.height*v)
        return hit?.closest('label')===parent
      })))labelRect=[b.x+scrollX,b.y+scrollY,b.width,b.height]
    }
    for(const [a,[x,y]] of saved)a.scrollTo({left:x,top:y,behavior:'instant'})
    saved.clear()
    window.scrollTo({left:before[0],top:before[1],behavior:'instant'})
    const complex=!!(s.clipPath!=='none'||s.maskImage!=='none'||s.transform!=='none'||e.getClientRects().length!==1||
      e.closest('svg')||unrelated||e.matches('area')||s.pointerEvents==='none')
    const smallProxy=proxy.length>0||e.closest('label')!==null
    return {target,rect:labelRect||rect,...labelRect?{controlRect:rect}:{},hits:hits.filter(Boolean).length,center:hits[4],name,clipped,complex,smallProxy,
      masked,exceptions:exceptionsFor(e),tab:e.tabIndex,group:locator(e.parentElement),inline:e.matches('a')&&s.display==='inline'&&!!e.closest('p,li,article')}
  })
  const textCuts=[],scrollers=[]
  let count=0,partial=false
  for(const e of document.body.querySelectorAll('*')){
    if(++count>6000){partial=true;break}
    if(!visible(e)||hidden(e))continue
    const s=getComputedStyle(e)
    if(e.scrollWidth>e.clientWidth+1&&/auto|scroll/.test(s.overflowX))scrollers.push(locator(e))
    if(![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue
    if((/hidden|clip/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+1)||
      (/hidden|clip/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+1)||
      clip(e,e.getBoundingClientRect())){
      textCuts.push({target:locator(e),rect:box(e),exceptions:exceptionsFor(e),ellipsis:s.textOverflow==='ellipsis'})
    }
  }
  return {items,textCuts,scrollers,partial:partial||controls.length>250,
    viewport:document.documentElement.clientWidth,width:document.scrollingElement.scrollWidth,
    height:document.scrollingElement.scrollHeight,opaque:[...document.querySelectorAll('iframe,*')].some(e=>e.shadowRoot||e.matches('iframe'))}
}

const center=([x,y,w,h])=>[x+w/2,y+h/2]
export const small=([,,w,h])=>w<24||h<24
export function distance(a,b){
  const [x,y,w,h]=a,[u,v,m,n]=b
  const dx=Math.max(0,x-u-m,u-x-w),dy=Math.max(0,y-v-n,v-y-h)
  return {dx,dy,gap:Math.hypot(dx,dy)}
}
export function overlap(a,b){
  if(!small(a)&&!small(b))return false
  if(!small(a))return overlap(b,a)
  const [x,y]=center(a)
  if(small(b)){
    const [u,v]=center(b)
    return Math.hypot(x-u,y-v)<24||distance([x,y,0,0],b).gap<12||distance([u,v,0,0],a).gap<12
  }
  return distance([x,y,0,0],b).gap<12
}

export function finding(rule,status,why,item={},actual,expected){
  return {rule,status,why,target:item.target||'page',...(item.rect?{rect:item.rect}:{}),
    ...(actual!==undefined?{actual}:{}),...(expected!==undefined?{expected}:{})}
}
export function layoutResults(facts,design={}){
  const rows=[],advice=[],except=[]
  const add=(id,status,reason,item={},...values)=>{
    const exception=design.exceptions?.find(x=>x.rule===id&&item.exceptions?.includes(x.id))
    if(exception){except.push({target:item.target,...exception});return}
    rows.push(finding(id,status,reason,item,...values))
  }
  if(facts.width>facts.viewport+1)add('RWD-01','failed','page-overflow',{},facts.width,facts.viewport)
  if(facts.partial||facts.opaque)for(const id of ['LAY-01','TAP-01','A11Y-01','TYP-01'])
    add(id,'unverified',facts.partial?'collection-limit':'embedded-content')
  for(const t of facts.textCuts)add('TYP-01',t.ellipsis?'unverified':'failed','text-clipped',t)
  for(const [i,a] of facts.items.entries()){
    const {rect:r}=a
    if(a.masked){
      for(const id of ['A11Y-01','LAY-01','TAP-01'])add(id,'unverified','masked',a)
      continue
    }
    if(a.clipped||a.hits<9)add('LAY-01',a.clipped||!a.center||a.hits<5?'failed':'unverified',
      a.clipped?'ancestor-clipping':'obstructed',a,a.clipped||a.hits,a.clipped?'visible':9)
    if(!a.name)add('A11Y-01','failed','missing-name',a)
    if(a.tab<0)add('A11Y-01','unverified','check-roving-focus',a)
    const unknown=a.complex||!a.center||a.hits<9||a.clipped||small(r)&&(a.smallProxy||a.inline)
    if(unknown)add('TAP-01','unverified','check-hit-shape-or-exception',a)
    else if(small(r)){
      const neighbor=facts.items.find(b=>b!==a&&overlap(r,b.rect))
      if(neighbor)add('TAP-01',neighbor.complex||neighbor.masked?'unverified':'failed','target-spacing',a,
        {size:r.slice(2),neighbor:neighbor.target,neighborRect:neighbor.rect},'24 CSS px or spacing exception')
      else advice.push(finding('TAP-01','advice','spacing-exception',a,r.slice(2)))
    }
    if(r[2]<44||r[3]<44)advice.push(finding('TAP-01','advice','enhanced-size',a,r.slice(2),44))
    for(const b of facts.items.slice(i+1)){
      if(a.group!==b.group||b.masked)continue
      const {dx,dy,gap}=distance(r,b.rect)
      if(gap<(design.gap??8)){
        const reason=dx&&dy?'diagonal-gap':dy?'vertical-gap':'horizontal-gap'
        if(design.gap!==undefined)add('GAP-01','failed',reason,a,{gap,neighbor:b.target},design.gap)
        else advice.push(finding('GAP-01','advice',reason,a,{gap,neighbor:b.target},8))
      }
    }
  }
  for(const id of ['LAY-01','TAP-01','TYP-01','RWD-01',...(design.gap===undefined?[]:['GAP-01'])]){
    if(rows.some(r=>r.rule===id))continue
    const noTargets=!facts.items.length&&['TAP-01','GAP-01'].includes(id)
    add(id,noTargets?'excluded':'passed',noTargets?'no-active-controls':'within-limits')
  }
  return {rows,advice,except}
}

// Use a separate replay so keyboard traversal cannot change a pending pointer task.
export async function focusResults(page,items,design={}){
  const rows=[],remaining=new Map(items.filter(i=>i.tab>=0&&!i.masked).map(i=>[i.target,i]))
  const check=(item,status,reason)=>{
    if(!design.exceptions?.some(x=>x.rule==='A11Y-01'&&item.exceptions.includes(x.id)))
      rows.push(finding('A11Y-01',status,reason,item))
  }
  const order=[]
  let arrow=false
  for(let i=0;remaining.size&&i<Math.min(250,items.length+5);i++){
    await page.keyboard.press(arrow?'ArrowRight':'Tab')
    arrow=false
    const result=await page.evaluate(selectors=>{
      const e=document.activeElement,s=getComputedStyle(e),b=e.getBoundingClientRect()
      const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
      const target=selectors.find(k=>e.matches(k))
      const peer=e instanceof HTMLInputElement&&e.type==='radio'&&!!e.name&&selectors.some(k=>{
        const r=document.querySelector(k)
        return r!==e&&r instanceof HTMLInputElement&&r.type==='radio'&&r.name===e.name&&r.form===e.form&&!r.disabled
      })
      return {target,peer,hit:!!hit&&e.contains(hit),indicator:e.matches(':focus-visible')&&
        ((s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0&&s.outlineColor!=='rgba(0, 0, 0, 0)')||s.boxShadow!=='none')}
    },[...remaining.keys()])
    if(!result.target)continue
    const item=remaining.get(result.target)
    arrow=result.peer
    order.push(result.target)
    remaining.delete(result.target)
    if(!result.hit)check(item,'failed','focus-obscured')
    if(!result.indicator)check(item,'unverified','inspect-custom-focus')
  }
  for(const item of remaining.values())check(item,'unverified','keyboard-unreached')
  if(!rows.length)rows.push(finding('A11Y-01','passed','tab-traversal',{},order))
  return rows
}
