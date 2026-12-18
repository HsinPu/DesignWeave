// Serialized into the trusted offline document. Return identifiers and numbers, never page text.
export function inspectScreen(){
  const all=(q,root=document)=>[...root.querySelectorAll(q)]
  const visible=n=>n?.getClientRects().length&&getComputedStyle(n).visibility==='visible'
  const rect=n=>n.getBoundingClientRect()
  const inside=(a,b,t=2)=>a.left>=b.left-t&&a.right<=b.right+t&&a.top>=b.top-t&&a.bottom<=b.bottom+t
  const overlap=(a,b,t=2)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>t&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>t
  const place=n=>[n.closest('[id]')?.id||'body',n.localName,typeof n.className==='string'?n.className.split(' ')[0]:''].join('/')
  const items=new Set()
  const fail=(kind,n)=>items.add(kind+'@'+place(n))
  const color=s=>s.match(/[.\d]+/g)?.map(Number)||[0,0,0,0]
  const blend=(a,b)=>a.slice(0,3).map((v,i)=>(a[3]??1)*v+(1-(a[3]??1))*b[i])
  const lum=a=>a.slice(0,3).map(v=>v/255).map(v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)
  let contrast=0,boxes=0,controls=0
  const root=document.documentElement
  if(root.scrollWidth>root.clientWidth+1)fail('page-overflow',root)
  if(!visible(document.querySelector('h1'))||all('h1').length!==1||all('#sections a').length!==8)fail('headings',root)
  const range=document.createRange()
  for(const el of all('body *')){
    if(!(el instanceof HTMLElement)||el.closest('select,button:disabled,script,style')||!visible(el)||!el.offsetWidth||!el.offsetHeight)continue
    const nodes=[...el.childNodes].filter(n=>n.nodeType===3&&n.nodeValue.trim())
    if(!nodes.length)continue
    const cs=getComputedStyle(el)
    if(!+cs.opacity||cs.clipPath==='inset(100%)'&&el.offsetWidth===1&&el.offsetHeight===1)continue
    const bgs=[]
    for(let n=el;n;n=n.parentElement){
      const bg=color(getComputedStyle(n).backgroundColor)
      if(bg[3]!==0)bgs.push(bg)
      if(bg.length===3)break
    }
    const bg=bgs.reverse().reduce((v,b)=>blend(b,v),[255,255,255])
    const a=lum(blend(color(cs.color),bg))+.05,b=lum(bg)+.05
    const ratio=Math.max(a,b)/Math.min(a,b)
    contrast++
    if(ratio+.005<(parseFloat(cs.fontSize)>=(parseInt(cs.fontWeight)>=700?18.67:24)?3:4.5))fail('contrast',el)
    if(['hidden','clip'].includes(cs.overflowX)&&el.scrollWidth>el.clientWidth+2&&cs.textOverflow!=='ellipsis')fail('clipped',el)
    for(const node of nodes){
      range.selectNodeContents(node)
      for(const r of range.getClientRects()){
        if(!r.width||!r.height)continue
        boxes++
        if(r.right>root.clientWidth+2&&!el.closest('pre,.diagram-scroll,.table-scroll,.scroll,.table-wrap,.table,.rail,.wr-scroll,.seq-scroll,code')){
          let scroll=false
          for(let n=el;n&&!scroll;n=n.parentElement)scroll=['auto','scroll'].includes(getComputedStyle(n).overflowX)
          if(!scroll)fail('text-overflow',el)
        }
      }
    }
  }
  for(const group of all('.actions,.chips,[data-actions],[data-modes],.pc-out,.toolbar')){
    const targets=all('a,button,select,input',group).filter(visible)
    controls+=targets.length
    for(const [i,n] of targets.entries()){
      const r=rect(n)
      if(!r.width||!r.height)fail('empty-control',n)
      for(const m of targets.slice(i+1))if(!n.contains(m)&&!m.contains(n)&&overlap(r,rect(m)))fail('controls-overlap',n)
    }
  }
  function charts(){
    for(const svg of all('svg').filter(visible)){
      const labels=all('text',svg).filter(visible)
      for(const [i,n] of labels.entries()){
        const r=rect(n)
        if(!inside(r,rect(svg),3))fail('svg-clipped',n)
        for(const m of labels.slice(i+1))if(overlap(r,rect(m),3))fail('labels-overlap',n)
      }
      for(const n of all('[data-route] circle,.route circle',svg))for(const m of all('[data-state] rect',svg)){
        if(overlap(rect(n),rect(m)))fail('arrow-overlap',n)
      }
    }
  }
  charts()
  for(const group of all('[data-flow]')){
    const initial=group.querySelector('[data-mode][aria-pressed=true]')
    for(const b of all('[data-mode]',group)){
      b.click()
      const panel=group.querySelector('[data-mode-panel="'+b.dataset.mode+'"]')
      if(!visible(panel)||b.getAttribute('aria-pressed')!=='true')fail('mode',b)
      if(root.scrollWidth>root.clientWidth+1)fail('mode-overflow',b)
      charts()
    }
    initial?.click()
  }
  return {issues:[...items],contrast,boxes,controls,theme:root.dataset.theme,width:innerWidth}
}
export function printAudit(ids){
  const issues=[]
  const visible=e=>e?.getClientRects().length&&getComputedStyle(e).visibility==='visible'
  const before=[...document.querySelectorAll('details,[data-mode-panel]')].map(n=>[n,n.open,n.hidden])
  dispatchEvent(new Event('beforeprint'))
  for(const id of ids)if(!visible(document.getElementById(id)))issues.push('missing-print@'+id)
  for(const node of document.querySelectorAll('[data-mode-panel]')){
    if(!visible(node))issues.push('hidden-print@'+node.dataset.modePanel)
  }
  dispatchEvent(new Event('afterprint'))
  if(before.some(([n,open,hidden])=>open!==n.open||hidden!==n.hidden))issues.push('print-restore@main')
  return issues
}
export function contents(){
  const ids=[...document.querySelectorAll('[id]')].map(e=>e.id)
  const links=[...document.querySelectorAll('a[href]')].map(e=>e.getAttribute('href'))
  const deep=[]
  for(const id of ids){
    const el=document.getElementById(id)
    if(!el.matches('[data-edge],[data-point],details[data-result],[data-variant],[data-mode]'))continue
    const url=location.href.split('#')[0]+'#'+id
    history.replaceState(null,'',url)
    dispatchEvent(new HashChangeEvent('hashchange'))
    if(!el.getClientRects().length||(el.matches('details')&&!el.open))deep.push(id)
  }
  return {ids,links,deep,headings:document.querySelectorAll('h1,h2').length}
}
