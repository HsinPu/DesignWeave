// Local comparison is advisory. No query result is authority to apply a change.
import {lstat,readdir,realpath} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {lookup,textBudget} from './cases.mjs'
import {classify} from './auto-intent.mjs'
import {domains,fields,words,plain,requireValue as ok,loadData,validateProduct,readChecked,sha,json,keyOf,semver} from './flagship-data.mjs'
import {rootHash} from './flagship-root.mjs'

const assets=fileURLToPath(new URL('../assets/',import.meta.url))
const length=x=>Buffer.byteLength(json(x))
const match=(text,s)=>text.normalize('NFKC').toLowerCase().includes(s.normalize('NFKC').toLowerCase())
const isAuto=q=>q.mode==='auto'&&classify(q.request,q.source).write
const denied=q=>q.skip||q.projectRule||q.mode==='memory'||(['fix','audit'].includes(q.mode)&&!q.compare)||
  (q.mode==='auto'?!isAuto(q):q.enabled!==true)
const uniq=a=>[...new Set(a)]
export async function directory(base=assets){
  const lock=await loadData(base,'flagship-lock.json',rootHash)
  fields(lock,'schemaVersion version files')
  const read=name=>loadData(base,name,lock.files[name])
  const index=await read('flagship-index.json')
  fields(index,'schemaVersion version entries revoked')
  ok(index.schemaVersion===1&&lock.schemaVersion===1&&semver.test(index.version)&&lock.version===index.version,'version')
  const seen=new Set()
  for(const e of index.entries){
    ok(domains.includes(e.id)&&!seen.has(e.id)&&semver.test(e.version)&&!index.revoked.includes(e.id+'@'+e.version),'withdrawn')
    seen.add(e.id)
  }
  async function product(id){
    const entry=index.entries.find(e=>e.id===id)
    ok(entry,'missing product')
    const value=validateProduct(await read('flagship-'+id+'.json'))
    ok(value.id===id&&entry.version===value.version&&
      entry.actions.every((a,i)=>a.flow===value.patterns[i].flow&&a.id===value.patterns[i].id&&a.label===value.patterns[i].label),'entry mismatch')
    return value
  }
  return {index,product,read}
}

// Verify against the installed trust root without executing any files in the optional gallery.
export async function verifyGallery(folder,base=assets){
  const {read,index}=await directory(base)
  const {schemaVersion,version,sites,files}=await read('flagship-pack.json')
  ok(schemaVersion===1&&version===index.version&&json(sites)===json(index.entries.map(e=>e.id)),'pack')
  const paths=Object.keys(files),root=resolve(folder)
  async function walk(at,prefix=''){
    const st=await lstat(at)
    ok(st.isDirectory()&&!st.isSymbolicLink()&&await realpath(at)===at,'pack directory')
    const names=await readdir(at)
    const expected=uniq(paths.filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length).split('/')[0]))
    ok(expected.length&&json(names.sort())===json(expected.sort()),'gallery inventory')
    for(const name of names){
      ok(/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(name),'path')
      const path=join(at,name),key=prefix+name
      if(Object.hasOwn(files,key))await readChecked(path,files[key],2_000_000)
      else await walk(path,key+'/')
    }
  }
  await walk(root)
  return {status:'verified-files',version,sites,count:paths.length,digest:sha(json(files))}
}
function parse(q){
  fields(q,'mode','text enabled compare skip projectRule request source devices needs exclude slots style spent roles states')
  ok(['auto','create','redesign','audit','fix','spec','memory'].includes(q.mode),'mode')
  for(const k of ['enabled','compare','skip','projectRule'])if(k in q)ok(typeof q[k]==='boolean',k)
  ok(length(q)<=8192,'input size')
  if('text' in q)plain(q.text,160)
  if('spent' in q)ok(Number.isInteger(q.spent)&&q.spent>=0,'ledger')
  if(q.devices)words(q.devices,3,/^(mobile|desktop|tablet)$/)
  for(const k of ['roles','states'])if(k in q)words(q[k],15,/^[a-z][a-z0-9-]{0,45}$/)
  if(q.slots)words(q.slots,80,/^[a-z][a-zA-Z0-9]{0,38}$/,0)
  for(const k of ['style','exclude'])if(q[k])words(q[k],20,null,0)
  const seen=new Set()
  const input=q.needs??(q.text||'').split(/[，。；,;、]+/).filter(s=>s.trim()).map((text,i)=>({
    id:'N'+(i+1),text:text.trim(),kind:/^(?:也|並|且)?(不要|禁止|不得|不可|never |no |without )/i.test(text.trim())?'forbid':
      /^(保留|維持|沿用|keep |preserve )/i.test(text.trim())?'keep':'need'
  }))
  ok(Array.isArray(input)&&input.length>0&&input.length<=16,'needs')
  for(const n of input){
    fields(n,'id text','kind origin flow optional')
    ok(/^N[1-9]\d?$/.test(n.id)&&!seen.has(n.id),'need id')
    seen.add(n.id)
    plain(n.text,160)
    ok(['need','forbid','keep','unknown',undefined].includes(n.kind),'disposition')
    ok(['user','inventory',undefined].includes(n.origin),'origin')
    if('flow' in n)ok(/^(ops|work|ai|cut|admin)-0[1-5]$/.test(n.flow),'flow')
    if('optional' in n)ok(typeof n.optional==='boolean','priority')
  }
  ok([...input.map(n=>n.text).join(' ')].length<=160,'query length')
  return input.map(n=>({kind:'need',origin:'user',...n}))
}
const initial=needs=>needs.map(({id,kind,origin,optional})=>({id,origin,required:!optional,
  status:({keep:'preserve',forbid:'forbidden',unknown:'clarify'})[kind]||'uncovered',verified:false}))
function settle(result,q,used){
  const cost=length({...q,request:undefined,source:undefined})
  let out={...result,spent:0}
  const tally=()=>{
    for(let i=0;i<4;i++)out.spent=used+cost+length(out)
    return out.spent<=textBudget
  }
  while(!tally()){
    if(out.legacy?.length){out.legacy.pop();continue}
    if(out.use?.length){
      const last=out.use.pop()
      for(const n of out.needs)if(last.needs.includes(n.id))n.status='uncovered'
      out.rejected.push({pattern:last.pattern,reason:'budget'})
      out.status='partial'
      continue
    }
    return {status:'budget-exhausted',spent:textBudget,blocked:true,use:[],needs:out.needs,rejected:out.rejected}
  }
  out.blocked=out.needs.some(n=>n.required&&['uncovered','clarify'].includes(n.status))
  if(!tally())return {status:'budget-exhausted',spent:textBudget,blocked:true,use:[],needs:initial(parse(q))}
  return out
}
export async function recommend(q,{base=assets,prior=0}={}){
  const input=parse(q)
  ok(Number.isInteger(prior)&&prior>=0&&prior<=textBudget,'ledger')
  const spent=Math.max(prior,q.spent??0)
  ok(Number.isInteger(spent)&&spent>=0&&spent<=textBudget,'ledger')
  const out={schemaVersion:1,status:'none',mode:q.mode,needs:initial(input),use:[],rejected:[],legacy:[],receipts:[]}
  if(denied(q))return {...out,status:'skipped',blocked:true,spent}
  if(spent+length(q)>=textBudget)return {...out,status:'budget-exhausted',spent:textBudget,blocked:true}
  let db
  try{db=await directory(base)}catch{out.status='unavailable'}
  const wants=input.filter(n=>n.kind==='need')
  const forbidden=input.filter(n=>n.kind==='forbid').flatMap(n=>n.flow?[n.flow,n.text]:[n.text]).concat(q.exclude||[])
  const candidates=[]
  if(db){
    out.catalog=db.index.version
    const devices=q.devices||[]
    // A full gallery title identifies the intended task even when it is unavailable.
    // Never fall back to another domain just because it shares a short keyword.
    const actions=db.index.entries.flatMap(e=>e.actions)
    const named=new Map(wants.map(n=>[n.id,n.flow?[n.flow]:actions.filter(a=>match(n.text,a.label)).map(a=>a.flow)]))
    for(const entry of db.index.entries)for(const a of entry.actions){
      const hits=wants.filter(n=>named.get(n.id).length?named.get(n.id).includes(a.flow):a.terms.some(t=>match(n.text,t)))
      if(!hits.length)continue
      const pattern=a.id+'@'+entry.version
      const excluded=forbidden.some(s=>s===a.id||s===a.flow||s===entry.id||match(s,a.label)||a.terms.some(t=>match(s,t)))
      const reason=excluded?'forbidden':devices.some(d=>!a.devices.includes(d))?'device':
        q.roles&&!a.roles.some(role=>q.roles.includes(role))?'role':
        q.states&&!a.states.some(s=>q.states.includes(s))?'state':
        q.slots&&a.requires.some(k=>!q.slots.includes(k))?'missing-capability':null
      candidates.push({entry,a,hits,pattern,reason,style:(q.style||[]).filter(t=>entry.terms.some(s=>match(s,t))).length,
        score:hits.reduce((s,n)=>s+(named.get(n.id).length?100:a.terms.reduce((best,t)=>match(n.text,t)?Math.max(best,[...t].length):best,0)),0)})
    }
    const pending=new Set(wants.map(n=>n.id))
    const used=new Set(),cache=new Map()
    const add=x=>x.hits.filter(n=>pending.has(n.id))
    const critical=x=>add(x).filter(n=>!n.optional).length
    const compare=(x,y)=>critical(y)-critical(x)||add(y).length-add(x).length||y.score-x.score||
      Number(!!x.reason)-Number(!!y.reason)||y.style-x.style||x.a.requires.length-y.a.requires.length||x.pattern.localeCompare(y.pattern)
    let count=0
    while(candidates.length&&count++<5){
      const {entry,a,hits,pattern,reason}=candidates.sort(compare).shift()
      const reject=reason=>out.rejected.push({pattern,reason})
      const extra=hits.map(n=>n.id).filter(id=>pending.has(id))
      if(reason||!extra.length||out.use.length>=3){reject(reason||(!extra.length?'covered':'limit'));continue}
      let p
      try{
        if(!cache.has(entry.id))cache.set(entry.id,await db.product(entry.id))
        p=cache.get(entry.id).patterns.find(p=>keyOf(p)===pattern)
        ok(p,'revision')
      }catch{reject('unavailable');continue}
      if(p.exclude.some(x=>wants.some(n=>match(n.text,x)))){reject('conflict');continue}
      if(p.context.dependencies.some(key=>!out.use.some(x=>x.pattern===key))){reject('dependency');continue}
      const controls=[p.relation.from,p.relation.to,...p.context.conflicts.map(s=>'group:'+s)]
      if(controls.some(s=>used.has(s))){reject('shared-role');continue}
      controls.forEach(s=>used.add(s))
      for(const id of extra){
        pending.delete(id)
        out.needs.find(n=>n.id===id).status='planned'
      }
      const {terms,devices,...detail}=p
      out.use.push({pattern,needs:extra,site:entry.id,evidence:'summary',...detail})
    }
    out.status=out.use.length?pending.size?'partial':'planned':'none'
  }
  if(!forbidden.length&&wants.length&&out.use.length+out.rejected.length<5){
    const old=await lookup({text:wants.map(n=>n.text).join(' '),mode:q.mode==='auto'?'redesign':q.mode==='spec'?'create':q.mode,
      compare:q.compare===true,requiredDevices:q.devices||[],limit:5-out.use.length-out.rejected.length})
    out.legacy=(old.items||[]).map(({id,version,states,matched})=>({id,version,matched,states:states.map(s=>s.id)}))
  }
  return settle(out,q,spent)
}
export function decision(){
  let prior=0,busy=false
  return async query=>{
    ok(!busy,'concurrent decision')
    busy=true
    try{const result=await recommend(query,{prior});prior=result.spent;return result}
    finally{busy=false}
  }
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const [arg,dir,...rest]=process.argv.slice(2)
    ok(!rest.length,'arguments')
    let result
    if(arg==='--verify-gallery'&&dir)result=await verifyGallery(dir)
    else{
      ok(arg==='--stdin'&&!dir,'read JSON via --stdin')
      let source=''
      process.stdin.setEncoding('utf8')
      for await(const chunk of process.stdin){source+=chunk;ok(Buffer.byteLength(source)<=8192,'query size')}
      result=await recommend(JSON.parse(source))
    }
    process.stdout.write(json(result))
  }catch{console.error('Invalid flagship request or unavailable verified files.');process.exitCode=2}
}
