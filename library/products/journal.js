// A product owns its data and policy. Drafts only refer to the version they read.
// Plain structured data, no DOM, network, persistent storage or credentials.
function createJournal({site,scenario,initial,allow,reduce}) {
  if(!site||!scenario||typeof allow!=='function'||typeof reduce!=='function')throw Error('Incomplete journal')
  const copy=structuredClone
  const seed=copy(initial)
  let data=copy(seed),revision=0,serial=0,epoch=0
  const receipts=new Map(),drafts=new Map(),history=[]
  function snapshot(){return {site,scenario,revision,data:copy(data)}}
  function begin(role,action,target,payload){
    if(![role,action,target].every(x=>typeof x==='string'&&x.trim()))throw Error('Missing identity')
    const draft={site,scenario,epoch,operation:++serial,revision,role,action,target,payload:copy(payload)}
    drafts.set(serial,JSON.stringify(draft))
    return draft
  }
  function commit(request,actor){
    const r=copy(request)
    const fail=error=>({ok:false,error,revision})
    if(!r||r.site!==site||r.scenario!==scenario||r.epoch!==epoch||
      !Number.isSafeInteger(r.operation)||r.operation<1||r.operation>serial)return fail('scope')
    if(!actor||actor!==r.role||!allow(copy(data),copy(r)))return fail('role')
    const saved=receipts.get(r.operation)
    if(saved){
      if(saved.identity!==JSON.stringify(r))return fail('conflict')
      return {ok:true,repeated:true,receipt:copy(saved.receipt)}
    }
    if(!drafts.has(r.operation))return fail('cancelled')
    if(drafts.get(r.operation)!==JSON.stringify(r))return fail('changed')
    if(r.revision!==revision)return fail('stale')
    const next=copy(data)
    const change=reduce(next,copy(r))
    if(!change||change.error)return fail(change?.error||'rejected')
    const receipt=copy({site,scenario,operation:r.operation,role:r.role,action:r.action,
      target:r.target,revision:revision+1,result:change.result})
    const identity=JSON.stringify(r)
    data=copy(next)
    revision++
    drafts.delete(r.operation)
    receipts.set(r.operation,{identity,receipt})
    history.push(receipt)
    return {ok:true,repeated:false,receipt:copy(receipt)}
  }
  function reset(){epoch++;data=copy(seed);revision=serial=0;receipts.clear();drafts.clear();history.length=0}
  const cancel=r=>r?.epoch===epoch&&drafts.get(r.operation)===JSON.stringify(r)&&drafts.delete(r.operation)
  return {begin,commit,cancel,snapshot,history:()=>copy(history),reset}
}

// Keys are compared as a set. A repeated line or an identical total never covers a missing item.
function matchLines(expected,actual,keys,fields){
  const key=row=>JSON.stringify(keys.map(k=>row[k]))
  const valid=row=>[...keys,...fields].every(k=>Object.hasOwn(row,k)&&row[k]!=null)
  if(!keys.length||!fields.length||expected.length!==actual.length||![...expected,...actual].every(valid))return false
  const index=new Map(actual.map(row=>[key(row),row]))
  return expected.every(row=>{
    const value=index.get(key(row))
    return index.delete(key(row))&&fields.every(k=>Object.is(value[k],row[k]))
  })
}
function clipWindow(clips,from,toExclusive){
  if(!Array.isArray(clips)||!clips.length||!Number.isSafeInteger(from)||!Number.isSafeInteger(toExclusive)||
     from<0||from>=toExclusive)throw RangeError('Invalid output interval')
  let cursor=0
  const rows=[]
  for(const c of clips){
    if(!c.id||!Number.isSafeInteger(c.frames)||c.frames<=0||!Number.isSafeInteger(c.start)||c.start<0)
      throw RangeError('Invalid source clip')
    const lo=Math.max(cursor,from),hi=Math.min(toExclusive,cursor+c.frames)
    if(hi>lo)rows.push({id:c.id,start:c.start+lo-cursor,offset:lo-from,frames:hi-lo})
    cursor+=c.frames
  }
  if(toExclusive>cursor)throw RangeError('Output exceeds timeline')
  return rows
}
