// Process charts show actions, exclusive decisions and recovery. State changes and actor messages
// remain separate views. One source supplies the diagram, textual equivalent and walkthrough.
import {esc,anchor,operationLink,requirementLinks} from './spec-view.mjs'

const nodeKey=(f,v)=>f.id+'-node-'+v.id
const nodes=f=>f.process.flatMap(step=>step.branch?[step,step.branch]:[step])
const nodeType=(f,v)=>v===f.process[0]?'開始':v.branch?'判斷':
  v.returnTo?'返回':v.pass||v===f.process.at(-1)?'結束':'處理'
const limit=(text,n)=>[...text].length>n?[...text].slice(0,n-1).join('')+'…':text
const next=(f,v)=>{
  const i=f.process.indexOf(v)
  const forward=i<0?f.process.find(a=>a.id===v.returnTo):f.process[i+1]
  const actions=forward?[[forward,v.branch?.pass||(i<0?'返回':'下一步')]]:[]
  if(v.branch)actions.push([v.branch,v.branch.fail])
  return actions
}

export function chart(f,small,base=''){
  const main=f.process
  const x=small?79:134
  const radius=small?65:99,diamond=small?76:119
  const longest=Math.max(...main.map(v=>[...(v.branch?.fail||'')].length))
  const gap=Math.max(small?39:64,13*longest+10)
  const right=x+diamond+gap+radius
  const gutter=right+radius+13
  const heights=main.map(item=>item.branch?42:23)
  const y=[heights[0]+7]
  for(let i=1;i<main.length;i++)y.push(y.at(-1)+heights[i]+heights[i-1]+(small?31:27))
  const returns=main.filter(p=>p.branch?.returnTo).map(p=>p.branch)
  const w=gutter+Math.max(0,returns.length-1)*9+8,h=y.at(-1)+heights.at(-1)+7
  const items=[],arrows=[]
  function draw(v,a,b){
    const type=nodeType(f,v)
    const shape=v.branch?`<path d="M0 -42 L${diamond} 0 0 42 ${-diamond} 0Z"/>`:
      `<rect x="${-radius}" y="-23" width="${2*radius}" height="46" rx="${type==='開始'||type==='結束'?23:6}"/>`
    const details=v.id+' · '+v.actor+' · '+v.title
    const cap=small?8:13
    const meta=limit(v.id,5)+' · '+limit(v.actor,small?5:8)
    items.push(`<a href="${esc(base)}#${nodeKey(f,v)}" data-pick-node="${v.id}" aria-label="${esc(details)}" class="pc-node ${v.branch?'fork':v.pass?'exception':type==='處理'?'task':'terminus'}">
      <title>${esc(details)}</title><g transform="translate(${a} ${b})">${shape}
      <text y="-6" class="pc-meta">${esc(meta)}</text><text y="12">${esc(limit(v.title,cap))}</text></g></a>`)
  }
  function arrow(from,to,d,tx,ty,dir,caption='',lx=0,ly=0,back=false){
    const points=dir==='down'?'0,0 -5,-8 5,-8':dir==='left'?'0,0 8,-5 8,5':'0,0 -8,-5 -8,5'
    arrows.push(`<g class="pc-edge${dir==='right'?' across':''}${back?' loop':''}" data-pair="${from.id} ${to.id}">
      <path d="${d}"/><polygon transform="translate(${tx} ${ty})" points="${points}"/>
      ${caption?`<text x="${lx}" y="${ly}">${esc(caption)}</text>`:''}</g>`)
  }
  main.forEach((v,i)=>{
    const b=v.branch
    draw(v,x,y[i])
    if(main[i+1]){
      const a=y[i]+heights[i],z=y[i+1]-heights[i+1]-2
      arrow(v,main[i+1],`M${x} ${a}V${z-5}`,x,z,'down',b?.pass,x+9,a+16)
    }
    if(!b)return
    const end=right-radius-2
    draw(b,right,y[i])
    arrow(v,b,`M${x+diamond} ${y[i]}H${end-5}`,end,y[i],'right',b.fail,(end+x+diamond)/2,y[i]-8)
    if(b.returnTo){
      const j=main.findIndex(p=>p.id===b.returnTo)
      const peers=returns.filter(r=>r.returnTo===b.returnTo)
      const line=y[j]+(peers.indexOf(b)-(peers.length-1)/2)*-11
      const side=gutter+returns.indexOf(b)*9
      const tip=x+radius+2
      arrow(b,main[j],`M${right+radius} ${y[i]}H${side}V${line}H${tip+5}`,tip,line,'left',peers.at(-1)===b?'返回 '+limit(b.returnTo,6):'',right,line-5,true)
    }
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="group" class="process-chart ${small?'pc-small':'pc-wide'}" aria-label="${esc(f.title)} 作業流程圖">
    <title>${esc(f.title)}</title><desc>由上往下讀。菱形表示條件，右邊是另一個處置，虛線返回前一步。逐步說明提供完整文字。</desc>
    ${arrows.join('')}${items.join('')}</svg>`
}

export function related(s,refs){
  const cases=refs.map(id=>s.acceptance.find(a=>a.id===id))
  const requirements=[...new Set(cases.flatMap(a=>a.requirements))]
  return `<div class="pc-refs">${requirementLinks({requirements})} ${cases.map(a=>anchor('acceptance',a.id)).join(' ')}
   ${[...new Set(cases.map(operationLink))].join(' ')}</div>`
}
export function processLinks(s,op){
  const refs=new Set(s.acceptance.filter(a=>a.api===op.id).map(a=>a.id))
  const links=s.flows.filter(f=>f.process).flatMap(f=>nodes(f).filter(v=>v.refs.some(r=>refs.has(r))).map(v=>
    `<a href="workflows.html#${nodeKey(f,v)}">${v.id} ${esc(v.title)}</a>`))
  return links.length?`<div class="process-links"><strong>流程圖</strong>${links.join('')}</div>`:''
}
export function processPanel(s,f){
  const rows=nodes(f).map(v=>{
    const actions=next(f,v)
    return `<li id="${nodeKey(f,v)}" data-point="${v.id}">
      <h3><a href="#${nodeKey(f,v)}" data-pick-node="${v.id}">${v.id}　${esc(v.title)}</a><small>${esc(v.actor)} · ${nodeType(f,v)}</small></h3>
      <p>${esc(v.detail)}</p>${related(s,v.refs)}
      <div class="pc-out">${actions.map(([q,label])=>`<a href="#${nodeKey(f,q)}" data-follow="${q.id}">${esc(label)} → ${q.id} ${esc(q.title)}</a>`).join('')||'這條路徑到此結束。'}</div>
    </li>`
  }).join('')
  return `<div data-procedure class="process">
    <div class="pc-board"><figure>
      <figcaption><b>${nodes(f).length} 個節點</b><span>◇ 判斷</span><span>┄ 返回</span>
      <button type="button" data-svg class="no-print">下載 SVG</button></figcaption>
      ${chart(f,false)}${chart(f,true)}</figure>
      <div class="pc-guide no-print">
        <div class="row"><strong>路徑演練</strong><div class="actions"><button type="button" data-prev disabled>上一步</button><button type="button" data-restart>回起點</button></div></div>
        <div class="pc-current" aria-live="polite"></div>
        <div class="pc-path"><b>最近經過</b><output></output></div>
        <p class="muted">點圖中的任一步可從該處開始。沿箭頭選擇下一步，只演練路徑，不更新驗收結果。</p>
        ${f.process.some(n=>n.branch)?`<div class="pc-jumps"><b>選擇判斷點</b>${f.process.filter(n=>n.branch).map(v=>
          `<a href="#${nodeKey(f,v)}" data-pick-node="${v.id}"><span>${v.id}　${esc(v.title)}</span><span>${esc(v.branch.fail)} → ${esc(v.branch.title)}</span></a>`).join('')}</div>`:''}
        <button type="button" data-ledger>逐步說明 ↓</button>
      </div>
    </div>
    <section class="pc-ledger"><h3 tabindex="-1">逐步說明</h3><ol>${rows}</ol></section>
  </div>`
}

// Clone the drawn attributes, drop actions, and export a standalone SVG that needs no external CSS.
export function processBrowser(){
  for(const holder of document.querySelectorAll('[data-procedure]')){
    const flow=holder.closest('[data-flow]')
    const graph=holder.querySelector('.pc-wide')
    const back=holder.querySelector('[data-prev]')
    const restart=holder.querySelector('[data-restart]')
    const note=holder.querySelector('.pc-current')
    const records=[...holder.querySelectorAll('[data-point]')]
    const lookup=new Map(records.map(r=>[r.dataset.point,r]))
    const start=records[0].dataset.point
    let trail=[]
    const modes=[...flow.querySelectorAll('[data-mode]')]
    function show(path,focus=false){
      trail=path.slice(-32)
      const id=trail.at(-1),record=lookup.get(id)
      for(const n of holder.querySelectorAll('[data-pick-node]'))n.dataset.mark=n.dataset.pickNode===id?'active':trail.includes(n.dataset.pickNode)?'visited':''
      const passage=new Set(trail.slice(1).map((item,i)=>trail[i]+' '+item))
      for(const edge of holder.querySelectorAll('[data-pair]'))edge.classList.toggle('traversed',passage.has(edge.dataset.pair))
      const selected=record.cloneNode(true)
      selected.removeAttribute('id')
      selected.removeAttribute('data-point')
      const label=selected.querySelector('[data-pick-node]')
      label.replaceWith(label.textContent)
      note.replaceChildren(...selected.childNodes)
      holder.querySelector('output').textContent=trail.slice(-9).join(' → ')
      back.disabled=trail.length<2
      if(focus)(note.querySelector('[data-follow]')||restart).focus({preventScroll:true})
    }
    function reveal(){
      const node=records.find(r=>r.id===location.hash.slice(1))
      const toggle=modes.find(button=>location.hash==='#'+flow.id+'-'+button.dataset.mode)
      if(!node&&!toggle)return
      ;(toggle||modes.find(button=>button.dataset.mode==='process')).click()
      if(node)show([node.dataset.point])
      const target=node&&getComputedStyle(holder.querySelector('.pc-board')).gridTemplateColumns.split(' ').length===1?note:flow
      target.scrollIntoView({block:target===note?'center':'start'})
    }
    function bringIntoView(){
      const focus=note.getBoundingClientRect()
      if(focus.top<0||focus.bottom>innerHeight)note.scrollIntoView({block:'center'})
    }
    holder.addEventListener('click',event=>{
      const a=event.target.closest('[data-pick-node],[data-follow]')
      if(!a||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
      event.preventDefault()
      const {pickNode,follow}=a.dataset
      const base=a.closest('[data-point]')?.dataset.point
      show(pickNode?[pickNode]:[...(base&&base!==trail.at(-1)?[base]:trail),follow],true)
      bringIntoView()
    })
    back.onclick=()=>{if(trail.length>1)show(trail.slice(0,-1),true)}
    restart.onclick=()=>show([start],true)
    holder.querySelector('[data-ledger]').onclick=()=>{
      const title=holder.querySelector('.pc-ledger>h3')
      title.focus()
      title.scrollIntoView({block:'start'})
    }
    holder.querySelector('[data-svg]').onclick=()=>{
      const copy=graph.cloneNode(true)
      const originals=graph.querySelectorAll('*')
      const elements=copy.querySelectorAll('*')
      for(const [i,node] of elements.entries()){
        const style=getComputedStyle(originals[i])
        const attrs=['color','fill','stroke','stroke-width','stroke-dasharray','text-anchor','font-size','font-weight','font-family']
        for(const name of attrs)node.setAttribute(name,style.getPropertyValue(name))
        node.removeAttribute('href')
      }
      const first=copy.querySelector('g,a')
      const rect=document.createElementNS('http://www.w3.org/2000/svg','rect')
      rect.setAttribute('width','100%')
      rect.setAttribute('height','100%')
      rect.setAttribute('fill',getComputedStyle(graph.parentElement).backgroundColor)
      copy.insertBefore(rect,first)
      copy.setAttribute('width',graph.viewBox.baseVal.width*2)
      copy.setAttribute('height',graph.viewBox.baseVal.height*2)
      const blob=new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'})
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download=document.documentElement.dataset.layout+'-'+flow.id+'-flowchart.svg'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),3000)
    }
    show([start])
    addEventListener('hashchange',reveal)
    // File navigation can resolve :target only after a deferred script has run.
    addEventListener('load',()=>requestAnimationFrame(reveal),{once:true})
    reveal()
  }
}
