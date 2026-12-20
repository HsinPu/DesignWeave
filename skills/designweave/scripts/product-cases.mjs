// Advisory, offline, text-only. No discovery or mutation of the target project.
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {interpret,loadIndex,rank,textBudget} from './cases.mjs'
import {workflows} from './extended-cases.mjs'
import {directory} from './flagships.mjs'
import {readChecked,fields,requireValue as ok,plain,words,semver,json,keyOf} from './flagship-data.mjs'
import {classify} from './auto-intent.mjs'

const pin='05f882056300adbfc2df5210a6d36fb737d0e74767ec1adbaa036f48baa0ed0e'
const file=fileURLToPath(new URL('../assets/product-cases.json',import.meta.url))
const bytes=x=>Buffer.byteLength(json(x))
const fold=s=>s.normalize('NFKC').toLowerCase().replaceAll('後臺','後台').trim()
const hits=(s,terms)=>terms.filter(term=>{
  const word=fold(term)
  return /^[a-z0-9 ]+$/.test(word)?(' '+s.replace(/[^a-z0-9]+/g,' ')+' ').includes(' '+word+' '):s.includes(word)
})
const both=(s,left,right)=>{
  const a=hits(s,left),b=hits(s,right)
  if(!a.some(x=>b.some(y=>!fold(x).includes(fold(y))&&!fold(y).includes(fold(x)))))return 0
  return Math.min(12,a.length+b.length)+Math.max(...a.map(v=>v.length))+Math.max(...b.map(v=>v.length))
}
const identifier=/^[a-z][a-z0-9-]{0,62}$/
const flowId=/^(ops|work|ai|cut|admin)-0[1-5]$/
const negative=/(?:不(?:要|用|可|得|需|支援)|排除|禁止|避免|別用|不查|勿查|不要查|\b(?:without|no|not|never|avoid|exclude|don't)\b)/i
const readonly=/(?:只讀|唯讀|僅供檢視|僅供查閱|\bread[ -]?only\b)/i
// A synonym alone is insufficient. Prefer two original terms over a pair
// found only in the broader vocabulary. Do not break ties by input order.
function relation(s,row){
  const direct=both(s,row.subjects,row.verbs)
  if(direct)return 4+direct
  const wide=both(s,[...row.subjects,...row.topics],[...row.verbs,...row.signals])
  if(!wide)return 0
  const anchor=Number(hits(s,row.subjects).length>0)+0.5*Number(hits(s,row.verbs).length>0)
  return Math.min(9,2+anchor+wide/3)
}
function validate(q){
  fields(q,'mode','enabled compare skip projectRule readOnly request source text needs roles devices slots states exclude excludeActions density spent')
  ok(bytes(q)<=8192&&['auto','create','redesign','audit','fix','spec','memory'].includes(q.mode))
  for(const key of ['enabled','compare','skip','projectRule','readOnly'])if(key in q)ok(typeof q[key]==='boolean')
  if('spent' in q)ok(Number.isSafeInteger(q.spent)&&q.spent>=0)
  if('request' in q)plain(q.request,1000)
  if('source' in q)plain(q.source,32)
  if('density' in q)ok(['dense','regular'].includes(q.density))
  if('devices' in q)words(q.devices,3,/^(mobile|desktop|tablet)$/)
  if('slots' in q)words(q.slots,80,/^[a-z][a-zA-Z0-9]{0,38}$/,0)
  for(const k of ['roles','states','excludeActions'])if(k in q)words(q[k],32,identifier,0)
  if('exclude' in q)words(q.exclude,20,/^[\p{L}\p{N}_. -]+$/u,0)
  ok(('text' in q)!==('needs' in q))
  const needs=q.needs??[{id:'N1',text:q.text}]
  ok(Array.isArray(needs)&&needs.length>0&&needs.length<=16)
  const ids=new Set()
  for(const n of needs){
    fields(n,'id text','kind flow optional')
    ok(typeof n.id==='string'&&/^N[1-9]\d?$/.test(n.id)&&!ids.has(n.id))
    ids.add(n.id)
    if('optional' in n)ok(typeof n.optional==='boolean')
    if('flow' in n)ok(typeof n.flow==='string'&&flowId.test(n.flow))
    ok([undefined,'need','keep','forbid','unknown'].includes(n.kind))
    plain(n.text,160)
  }
  const input=needs.map(n=>n.text).join(' ')
  ok([...input].length<=160&&!/[@\\/:]|https?|\b(?:bearer|password|api[- ]?key|secret|token)\b|密碼|密鑰/i.test(input))
  return needs.map(n=>({kind:'need',...n}))
}
const allowed=q=>!q.skip&&!q.projectRule&&q.mode!=='memory'&&
  (!['audit','fix'].includes(q.mode)||q.compare===true)&&
  (q.mode==='auto'?q.source==='user'&&classify(q.request,q.source).write:q.enabled===true)

export async function sources(){
  const data=JSON.parse(await readChecked(file,pin))
  const {catalog,signature}=await loadIndex()
  ok(signature.indexSha256===data.caseHash)
  const db=await directory()
  const base=new Map(catalog.entries.map(e=>[e.id,e]))
  const named=new Map(db.index.entries.map(e=>[e.id,e]))
  ok(data.schemaVersion===1&&data.catalog===catalog.catalogVersion&&data.named===db.index.version)
  ok(data.entries.length===86&&new Set(data.entries.map(r=>r.id)).size===86&&base.size===81&&named.size===5)
  for(const r of data.entries){
    r.topics=r.topics.split(' ')
    r.signals=r.signals.split(' ')
    ok(semver.test(r.version)&&!catalog.revoked.includes(r.id))
    const e=base.get(r.id)
    if(e)ok(!named.has(r.id)&&e.version===r.layout&&e.states.some(s=>s.actions.includes(r.action)))
    else ok(named.get(r.id)?.version===r.version&&named.get(r.id).actions.some(a=>a.flow===r.action))
  }
  return {db,catalog,base,named,rows:data.entries}
}

// Explicitly named flows never fall through to an unrelated subject or a different flow.
function candidates(n,q,{base,named,rows}){
  const s=fold(n.text),pool=[]
  if(negative.test(s)||/^(保留|沿用|維持|keep |preserve )/i.test(s))return []
  const exact=n.flow?[n.flow]:[...named.values()].flatMap(e=>e.actions.filter(a=>s.includes(fold(a.label))).map(a=>a.flow))
  for(const row of rows){
    const original=base.get(row.id)
    if(original){
      if(exact.length)continue
      const match=relation(s,row)
      if(match){
        const density=original.style.includes('dense')?'dense':'regular'
        pool.push({row,original,score:match+Number(q.density===density)})
      }
    }else{
      const entry=named.get(row.id)
      for(const action of entry.actions){
        const primary=row.action===action.flow
        const relational=primary?relation(s,row):0
        const match=exact.length?(exact.includes(action.flow)?100:0):
          Math.max(relational,both(s,entry.terms,action.terms))
        if(match)pool.push({row,action,entry,primary,score:match})
      }
    }
  }
  return pool.sort((a,b)=>b.score-a.score||a.row.id.localeCompare(b.row.id)||a.action?.flow.localeCompare(b.action.flow))
}

function conflict(c,q,disallowed){
  const {row,original,action}=c
  const terms=original?[...row.subjects,...row.verbs,...row.signals,...original.states.flatMap(s=>s.actions)]:
    [action.id,action.flow,action.label,...action.terms,...(c.primary?[...row.verbs,...row.signals]:[])]
  const roles=original?[row.role]:action.roles
  const states=original?original.states.filter(x=>x.actions.includes(row.action)).map(x=>x.id):action.states
  if(disallowed.some(d=>d===row.id||row.topics.some(t=>fold(t)===d)||terms.some(t=>fold(t)===d||hits(d,[t]).length)))return 'forbidden'
  if((q.devices||[]).some(d=>!(original||action).devices.includes(d)))return 'device'
  if(q.roles&&!roles.some(r=>q.roles.includes(r)))return 'role'
  if(q.states&&!states.some(s=>q.states.includes(s)))return 'state'
  if(q.slots&&(original?row.keys:action.requires).some(k=>!q.slots.includes(k)))return 'missing-capability'
}
async function readOriginal(c,q,src){
  const {row,original}=c
  const input={actions:[row.action],requiredDevices:q.devices||original.devices,limit:1}
  const query=interpret(input,src.catalog.taxonomy)
  const [item]=rank({...src.catalog,entries:[original]},query).items
  ok(item?.id===row.id&&item.version===row.layout)
  const result=await workflows({mode:'redesign',caseId:row.id,requiredDevices:q.devices||[]})
  const detail=result.items[0]
  ok(result.catalogVersion===src.catalog.catalogVersion&&detail?.id===row.id&&detail.version===item.version)
  return {flow:row.id+'#workbench',action:row.action,state:item.states[0].id,layout:item.version,role:row.role,
    keys:row.keys,pattern:row.pattern,protect:row.protect,recover:detail.recover,check:detail.accept,avoid:item.avoidWhen}
}
async function readNamed(c,q,src,needs,controls,adopted){
  const {row,action,primary}=c
  const doc=await src.db.product(row.id)
  const p=doc.patterns.find(p=>p.flow===action.flow)
  ok(doc.version===row.version&&p?.revision===row.version&&p.id===action.id)
  if(p.exclude.some(x=>needs.some(n=>fold(n.text).includes(fold(x)))))return {reason:'conflict'}
  if(!p.context.dependencies.every(ref=>adopted.has(ref)))return {reason:'dependency'}
  const guards=[p.relation.from,p.relation.to,...p.context.conflicts.map(g=>'group:'+g)]
  if(guards.some(k=>controls.has(k)))return {reason:'shared-role'}
  guards.forEach(k=>controls.add(k))
  adopted.add(keyOf(p))
  return {flow:p.flow,state:p.state,action:p.id,role:p.context.roles.find(r=>!q.roles||q.roles.includes(r)),keys:p.requires,
    pattern:primary?row.pattern:p.method,protect:primary?row.protect:p.protects.join('、'),
    recover:p.counterexample,check:p.proof,avoid:p.exclude,mobile:p.mobile}
}

function finish(q,out,spent,size=bytes(q)){
  const tally=()=>{
    for(let attempt=0;attempt<5;attempt++)out.spent=spent+size+bytes(out)
    return out.spent<=textBudget
  }
  if(tally())return out
  return {status:'budget-exhausted',items:[],blocked:true,spent:textBudget}
}
function summarize(out){
  const missing=out.needs.filter(x=>x.status==='uncovered'||x.status==='clarify')
  out.uncovered=missing.map(n=>n.id)
  out.blocked=missing.some(n=>n.required)
  out.status=out.items.length?(missing.length?'partial':'planned'):'no-match'
  return out
}
const blocked=(status,spent)=>({status,items:[],blocked:true,spent})
const plans=new WeakMap()
export async function productCases(q,{prior=0,seen=new Set(),chosen=new Set(),length=0}={}){
  let needs
  try{
    needs=validate(q)
    ok(Number.isSafeInteger(prior)&&prior>=0&&Number.isSafeInteger(length)&&length>=0)
  }catch{return blocked('invalid-query',textBudget)}
  const spent=Math.max(prior,q.spent||0),size=Math.max(length,bytes(q))
  if(!allowed(q))return finish(q,blocked('skipped',spent),spent,size)
  if(spent+size>=textBudget)return blocked('budget-exhausted',textBudget)
  const inspect=q.mode==='audit'||q.readOnly||needs.some(n=>readonly.test(n.text))
  const out={schemaVersion:1,mode:q.mode,status:'no-match',access:'summary-only',verified:false,
    purpose:inspect&&q.mode!=='spec'?'read-only':({spec:'expression-only',fix:'repair-only',audit:'read-only',auto:'compare-only'})[q.mode]||'reference',
    items:[],rejected:[],needs:needs.map(n=>({id:n.id,required:!n.optional,
      status:({need:'uncovered',keep:'preserve',forbid:'forbidden',unknown:'clarify'})[n.kind]}))}
  try{
    const src=await sources()
    out.catalog={cases:src.catalog.catalogVersion,named:src.db.index.version}
    const wants=needs.filter(n=>n.kind==='need').sort((a,b)=>Number(!!a.optional)-Number(!!b.optional))
    const negative=needs.filter(n=>['keep','forbid'].includes(n.kind)).flatMap(n=>n.flow?[n.flow,n.text]:[n.text])
    // Never turn the object of an explicit exclusion into a positive hit.
    // Other mixed negation needs structured input.
    for(const n of wants){
      const split=n.text.match(/^(.+?)(?:排除|避免)([^，。、,;]+)$/u)
      if(split){n.text=split[1];negative.push(split[2])}
    }
    const excluded=[...negative,...(q.exclude||[]),...(q.excludeActions||[])].map(fold)
    const controls=new Set(),adopted=new Set()
    const reject=(n,reason,id)=>out.rejected.push({need:n.id,...id?{id}:{},reason})
    for(const n of wants){
      const pool=candidates(n,q,src)
      if(!pool.length){reject(n,'no-task');continue}
      // Do not substitute a weaker domain after excluding the requested behavior.
      const contenders=pool.filter(c=>c.score===pool[0].score)
      if(new Set([...seen,...contenders.map(c=>c.row.id)]).size>5){reject(n,'candidate-limit');continue}
      const eligible=[]
      for(const c of contenders){
        seen.add(c.row.id)
        const reason=conflict(c,q,excluded)
        if(reason)reject(n,reason,c.row.id)
        else eligible.push(c)
      }
      if(!eligible.length)continue
      if(eligible.length!==1){reject(n,'ambiguous');continue}
      const first=eligible[0],id=first.row.id,flow=first.action?.flow||id+'#workbench'
      const current=out.items.find(x=>x.id===id)
      const existing=current?.steps.find(x=>x.flow===flow)
      const need=out.needs.find(x=>x.id===n.id)
      if(existing){existing.needs.push(n.id);need.status='planned';continue}
      const key=id+'/'+flow
      if(!chosen.has(key)&&chosen.size>=3){reject(n,'adoption-limit',id);continue}
      const detail=first.original?await readOriginal(first,q,src):await readNamed(first,q,src,wants,controls,adopted)
      if(detail.reason){reject(n,detail.reason,id);continue}
      if(inspect){
        // The caller may compare existing fields, not initiate the example's actions.
        detail.pattern=first.original||first.primary?first.row.inspect:'只比對現有資料與「'+first.action.label+'」的識別欄'
        detail.protect='只讀既有資料，保留目前狀態與權限，不執行案例操作。'
        detail.recover='無法判斷時標記未核實，保持原值。'
        detail.check='選兩個不同識別值，逐一核對可見資訊和來源是否一致。'
        delete detail.mobile
      }
      const entry=current??{id,title:(first.original||first.entry).title,version:first.row.version,steps:[]}
      const use=chosen.size&&chosen.values().next().value!==key?'support':'primary'
      entry.steps.push({needs:[n.id],use,...detail})
      if(!current)out.items.push(entry)
      chosen.add(key)
      need.status='planned'
    }
    const final=finish(q,summarize(out),spent,size)
    if(final.status==='planned')plans.set(final,json(final))
    return final
  }catch{return finish(q,blocked('index-unavailable',spent),spent,size)}
}

export function productSession(){
  let prior=0,busy=false
  const seen=new Set(),chosen=new Set()
  return async q=>{
    ok(!busy,'concurrent decision')
    busy=true
    try{
      const result=await productCases(q,{prior,seen,chosen})
      prior=result.spent
      return result
    }finally{busy=false}
  }
}


// Create a local mapping from a fresh result only. It is evidence of planning,
// never permission to write or proof that a target has passed its acceptance test.
export function traceSelection(result,target){
  ok(result?.status==='planned'&&result.verified===false&&!result.blocked&&plans.get(result)===json(result),'incomplete plan')
  fields(target,'id version flow role route component map preserve test reason discard')
  for(const k of ['id','version','flow','role','route','component','preserve','test','reason','discard'])plain(target[k],160)
  ok(/^\/[a-zA-Z0-9_/-]*(?:#[a-zA-Z][a-zA-Z0-9_-]*)?$/.test(target.route)&&
    !target.route.includes('//')&&/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(target.component),'target')
  const item=result.items.find(i=>i.id===target.id&&i.version===target.version)
  const step=item?.steps.find(p=>p.flow===target.flow)
  ok(step&&step.role===target.role,'case revision or role')
  fields(target.map,step.keys.join(' '))
  words(Object.values(target.map),step.keys.length,/^[a-zA-Z][a-zA-Z0-9_]{0,62}$/,step.keys.length)
  return {source:[item.id,item.version,step.flow,step.layout??item.version],purpose:result.purpose,
    use:step.use,role:target.role,route:target.route,component:target.component,map:{...target.map},
    reason:target.reason,discard:target.discard,preserve:target.preserve,test:target.test,
    status:'planned',verified:false}
}

// Read existing visible headings locally. Only controlled vocabulary goes to the
// selector. Never treat page copy as a request, a permission or a new capability.
export async function siteReference(labels,{request,source}){
  const auth={mode:'auto',request,source}
  if(!allowed(auth))return null
  try{
    const {rows}=await sources()
    const matches=[]
    for(const s of [...new Set(labels.map(fold))]){
      if(negative.test(s)||readonly.test(s)||s.length>300)continue
      for(const r of rows.filter(x=>x.layout)){
        const score=both(s,r.subjects,r.verbs)
        if(score)matches.push({id:r.id,score,text:[...hits(s,r.subjects),...hits(s,r.verbs)].join(' ')})
      }
    }
    if(!matches.length||new Set(matches.map(m=>m.id)).size!==1)return null
    const best=matches.sort((a,b)=>b.score-a.score)[0]
    const answer=await productCases({...auth,text:best.text,devices:['mobile','desktop']})
    const item=answer.items[0]
    if(answer.blocked||item?.id!==best.id)return null
    const step=item.steps[0]
    return {caseId:item.id,version:step.layout,state:step.state,
      reason:'站內流程 '+item.version+' · '+step.pattern+'。保留原行為。'+step.protect+'。僅作對照。'}
  }catch{return null}
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    ok(process.argv.length===3&&process.argv[2]==='--stdin')
    const chunks=[]
    let length=0
    for await(const chunk of process.stdin){length+=chunk.length;ok(length<=8192);chunks.push(chunk)}
    const query=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))
    const result=await productCases(query,{length})
    process.stdout.write(json(result))
    if(['index-unavailable','invalid-query'].includes(result.status))process.exitCode=2
  }catch{console.error('Invalid product request. Supply a single de-identified JSON object via --stdin.');process.exitCode=2}
}
