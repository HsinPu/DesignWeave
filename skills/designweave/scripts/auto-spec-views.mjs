import {ensure,fields,text} from './spec-model.mjs'
const label=(n)=>String(n).padStart(2,'0')
const clip=(s,n)=>s.length<=n?s:s.slice(0,n-1).toWellFormed()+'…'
const apiLink=a=>a?.api?{api:a.api,...(a.error?{error:a.error}:{})}:{}

// The renderer supports adjacent cells and up to two directed tracks per pair.
// Bound the search. Preserve the textual transitions when a map cannot be drawn.
export function arrange(steps){
  const states=[...new Set(steps.flatMap(s=>[s.from,s.to]))]
  if(!states.length||states.length>35||states.some(name=>name.length>20))return
  const edges=states.map(()=>new Set()),pairs=new Map(),reachable=new Set([states[0]])
  for(const {from,to} of steps){
    const a=states.indexOf(from),b=states.indexOf(to)
    if(a===b)return
    const key=[a,b].sort().join('/')
    pairs.set(key,(pairs.get(key)||0)+1)
    if(pairs.get(key)>2)return
    edges[a].add(b);edges[b].add(a)
  }
  for(const v of reachable)for(const e of steps)if(e.from===v)reachable.add(e.to)
  if(reachable.size!==states.length||edges.some(e=>e.size>8))return
  const cells=Array.from({length:35},(_,i)=>i)
  const pos=new Map(),used=new Map()
  // Two diagonals through the same cell would put different serial numbers at
  // exactly the same midpoint. Detect the opposite pair before placing a node.
  const crosses=(cell,other)=>{
    const x=cell%5,y=other%5
    if(x===y||Math.floor(cell/5)===Math.floor(other/5))return false
    const a=used.get(cell-x+y),b=used.get(other-y+x)
    return a!==undefined&&b!==undefined&&edges[a].has(b)
  }
  const distance=(i,j)=>Math.max(Math.abs((i%5)-(j%5)),Math.abs(Math.floor(i/5)-Math.floor(j/5)))
  let budget=40000
  const place=()=>{
    if(pos.size===states.length)return true
    const known=id=>[...edges[id]].filter(n=>pos.has(n))
    const index=states.map((_,i)=>i).filter(i=>!pos.has(i)).sort((a,b)=>
      known(b).length-known(a).length||edges[b].size-edges[a].size||a-b)[0]
    const adjacent=known(index)
    for(const cell of cells){
      if(--budget<0)return false
      if(used.has(cell)||adjacent.some(i=>distance(pos.get(i),cell)!==1||crosses(cell,pos.get(i))))continue
      if(edges[index].size>cells.filter(k=>distance(cell,k)===1&&(!used.has(k)||adjacent.some(i=>pos.get(i)===k))).length)continue
      pos.set(index,cell);used.set(cell,index)
      if(place())return true
      pos.delete(index);used.delete(cell)
    }
    return false
  }
  if(!place())return
  const width=Math.max(...[...pos.values()].map(k=>k%5))+1
  const grid=Array.from({length:Math.floor(Math.max(...pos.values())/5)+1},()=>Array(width).fill(null))
  for(const [i,k] of pos)grid[Math.floor(k/5)][k%5]=states[i]
  return grid
}

function crossed(steps,grid){
  if(!Array.isArray(grid)||!grid.every(row=>Array.isArray(row)))return false
  const pos=new Map(),edges=new Map()
  grid.forEach((row,y)=>row.forEach((state,x)=>{if(state)pos.set(state,[x,y])}))
  if(pos.size!==grid.flat().filter(Boolean).length)return false
  for(const {from,to} of steps){
    if(!pos.has(from)||!pos.has(to))return false
    const [x,y]=pos.get(from),[u,v]=pos.get(to)
    if(Math.abs(x-u)!==1||Math.abs(y-v)!==1)continue
    const center=(x+u)+'/'+(y+v)
    const slope=(x-u)*(y-v)
    if(edges.has(center)&&edges.get(center)!==slope)return true
    edges.set(center,slope)
  }
  return false
}

function contract(op,acceptance,facts){
  fields(op,'id title facts auth access retry status parameters returns failures','operation')
  ensure(Array.isArray(op.facts)&&op.facts.length,'Operation needs original contract evidence')
  const records=op.facts.map(id=>facts.find(f=>f.id===id))
  ensure(records.every(f=>f&&f.type==='current'&&['service','contract','guide'].includes(f.kind)),
    op.id+' requires service or contract evidence. Caller-only information belongs in a draft.')
  function value(key){
    const items=new Set(records.map(f=>f.attributes?.[key]).filter(Boolean))
    ensure(items.size===1,op.id+' needs one verified '+key)
    return [...items][0]
  }
  const method=value('method').toUpperCase(),path=value('path')
  const linked=acceptance.filter(a=>a.api===op.id)
  const requirements=[...new Set(linked.flatMap(a=>a.requirements))]
  ensure(linked.some(a=>!a.error),op.id+' needs a success criterion')
  ensure(Array.isArray(op.failures)&&op.failures.length,op.id+' missing failures. Use a text contract if unsupported.')
  const failures=op.failures.map(f=>{
    fields(f,'check status type instance','failure')
    const a=linked.find(a=>a.id===f.check)
    ensure(a?.error,op.id+' needs a matching acceptance error for '+f.check)
    const {check,...response}=f
    return {...response,code:a.error,when:a.given+' · '+a.when,recover:a.then}
  })
  const {id,title,auth,access,retry,status,parameters,returns}=op
  return {id,title,method,path,contract:{auth,access,retry,status,parameters,returns,failures,requirements}}
}
function journey(item,checks,questions,links,textOnly){
  fields(item,'id title moves diagram noSequence','journey')
  const {id,title,moves}=item
  ensure(Array.isArray(moves)&&moves.length>0&&moves.length<=60,'A journey needs 1–60 transitions')
  const steps=[],messages=[],nodes=[]
  const node=(m,a)=>({title:clip(m.label||m.event||a.when,16),actor:m.actor,detail:m.effect||a.then,refs:[a.id]})
  let main
  for(const [index,m] of moves.entries()){
    fields(m,'from to check actor event label guard effect branch messages recoveryOf','transition')
    const a=checks.find(a=>a.id===m.check)
    ensure(a,'Unknown acceptance in '+id+' move '+(index+1))
    for(const k of ['actor','from','to'])text(m[k],id+' '+k,k==='actor'?32:360)
    if(m.label!==undefined)text(m.label,'label',16)
    const step={from:m.from,to:m.to,event:m.event||a.when,actor:m.actor,guard:m.guard||a.given,effect:m.effect||a.then,
      requirements:a.requirements,...apiLink(a)}
    steps.push(step)
    if(!index){
      ensure(!m.branch,'First move cannot be a branch')
      nodes.push({id:'P01',title:clip(m.from,16),actor:m.actor,detail:a.given,refs:[a.id]})
    }
    const n=label(nodes.length+1),key='P'+n
    if(m.recoveryOf){
      const origin=nodes.find(n=>n.branch?.id===m.recoveryOf)
      ensure(!m.branch&&origin?.branch.returnTo&&origin.branch.refs.includes(a.id),id+' invalid recovery reference')
      ensure(steps.slice(0,-1).some(s=>s.to===m.from),id+' unreachable recovery')
    }else if(m.branch){
      const b=m.branch
      fields(b,'question pass fail returnTo','branch')
      text(b.question,'Decision label',16)
      const branch={id:'B'+n,...node(m,a),pass:b.pass,fail:b.fail}
      if(b.returnTo)branch.returnTo=b.returnTo
      nodes.push({id:key,title:b.question,actor:m.actor,detail:step.guard,refs:[a.id],branch})
    }else{
      main={m,a}
      nodes.push({id:key,...node(m,a)})
    }
    const first=messages.length
    ensure(m.messages===undefined||Array.isArray(m.messages),'messages must be a list')
    for(const x of m.messages||[]){
      fields(x,'from to label kind wire','message')
      ensure(x.wire===undefined||typeof x.wire==='boolean','wire must be boolean')
      const wire=x.wire===false?{}:apiLink(a)
      const missing=wire.api&&textOnly.some(t=>t.id===a.id&&t.api===wire.api)
      const kind=x.kind||(wire.error||missing?'exception':'call')
      messages.push({from:x.from,to:x.to,label:x.label||step.event,kind,...wire})
    }
    links.push({flow:id,step:index+1,node:m.recoveryOf?'P'+m.recoveryOf.slice(1):key,branch:m.recoveryOf||(m.branch?'B'+n:null),check:a.id,
      messages:messages.slice(first).map((_,i)=>first+i+1)})
  }
  const end=main
  nodes.push({id:'P'+label(nodes.length+1),title:clip(end.m.to,16),actor:end.m.actor,detail:end.m.effect||end.a.then,refs:[end.a.id]})
  const flow={id,title,steps}
  if(nodes.length<=16)flow.process=nodes
  else questions.push(id+' 流程超過 16 個主節點，需依任務拆圖。')
  const diagram=item.diagram||arrange(steps)
  if(diagram)flow.diagram=diagram
  else questions.push(id+' 狀態無法在同一張圖上清楚排列，保留轉移表，需拆分或核對可達性。')
  if(messages.length){
    const actors=[...new Set(messages.flatMap(m=>[m.from,m.to]))]
    if(actors.length<=6&&messages.length<=36)flow.sequence={title:clip(title,128),actors,messages}
    else{
      questions.push(id+' 時序超過 6 位參與者或 36 則訊息，需依任務拆圖。')
      for(const msg of messages)questions.push(id+' · '+msg.from+' → '+msg.to+' · '+msg.label)
    }
  }
  return flow
}
// Independent shortcuts and alternate transitions must not appear to form a chain.
// Keep authored branch and return references intact.
function divide(item){
  if(!Array.isArray(item.moves)||item.diagram||item.moves.some(m=>m.branch||m.recoveryOf))return [item]
  const parts=[]
  let pairs=new Map(),moves=[]
  for(const m of item.moves){
    const pair=JSON.stringify([m.from,m.to].sort())
    if(moves.length&&(moves.length===14||moves.at(-1).to!==m.from||pairs.get(pair)===2)){
      parts.push(moves)
      moves=[];pairs=new Map()
    }
    pairs.set(pair,(pairs.get(pair)||0)+1)
    moves.push(m)
  }
  parts.push(moves)
  return parts.map((moves,i)=>({...item,moves,...(i?{id:item.id+'-'+(i+1),title:clip(item.title+' · '+(i+1),180)}:{})}))
}
// Text-only endpoints have no error anchors. Preserve their codes in the readable
// draft and its trace without exporting a fictitious operation or dead link.
function textErrors(api,checks,flows,questions){
  const plain=new Set(api.filter(a=>!a.contract).map(a=>a.id))
  const missing=[]
  const detach=(ref,key,id)=>{
    if(!plain.has(ref.api)||!('error' in ref))return
    text(ref.error,id+' error code',120)
    missing.push({id,api:ref.api,code:ref.error})
    if(typeof ref[key]==='string'&&!ref[key].includes(ref.error))ref[key]=ref.error+' · '+ref[key]
    delete ref.error
  }
  for(const a of checks)detach(a,'when',a.id)
  for(const f of flows){
    for(const step of f.steps||[])detach(step,'event',f.id)
    for(const m of f.sequence?.messages||[])detach(m,'label',f.id)
  }
  for(const issue of missing)questions.push(issue.id+' · '+issue.api+' · '+issue.code+' 只保留文字，待核對錯誤契約。')
  return missing
}
export function compileViews(brief,acceptance,facts){
  const questions=[],links=[]
  if(brief.api!==undefined)ensure(Array.isArray(brief.api),'api must be a list')
  ensure(!brief.journeys||!brief.flows,'Choose one flow source')
  const api=[...(brief.operations||[]).map(op=>contract(op,acceptance,facts)),...(brief.api||[])]
  ensure(new Set(api.map(a=>a.id)).size===api.length,'Each endpoint needs one unique ID')
  ensure(new Set(api.map(a=>a.method+' '+a.path)).size===api.length,'Describe each operation only once')
  const manual=structuredClone(brief.flows)
  const textOnly=textErrors(api,acceptance,manual||[],questions)
  const journeys=(brief.journeys||[]).flatMap(divide)
  const flows=manual||journeys.map(j=>journey(j,acceptance,questions,links,textOnly))
  // Change only the positions on generated copies. Actor, guard, order, facts
  // and manual source grids remain unchanged. Browser checks still run afterward.
  for(const flow of flows){
    if(flow.diagram&&crossed(flow.steps,flow.diagram))flow.diagram=arrange(flow.steps)||flow.diagram
  }
  const local=[]
  for(const j of journeys)if(j.noSequence!==undefined){
    ensure(flows.some(f=>f.sequence)&&!brief.notApplicable?.sequence,'Use notApplicable.sequence for a wholly local document')
    ensure(j.moves.every(m=>!m.messages?.length&&!acceptance.find(a=>a.id===m.check)?.api),
      j.id+' cannot exclude a sequence with messages or operations')
    local.push({flow:j.id,decision:j.noSequence,checks:j.moves.map(m=>m.check)})
  }
  for(const a of api)if(!a.contract)questions.push(a.id+' 僅有文字說明，未產生結構化端點匯出。')
  return {api,flows,questions,links,local,textOnly}
}
