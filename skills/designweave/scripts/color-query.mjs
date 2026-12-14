import {engineVersion,modes,roles,series,failUnless,record,fields,version,slug,canonical,safeText,
  distance,hex,rgb,generate,measure,requirePairs,strictJSON} from './color-core.mjs'

const encoder=new TextEncoder()
export async function digest(s){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))),v=>v.toString(16).padStart(2,'0')).join('')
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const isHash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
export function resolveEntry(entry){
  return Object.fromEntries(modes.map((mode,i)=>[mode,Object.fromEntries(roles.map((k,j)=>[k,entry.colors[i][j]]))]))
}
export async function loadIndex(raw,lock){
  const size=encoder.encode(raw).length
  fields(lock,['schemaVersion','catalogVersion','engineVersion','sha256','bytes','count'])
  failUnless(size<=262144&&size===lock.bytes&&isHash(lock.sha256)&&await digest(raw)===lock.sha256,'integrity')
  const data=strictJSON(raw)
  fields(data,['schemaVersion','catalogVersion','engineVersion','roles','series','revoked','entries'])
  failUnless(data.schemaVersion===1&&lock.schemaVersion===1&&data.catalogVersion===lock.catalogVersion&&
    version(data.catalogVersion)&&data.engineVersion===engineVersion&&lock.engineVersion===engineVersion,'versions')
  failUnless(same(roles,data.roles)&&same(series,data.series.map(x=>x.id)),'fields')
  failUnless(Array.isArray(data.revoked)&&data.revoked.every(slug)&&new Set(data.revoked).size===data.revoked.length,'revoked')
  const labels=xs=>Array.isArray(xs)&&xs.length>0&&xs.every(x=>safeText(x,40))
  for(const row of data.series){
    fields(row,['id','name','keywords'])
    failUnless(safeText(row.name)&&labels(row.keywords),'keywords')
  }
  failUnless(Array.isArray(data.entries)&&data.entries.length>0&&data.entries.length===lock.count,'size')
  let prior=''
  for(const e of data.entries){
    fields(e,['id','name','version','series','aliases','tags','source','hash','seed','colors'])
    failUnless(slug(e.id)&&e.id>prior&&!data.revoked.includes(e.id)&&version(e.version)&&series.includes(e.series),'entry')
    prior=e.id
    fields(e.source,['origin','author','license','purpose','original'])
    failUnless(e.source.origin==='original'&&e.source.license==='MIT'&&safeText(e.source.author)&&
      safeText(e.source.purpose,160)&&e.source.original===e.seed,'source')
    failUnless(isHash(e.hash)&&canonical(e.seed)&&safeText(e.name)&&labels(e.tags)&&labels(e.aliases),'labels')
    failUnless(Array.isArray(e.colors)&&e.colors.length===2&&e.colors.every(row=>
      Array.isArray(row)&&row.length===roles.length&&row.every(canonical)),'colors')
    requirePairs(resolveEntry(e))
  }
  return data
}

const normalize=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ')
function matches(text,words){
  const found=[]
  for(const word of new Set(words.map(normalize).sort((a,b)=>b.length-a.length))){
    let i=-1
    while((i=text.indexOf(word,i+1))>=0){
      const end=i+word.length
      if((/[a-z0-9]/.test(word[0])&&/[a-z0-9]/.test(text[i-1]||''))||
        (/[a-z0-9]/.test(word.at(-1))&&/[a-z0-9]/.test(text[end]||'')))continue
      if(found.some(p=>p.start<end&&p.end>i))continue
      const negative=/(?:排除|不要|不用|不含|避開|拒絕|不選|\bno|\bwithout|\bexclude|\bavoid|\bnot)\s*$/.test(text.slice(0,i))
      found.push({word,negative,start:i,end})
    }
  }
  return found
}
const scopeKeys=['caseId','caseVersion','state','theme','device']
function scopeValid(scope){
  fields(scope,scopeKeys)
  failUnless(slug(scope.caseId)&&version(scope.caseVersion)&&slug(scope.state)&&modes.includes(scope.theme)&&
    ['desktop','mobile'].includes(scope.device),'scope')
}
const allowedFields={
  search:['text','id','hex','role','match','theme','excludeSeries','limit','verifiedOnly','scope'],
  resolve:['id','version','theme'],
  generate:['seed','baseId','locks'],
  check:['id','version','theme','palette'],
  export:['id','version','theme','palette','format','digest']
}
const common=['schemaVersion','op','skip','projectRule','task','compare']
function validateRequest(q){
  failUnless(record(q)&&q.schemaVersion===1&&typeof q.op==='string'&&Object.hasOwn(allowedFields,q.op),'op or schemaVersion')
  fields(q,['schemaVersion','op'],[...common,...allowedFields[q.op]],'request')
  for(const f of ['skip','projectRule','compare','verifiedOnly'])if(f in q)failUnless(typeof q[f]==='boolean',f)
  if('task' in q)failUnless(['create','change','memory','fix','audit'].includes(q.task),'task')
  if(q.skip||q.task==='memory'||(['fix','audit'].includes(q.task)&&(!q.compare||['generate','export'].includes(q.op))))return 'skipped'
  if(q.projectRule)return 'project-rule'
  if('theme' in q)failUnless([...modes,'both'].includes(q.theme),'theme')
  if('id' in q)failUnless(slug(q.id),'id')
  if(q.op==='search'){
    failUnless(q.id||'hex' in q||'text' in q,'search input')
    if('text' in q)failUnless(typeof q.text==='string'&&q.text.trim()&&[...q.text].length<=160&&!/\p{C}/u.test(q.text),'text')
    if('hex' in q)hex(q.hex)
    if('role' in q)failUnless(roles.includes(q.role),'role')
    if('match' in q)failUnless(['nearest','exact'].includes(q.match)&&'hex' in q,'match')
    if('excludeSeries' in q)failUnless(Array.isArray(q.excludeSeries)&&q.excludeSeries.every(x=>series.includes(x)),'excludeSeries')
    if('limit' in q)failUnless(Number.isInteger(q.limit)&&q.limit>=1&&q.limit<=5,'limit')
    if(q.verifiedOnly||'scope' in q){
      scopeValid(q.scope)
      failUnless(q.verifiedOnly&&(!modes.includes(q.theme)||q.theme===q.scope.theme),'scope theme')
    }
  }else if(q.op==='generate'){
    hex(q.seed)
    if('baseId' in q)failUnless(slug(q.baseId),'baseId')
    if('locks' in q){
      fields(q.locks,[],modes,'locks')
      for(const v of Object.values(q.locks)){
        fields(v,[],roles,'lock')
        Object.values(v).forEach(hex)
      }
    }
  }else{
    if('palette' in q)failUnless(record(q.palette)&&!('id' in q||'version' in q),'palette')
    else failUnless(slug(q.id)&&version(q.version),'id or version')
    if(q.op==='export')failUnless(['css','json','dtcg'].includes(q.format)&&isHash(q.digest),'export format or digest')
  }
}
function modeList(theme){return modes.includes(theme)?[theme]:modes}
function selection(q,index){
  let text=normalize(q.text||''),theme=q.theme||q.scope?.theme||'both'
  if(q.verifiedOnly)theme=q.scope.theme
  const modeWords=matches(text,['深色','暗色','暗黑','夜間','dark','淺色','亮色','日間','light']).filter(x=>!x.negative)
  const inferred=new Set(modeWords.map(x=>['深色','暗色','暗黑','夜間','dark'].includes(x.word)?'dark':'light'))
  if(!q.theme&&!q.scope&&inferred.size===1)theme=[...inferred][0]
  const browse=modeWords.length>0&&!text.replace(/深色|暗色|暗黑|夜間|dark|淺色|亮色|日間|light|模式|主題|配色|theme|mode|\s/g,'')
  if(browse)text=''
  const excluded=new Set(q.excludeSeries||[]),weights=new Map()
  // Resolve longer overlaps across all families before computing intersections.
  const vocabulary=index.series.flatMap(s=>[s.name,s.id,...s.keywords])
  const hits=matches(text,vocabulary)
  for(const row of index.series){
    const bag=new Set([row.name,row.id,...row.keywords].map(normalize))
    const words=hits.filter(x=>bag.has(x.word))
    if(words.some(x=>x.negative))excluded.add(row.id)
    weights.set(row.id,words.filter(x=>!x.negative))
  }
  const role=q.role||'action.fill',needle=q.hex&&hex(q.hex)
  return {text,theme,excluded,weights,role,needle,browse,
    negativeOnly:excluded.size>0&&hits.length>0&&hits.every(x=>x.negative)}
}
export function ranked(q,index,evidence){
  const {text,theme,excluded,weights,role,needle,browse,negativeOnly}=selection(q,index)
  const slots=new Map(),out=[]
  for(const row of index.entries){
    if((q.id&&row.id!==q.id)||excluded.has(row.series)||index.revoked.includes(row.id))continue
    const labels=matches(text,[row.name,row.id,...row.aliases])
    const tags=matches(text,row.tags)
    if(labels.some(m=>m.negative)||tags.some(m=>m.negative))continue
    const family=weights.get(row.series)
    if(text&&!needle&&!q.id&&!negativeOnly&&!labels.length&&!family.length&&!tags.length)continue
    const proof=q.verifiedOnly&&evidence?.(row,q.scope)
    if(q.verifiedOnly&&!proof)continue
    const options=modeList(theme).map(m=>{
      const value=row.colors[modes.indexOf(m)][roles.indexOf(role)]
      return {theme:m,hex:value,delta:needle?distance(value,needle):0}
    }).sort((a,b)=>a.delta-b.delta)
    const best=options[0]
    if(needle&&q.match!=='nearest'&&best.hex!==needle)continue
    const n=slots.get(row.series)||0
    slots.set(row.series,n+1)
    const order=browse?n*series.length+series.indexOf(row.series):0
    out.push({row,order,best,label:!!labels.length,family:!!family.length,tags:tags.length,
      reason:[...labels,...family,...tags].map(m=>m.word),proof:proof||null,role,needle})
  }
  return out.sort((a,b)=>a.best.delta-b.best.delta||b.label-a.label||b.family-a.family||b.tags-a.tags||a.order-b.order||byId(a.row,b.row))
}
function search(q,index,evidence){
  const rows=ranked(q,index,evidence)
  const matches=rows.slice(0,q.limit||3).map(({row,best,role,proof,needle,reason})=>{
    const {id,name,version,series}=row, v=resolveEntry(row)[best.theme]
    return {id,name,version,series,theme:best.theme,role,hex:best.hex,
      ...(needle?{delta:best.delta,exact:needle===best.hex}:{}),
      page:v['surface.page'],text:v['text.body'],action:v['action.fill'],onFill:v['action.on-fill'],
      reason:[...new Set(reason)].slice(0,6),evidence:proof,scope:proof?'specified-state-only':'solid-pairs-only'}
  })
  while(encoder.encode(JSON.stringify(matches)).length>11800)matches.pop()
  return matches.length?{status:'matched',matches,total:rows.length,truncated:rows.length>matches.length}:
    {status:'no-match',matches:[],reason:q.verifiedOnly?'missing matching evidence':'no eligible color'}
}

export function bestBase(seed,index){
  const at=roles.indexOf('action.fill')
  return index.entries.map(e=>({id:e.id,entry:e,total:e.colors.reduce((sum,row)=>sum+distance(seed,row[at]),0)}))
    .sort((a,b)=>a.total-b.total||byId(a,b))[0]?.entry
}
function subset(data,theme){
  return Object.fromEntries(modeList(theme).map(m=>[m,data[m]]))
}
export async function paletteFor(index,row,theme='both',draft=null){
  const {id,version,name,series,source,tags,hash}=row
  const values=subset(draft?.values||resolveEntry(row),theme)
  const data={type:'designweave.resolved.v1',catalogVersion:index.catalogVersion,engineVersion,id,version,
    sourceHash:hash,name,series,tags,source,theme,seed:draft?.seed||row.seed,
    custom:draft?{locks:draft.locks,changes:draft.changes}:null,scope:'solid-pairs-only',values}
  return {...data,digest:await digest(JSON.stringify(data))}
}
export const cssKey=role=>'--dw-'+role.replaceAll('.','-')
function output(p,theme,format){
  const selection=subset(p.values,theme)
  const name=p.custom?'custom-'+p.digest.slice(0,16):p.id
  const meta={id:p.id,version:p.version,catalogVersion:p.catalogVersion,engineVersion,digest:p.digest,theme,selector:name}
  const files={}
  if(format==='css'){
    const vars=roles.map(cssKey)
    failUnless(new Set(vars).size===roles.length,'variable collision')
    const text=Object.entries(selection).map(([mode,values])=>
      '[data-dw-palette="'+name+'"][data-dw-mode="'+mode+'"] {\n'+
      roles.map((key,i)=>'  '+vars[i]+': '+values[key]+';').join('\n')+'\n}').join('\n')
    files[name+'.css']='/* DesignWeave '+JSON.stringify(meta)+' */\n'+text+'\n'
  }else if(format==='dtcg'){
    for(const [mode,values] of Object.entries(selection)){
      const root={$extensions:{'org.designweave.color':{...meta,mode}}}
      for(const key of roles){
        const path=key.split('.'),last=path.pop(),v=values[key]
        const group=path.reduce((o,k)=>o[k]??={},root)
        group[last]={$type:'color',$value:{colorSpace:'srgb',components:rgb(v),alpha:1,hex:v}}
      }
      files[name+'-'+mode+'.tokens.json']=JSON.stringify(root,null,2)+'\n'
    }
  }else files[name+'.json']=JSON.stringify({...p,type:'designweave.export.v1',...meta,values:selection},null,2)+'\n'
  return {status:'resolved',format,meta,files}
}
function check(p,theme){
  const reports={}
  for(const [m,v] of Object.entries(subset(p.values,theme))){
    const r=measure(v)
    reports[m]={...r,pairs:r.pairs.map(pair=>({...pair,foreground:v[pair.fg],background:v[pair.bg]}))}
  }
  return {status:Object.values(reports).every(r=>r.pass)?'resolved':'conflict',scope:p.scope,digest:p.digest,reports}
}
function draftOf(row,seed,locks){
  return generate(seed,resolveEntry(row),locks)
}
async function execute(q,index,evidence){
  if(q.op==='search')return search(q,index,evidence)
  const prev=q.palette
  const row=q.op==='generate'?(q.baseId?index.entries.find(e=>e.id===q.baseId):bestBase(q.seed,index)):
    index.entries.find(e=>e.id===(prev?.id??q.id)&&e.version===(prev?.version??q.version))
  if(!row||index.revoked.includes(row.id))return {status:'no-match',reason:'id or version'}
  const theme=q.theme??prev?.theme??'both'
  if(prev){
    failUnless(['light','dark','both'].includes(prev.theme)&&(prev.theme==='both'||prev.theme===theme),'palette theme')
  }
  const draft=q.op==='generate'?draftOf(row,q.seed,q.locks):prev?.custom?draftOf(row,prev.seed,prev.custom.locks):null
  if(draft?.status==='conflict')return {status:'conflict',baseId:row.id,version:row.version,...draft}
  const palette=await paletteFor(index,row,prev?.theme||theme,draft)
  if((prev&&!same(palette,prev))||(q.op==='export'&&q.digest!==palette.digest))
    return {status:'conflict',reason:'content or digest changed'}
  if(q.op==='export')return output(palette,theme,q.format)
  if(q.op==='check')return check(palette,theme)
  return {status:'resolved',palette}
}
export async function query(q,provider,evidence){
  try{
    failUnless(encoder.encode(JSON.stringify(q)).length<=8192,'input size')
    const skip=validateRequest(q)
    if(skip)return {schemaVersion:1,status:skip}
    let index
    try{index=await provider()}catch{return {schemaVersion:1,status:'index-unavailable'}}
    return {schemaVersion:1,catalogVersion:index.catalogVersion,engineVersion,...await execute(q,index,evidence)}
  }catch(e){
    // Rejections must not echo user data or local paths.
    const reason=/^invalid [a-z0-9 .,-]{1,60}$/i.test(e.message)?e.message:'invalid query'
    return {schemaVersion:1,status:'invalid-query',reason}
  }
}
