// No project discovery, network, writes or example execution.
import {enrich} from './case-pack.mjs'
import {createHash} from 'node:crypto'
import {lstat,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

export const textBudget=12*1024
const indexFile=new URL('../assets/cases.json',import.meta.url)
const lockFile=new URL('../assets/cases-lock.json',import.meta.url)
const keys=['schemaVersion','mode','text','actions','excludeActions','requiredDevices','primaryDevice',
  'page','industry','style','limit','projectRule','skip','compare']
const unique=items=>[...new Set(items)]
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
const fold=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ')
const bytes=val=>Buffer.byteLength(JSON.stringify(val)+'\n')
function check(value){if(!value)throw Error('invalid-query')}
function empty(status,reason=status){
  return {schemaVersion:1,status,reason,access:'none',items:[],uncovered:[]}
}
export async function loadIndex(index=indexFile,lock=lockFile){
  for(const path of [index,lock]){
    const info=await lstat(path)
    if(!info.isFile()||info.nlink!==1||info.size>256*1024)throw Error('index-unavailable')
  }
  const raw=await readFile(index)
  const signature=JSON.parse(await readFile(lock,'utf8'))
  if(createHash('sha256').update(raw).digest('hex')!==signature.indexSha256)throw Error('index-integrity')
  const catalog=JSON.parse(raw)
  if(catalog.schemaVersion!==1||!Array.isArray(catalog.entries)||!Array.isArray(catalog.revoked)||
     !catalog.taxonomy?.actions||!catalog.catalogVersion)throw Error('index-format')
  return {catalog,signature}
}

// Long phrases win. Only ASCII words need word boundaries in mixed Chinese text.
function scan(text,group){
  const spans=[]
  const terms=Object.entries(group).flatMap(([key,names])=>names.map(name=>[key,fold(name)]))
  terms.sort((a,b)=>b[1].length-a[1].length)
  for(const [key,s] of terms){
    if(!s)continue
    for(let pos=text.indexOf(s);pos!==-1;pos=text.indexOf(s,pos+1)){
      const end=pos+s.length
      if(/^[a-z0-9]/.test(s)&&/[a-z0-9]/.test(text[pos-1]||''))continue
      if(/[a-z0-9]$/.test(s)&&/[a-z0-9]/.test(text[end]||''))continue
      if(spans.some(t=>pos<t.end&&end>t.pos))continue
      const before=text.slice(0,pos)
      const excluded=/(?:不要|排除|禁止|避免|不需(?:要)?|無需|不支援|不用|不可|別|(?:^|\b)(?:no|not|without|exclude|avoid|never|don't|do not))\s*(?:使用|顯示|提供|加入|動作|a |the )?\s*$/u.test(before)
      spans.push({key,pos,end,excluded})
    }
  }
  return spans.sort((a,b)=>a.pos-b.pos)
}
function validate(input){
  check(record(input)&&Object.keys(input).every(k=>keys.includes(k)))
  check(input.schemaVersion===undefined||input.schemaVersion===1)
  for(const key of ['skip','projectRule','compare'])if(key in input)check(typeof input[key]==='boolean')
  if('mode' in input)check(['create','redesign','fix','audit','memory'].includes(input.mode))
  if('limit' in input)check(Number.isInteger(input.limit)&&input.limit>=1&&input.limit<=5)
  if('text' in input)check(typeof input.text==='string'&&[...input.text].length<=160)
  for(const key of ['page','industry','primaryDevice'])if(key in input)check(typeof input[key]==='string')
  for(const key of ['actions','excludeActions','requiredDevices','style'])if(key in input)
    check(Array.isArray(input[key])&&input[key].length<=32&&input[key].every(v=>typeof v==='string'))
  check(bytes(input)<=8192)
}
function bypass(input){
  if(input.skip)return empty('skipped','user')
  if(input.projectRule)return empty('project-rule')
  if(input.mode==='memory'||(['audit','fix'].includes(input.mode)&&!input.compare))
    return empty('skipped','mode')
}
export function interpret(input,tax){
  validate(input)
  const text=fold(input.text||'')
  const hints=key=>scan(text,tax[key]).filter(m=>!m.excluded).map(m=>m.key)
  function known(category,value){
    check(Object.hasOwn(tax[category],value))
    return value
  }
  const list=(category,values)=>unique(values.map(v=>known(category,v)))
  const one=(category,value)=>value===undefined?hints(category)[0]:known(category,value)
  const matches=scan(text,tax.actions)
  const excluded=list('actions',[...(input.excludeActions||[]),...matches.filter(m=>m.excluded).map(m=>m.key)])
  const actions=list('actions',input.actions??matches.map(m=>m.key)).filter(k=>!excluded.includes(k))
  const primaryDevice=one('devices',input.primaryDevice)??input.requiredDevices?.[0]
  const requiredDevices=list('devices',input.requiredDevices??(input.primaryDevice?[input.primaryDevice]:hints('devices')))
  return {actions,excludeActions:excluded,page:one('page',input.page),industry:one('industry',input.industry),
    style:list('style',input.style??hints('style')),primaryDevice,requiredDevices,limit:input.limit??5}
}
export function rank(catalog,q){
  const pool=[]
  for(const entry of catalog.entries){
    const {id,version,family,states}=entry
    if(catalog.revoked.includes(id)||!q.requiredDevices.every(d=>entry.devices.includes(d)))continue
    const actions=new Set(states.flatMap(s=>s.actions))
    if(q.excludeActions.some(k=>actions.has(k)))continue
    const matched=q.actions.filter(k=>actions.has(k))
    if(!matched.length)continue
    const points={actions:Math.min(2,matched.length)*4,page:entry.page===q.page?2:0,
      industry:entry.industry===q.industry?2:0,device:entry.devices.includes(q.primaryDevice)?1:0,
      style:q.style.some(k=>entry.style.includes(k))?1:0}
    const score=Object.values(points).reduce((a,b)=>a+b,0)
    if(score<5)continue
    pool.push({id,version,family,score,points,matched,entry})
  }
  pool.sort((a,b)=>b.score-a.score||b.matched.length-a.matched.length||
    b.points.page-a.points.page||(a.id<b.id?-1:a.id>b.id?1:0))
  const families=new Set(), needed=new Set(q.actions)
  const result={schemaVersion:1,catalogVersion:catalog.catalogVersion,status:'no-match',
    access:'none',items:[],uncovered:q.actions}
  for(const {entry,...candidate} of pool){
    if(families.has(candidate.family))continue
    const adds=candidate.matched.filter(k=>needed.has(k))
    if(!adds.length)continue
    const {title,task,useWhen,avoidWhen}=entry
    const states=entry.states.filter(s=>s.actions.some(k=>adds.includes(k)))
    const item={...candidate,adds,title,task,useWhen,avoidWhen,states}
    if(bytes({...result,items:[...result.items,item]})>textBudget-128){
      result.truncated=true
      continue
    }
    result.items.push(item)
    families.add(candidate.family)
    for(const k of adds)needed.delete(k)
    if(!needed.size||result.items.length===q.limit)break
  }
  if(result.items.length){
    result.access='summary-only'
    result.status='matched'
  }else result.reason=q.actions.length?'no-eligible-case':'no-task'
  result.uncovered=[...needed]
  return result
}
export async function lookup(input,options={}){
  try{
    validate(input)
    const skipped=bypass(input)
    if(skipped)return skipped
    let loaded
    try {loaded=await loadIndex(options.index,options.lock)}
    catch {return empty('index-unavailable')}
    const {catalog}=loaded
    const q=interpret(input,catalog.taxonomy)
    const result=rank(catalog,q)
    if(options.focus){
      const [id,state,...extra]=options.focus.split('/')
      check(options.project&&!extra.length&&result.items.some(i=>i.id===id)&&
        catalog.entries.find(e=>e.id===id)?.states.some(s=>s.id===state))
      options={...options,focus:{id,state}}
    }
    return await enrich(result,loaded,options.project,q.primaryDevice,textBudget,options.focus)
  }catch(err){
    if(err.message==='invalid-query')return empty('invalid-query')
    return empty('index-unavailable')
  }
}
async function request(argv){
  const flags=new Map([['--skip','skip'],['--project-rule','projectRule']])
  const options={},args={}
  const terms=[]
  for(let i=0;i<argv.length;i++){
    const token=argv[i]
    if(flags.has(token))args[flags.get(token)]=true
    else if(token==='--json')options.json=true
    else if(token==='--project'||token==='--state'){
      const value=argv[++i]
      check(value&&!value.startsWith('--'))
      const target=token==='--project'?'project':'focus'
      check(!options[target])
      options[target]=value
    }
    else { check(!token.startsWith('--')); terms.push(token) }
  }
  if(options.json||(!argv.length&&!process.stdin.isTTY)){
    check(!terms.length)
    const chunks=[]
    let size=0
    for await(const chunk of process.stdin){size+=chunk.length;check(size<=8192);chunks.push(chunk)}
    const data=JSON.parse(Buffer.concat(chunks).toString().replace(/^\uFEFF/,''))
    check(record(data))
    return lookup({...data,...args},options)
  }
  check(terms.length||args.skip||args.projectRule)
  return lookup({...args,text:terms.join(' ')},options)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const response=await request(process.argv.slice(2)).catch(()=>empty('invalid-query'))
  console.log(JSON.stringify(response))
  if(['invalid-query','index-unavailable'].includes(response.status))process.exitCode=2
}
