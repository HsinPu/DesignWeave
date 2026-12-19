// Runs in Chromium. Keep input values, text, account names and selectors out of diagnostics.
// Check spacing during real journeys. Only the independent surface pass may move focus.
export async function inspectPanels({route,focus=false}={}){
  if(focus){
    await document.fonts.ready
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  }
  const root=document.documentElement
  const active=[...document.querySelectorAll('[data-page]')].filter(el=>el.getClientRects().length)
  const hosts=document.querySelectorAll(route?'[data-page="'+route+'"] dw-section':'dw-section')
  const panels=[]
  for(const n of hosts){
    const shadow=n.shadowRoot
    const panel=shadow.querySelector('section')
    if(!panel.getClientRects().length||!panel.innerText.trim())continue
    const {height,width}=panel.getBoundingClientRect()
    const controls=[...panel.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')]
      .filter(el=>!el.matches(':disabled')&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible')
    const boxes=controls.map(el=>el.getBoundingClientRect())
    const action=el=>el.matches('a[href],button,summary,[role=button]')
    const issues=[]
    let gap=null
    for(const [i,el] of controls.entries()){
      const box=boxes[i]
      const label=el.getAttribute('aria-label')||el.labels?.[0]?.textContent||el.textContent
      if(!label?.trim())issues.push([i,'unnamed'])
      if(el.tabIndex<0)issues.push([i,'tab-order'])
      if(box.height<43.5||box.width<24&&el.type!=='checkbox')issues.push([i,'size'])
      if(action(el)&&el.scrollWidth>el.clientWidth+2)issues.push([i,'text-overflow'])
      if(action(el))for(let j=0;j<i;j++){
        if(!action(controls[j]))continue
        const b=boxes[j]
        const distance=Math.hypot(Math.max(0,box.left-b.right,b.left-box.right),Math.max(0,box.top-b.bottom,b.top-box.bottom))
        gap=gap===null?distance:Math.min(distance,gap)
        if(distance<5.99)issues.push([i,'spacing',j])
      }
      if(!focus)continue
      el.scrollIntoView({behavior:'instant',block:'center',inline:'center'})
      el.focus({preventScroll:true})
      if(shadow.activeElement!==el)issues.push([i,'focus'])
      const {left,top,width:w,height:h}=el.getBoundingClientRect()
      const hit=shadow.elementFromPoint(left+w/2,top+h/2)
      if(!hit||!el.contains(hit))issues.push([i,'covered'])
    }
    panels.push({key:n.dataset.section,w:Math.round(width),h:Math.round(height),spill:panel.scrollWidth-panel.clientWidth,
      controls:controls.length,actions:controls.filter(action).length,gap,issues})
  }
  return {overflow:root.scrollWidth-root.clientWidth,panels,
    active:active.map(el=>el.dataset.page),hash:location.hash.slice(1)||'home'}
}
