// Shared by the authoring tool and the installed reader. Data only, no interpreted expressions.
import {createHash} from 'node:crypto'
import {lstat,readFile,realpath} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
export const domains=['ops','admin','work','cut','ai']
export const safeId=/^[a-z][a-z0-9-]{0,45}$/
export const hashed=/^[a-f0-9]{64}$/
export const semver=/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const json=value=>JSON.stringify(value)+'\n'
export function requireValue(ok,what='data'){
  if(!ok)throw Error('Invalid flagship '+what)
}
export function fields(value,names,optional=''){
  const keys=names.split(' ').filter(Boolean),all=new Set([...keys,...optional.split(' ').filter(Boolean)])
  requireValue(value&&Object.getPrototypeOf(value)===Object.prototype&&keys.every(key=>Object.hasOwn(value,key))&&
    Object.keys(value).every(key=>all.has(key)),'fields')
}
export function plain(s,n=240){
  requireValue(typeof s==='string'&&s.trim()&&[...s].length<=n&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(s),'text')
}
export function words(list,max=32,matcher=null,min=1){
  requireValue(Array.isArray(list)&&list.length>=min&&list.length<=max&&
    new Set(list).size===list.length&&list.every(k=>typeof k==='string'&&(!matcher||matcher.test(k))),'list')
  for(const s of list)plain(s,96)
}
const slot=/^[a-z][a-zA-Z0-9]{0,38}$/
export const keyOf=rule=>rule.id+'@'+rule.revision
export function validateProduct(data){
  fields(data,'schemaVersion id version title name views primary terms patterns')
  const {id,version,views,primary,patterns}=data
  requireValue(data.schemaVersion===1&&domains.includes(id)&&semver.test(version),'identity')
  plain(data.title,60);plain(data.name,30)
  words(data.terms,24);words(views,10,safeId,10)
  requireValue(Array.isArray(patterns)&&patterns.length===5,'five patterns')
  const ids=new Set()
  for(const [i,p] of patterns.entries()){
    fields(p,'id revision flow view state label terms requires protects method mobile proof counterexample exclude relation devices context')
    requireValue(p.flow===id+'-0'+(i+1)&&views.includes(p.view)&&safeId.test(p.state),'flow or state')
    requireValue(typeof p.id==='string'&&p.id.startsWith(id+'.')&&safeId.test(p.id.slice(id.length+1))&&
      !ids.has(p.id)&&p.revision===version,'pattern identity')
    ids.add(p.id)
    words(p.terms,25);words(p.requires,12,slot);words(p.protects,10);words(p.exclude,10,null,0)
    words(p.devices,3,/^(mobile|tablet|desktop)$/)
    const c=p.context
    fields(c,'start roles states keyboard colors conflicts dependencies revisionNote invalidWhen')
    requireValue(views.includes(c.start)&&c.states.includes(p.state),'entry state')
    words(c.roles,6,safeId);words(c.states,8,safeId);words(c.conflicts,4,safeId)
    words(c.colors,12,/^(text\.(body|muted)|focus\.outer|action\.fill|status\.(warning|danger|success)\.fg)$/)
    words(c.dependencies,2,/^[a-z]+\.[a-z0-9-]+@\d+\.\d+\.\d+$/,0)
    for(const k of ['keyboard','revisionNote','invalidWhen'])plain(c[k],120)
    for(const key of ['label','method','mobile','proof','counterexample'])plain(p[key],key==='label'?56:280)
    fields(p.relation,'from to rule')
    const {from,to,rule}=p.relation
    requireValue(from!==to&&[from,to].every(k=>p.requires.includes(k))&&
      ['co-visible','align','separate','sequence','preserve'].includes(rule),'relationship')
  }
  const dependencies=(p,path=[])=>{
    requireValue(p&&!path.includes(p.id),'dependency or cycle')
    for(const k of p.context.dependencies)dependencies(patterns.find(x=>keyOf(x)===k),[...path,p.id])
  }
  for(const p of patterns)dependencies(p)
  requireValue(patterns.some(p=>p.flow===primary),'primary flow')
  requireValue(Buffer.byteLength(json(data))<=65536,'site budget')
  return data
}

export function compile(products,version,revoked=[]){
  requireValue(Array.isArray(products)&&products.length<=domains.length&&semver.test(version),'catalog')
  words(revoked,100,/^(ops|admin|work|cut|ai)@\d+\.\d+\.\d+$/,0)
  const files={},entries=[]
  for(const data of products){
    const {id,title,terms,version:revision,patterns}=validateProduct(data)
    const path='flagship-'+id+'.json'
    requireValue(!Object.hasOwn(files,path)&&!revoked.includes(id+'@'+revision),'duplicate or revoked product')
    files[path]=json(data)
    entries.push({id,title,terms,version:revision,actions:patterns.map(p=>({id:p.id,flow:p.flow,label:p.label,terms:p.terms,devices:p.devices,requires:p.requires,
      roles:p.context.roles,states:p.context.states,exclude:p.exclude}))})
  }
  const labels=entries.flatMap(e=>e.actions.map(a=>a.label.normalize('NFKC').toLowerCase()))
  requireValue(new Set(labels).size===labels.length,'ambiguous task label')
  const index=json({schemaVersion:1,version,entries,revoked})
  requireValue(Buffer.byteLength(index)<=65536,'index budget')
  files['flagship-index.json']=index
  files['flagship-lock.json']=json({schemaVersion:1,version,files:Object.fromEntries(Object.entries(files).map(([k,b])=>[k,sha(b)]))})
  return files
}

export async function readChecked(path,hash,max=65536){
  const name=resolve(path),st=await lstat(name)
  requireValue(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=max&&
    await realpath(name)===name&&await realpath(dirname(name))===dirname(name),'file')
  const bytes=await readFile(name)
  requireValue(bytes.length<=max&&hashed.test(hash)&&sha(bytes)===hash,'digest')
  return bytes
}
export async function loadData(base,name,hash){
  requireValue(/^flagship-(?:index|lock|pack|ops|admin|work|cut|ai)\.json$/.test(name),'filename')
  const data=await readChecked(resolve(base,name),hash)
  return JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(data))
}
