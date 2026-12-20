// Offline, project-scoped installation. Never evaluate the source files.
// Only one previous version is retained, inside the receipt (outside discovery).
import {deflateRawSync,inflateRawSync} from 'node:zlib'
import {createHash,randomUUID} from 'node:crypto'
import {lstat,mkdir,readFile,readdir,realpath,rename,rmdir,unlink,writeFile} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const receipt='.designweave.json'
const schema='designweave/1'
const packed='designweave/2'
const fileLimit=2_000_000
const snapshotLimit=4_000_000
const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
function requireOk(ok,reason){if(!ok)throw Error(reason)}
async function stat(path) {
  try {return await lstat(path)} catch(e){if(e.code!=='ENOENT')throw e}
}
async function directory(path,create=false) {
  const info=await stat(path)
  if(!info&&create) return mkdir(path)
  requireOk(info?.isDirectory()&&!info.isSymbolicLink(),'Expected a real directory: '+path)
}
function fileAllowed(name) {
  return name==='assets/qa-report.css'||name==='assets/op-report.css'||/^(SKILL\.md|LICENSE|agents\/openai\.yaml|scripts\/[a-z0-9-]+\.mjs|references\/[a-z0-9-]+\.md|assets\/[a-z0-9-]+\.json)$/.test(name)
}
async function readText(file) {
  const info=await stat(file)
  requireOk(info?.isFile() && !info.isSymbolicLink() && info.nlink===1 && info.size<fileLimit,'Unsafe file: '+file)
  const bytes=await readFile(file)
  const text=bytes.toString('utf8')
  requireOk(Buffer.from(text).equals(bytes),'Expected UTF-8: '+file)
  return text
}
async function filesAt(folder,installed) {
  const files={}
  async function visit(prefix) {
    const names=await readdir(join(folder,prefix))
    requireOk(names.length,'Empty or unmanaged directory: '+prefix)
    for(const name of names.sort()){
      const key=prefix+name
      if(installed && key===receipt) continue
      if(/^(agents|scripts|references|assets)$/.test(key)) {
        await directory(join(folder,key))
        await visit(key+'/')
      } else {
        requireOk(fileAllowed(key),'Unmanaged path: '+key)
        files[key]=await readText(join(folder,key))
      }
    }
  }
  await directory(folder)
  await visit('')
  return files
}
function snapshot(version,files) {
  requireOk(typeof version==='string' && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version),'Invalid version')
  requireOk(files && Object.hasOwn(files,'SKILL.md') && Object.entries(files).every(([k,v])=>fileAllowed(k)&&typeof v==='string'&&Buffer.byteLength(v)<fileLimit),'Invalid file set')
  return {version,files:Object.fromEntries(Object.entries(files).sort(([a],[b])=>a<b?-1:a>b?1:0))}
}
function receiptText(format,current,previous) {
  return JSON.stringify({schema:format,version:current.version,checksum:hash([current,previous]),previous})+'\n'
}
function encode(current,previous) {
  const original=receiptText(schema,current,previous)
  if(Buffer.byteLength(original)<fileLimit)return original
  const bytes=Buffer.from(JSON.stringify(previous))
  requireOk(previous&&bytes.length<=snapshotLimit,'Previous skill exceeds the rollback budget')
  const payload=deflateRawSync(bytes).toString('base64')
  const compressed=receiptText(packed,current,payload)
  requireOk(Buffer.byteLength(compressed)<fileLimit,'Compressed receipt exceeds the file limit')
  return compressed
}
function unpack(value) {
  requireOk(typeof value==='string'&&value.length>0,'Invalid rollback data')
  const input=Buffer.from(value,'base64')
  requireOk(input.toString('base64')===value,'Invalid rollback encoding')
  const {buffer,engine}=inflateRawSync(input,{maxOutputLength:snapshotLimit,info:true})
  requireOk(engine.bytesWritten===input.length,'Extra rollback data')
  const data=JSON.parse(buffer.toString('utf8'))
  const verified=snapshot(data.version,data.files)
  requireOk(buffer.equals(Buffer.from(JSON.stringify(verified))),'Invalid rollback snapshot')
  return verified
}
async function inspect(folder) {
  await directory(folder)
  requireOk(await stat(join(folder,receipt)),'Unmanaged skill, refusing to overwrite or remove')
  const raw=await readText(join(folder,receipt))
  const meta=JSON.parse(raw)
  const current=snapshot(meta.version,await filesAt(folder,true))
  // Verify the exact stored stream. Recompressing could change bytes across Node versions.
  requireOk([schema,packed].includes(meta.schema)&&raw===receiptText(meta.schema,current,meta.previous),
    'Edited skill or damaged receipt, no changes made')
  const previous=meta.schema===packed?unpack(meta.previous):
    meta.previous===null?null:snapshot(meta.previous.version,meta.previous.files)
  if(meta.schema===schema)requireOk(raw===receiptText(schema,current,previous),'Invalid previous snapshot')
  return {current,previous}
}
async function stage(folder,current,previous) {
  const record=encode(current,previous)
  await mkdir(folder)
  for(const [key,data] of Object.entries(current.files)){
    const target=join(folder,key)
    if(dirname(target)!==folder && !await stat(dirname(target))) await mkdir(dirname(target))
    await writeFile(target,data,{flag:'wx'})
  }
  await writeFile(join(folder,receipt),record,{flag:'wx'})
  await inspect(folder)
}
// Delete exactly the files we inspected, never recursively remove a target.
async function discard(folder,expected) {
  const now=await inspect(folder)
  requireOk(hash(expected)===hash(now),'Concurrent change. Saved directory: '+folder)
  const dirs=new Set()
  for(const key of Object.keys(now.current.files)){
    const file=join(folder,key)
    await unlink(file)
    if(dirname(file)!==folder) dirs.add(dirname(file))
  }
  for(const dir of dirs) await rmdir(dir)
  await unlink(join(folder,receipt))
  await rmdir(folder)
}
function newer(next,old) {
  const a=next.split('.').map(BigInt),b=old.split('.').map(BigInt)
  const i=a.findIndex((v,i)=>v!==b[i])
  return i>=0 && a[i]>b[i]
}

async function verifiedSource(source) {
  const {version}=JSON.parse(await readText(join(source,'package.json')))
  const manifest=JSON.parse(await readText(join(source,'tools','release.json')))
  const files=await filesAt(join(source,'skills','designweave'),false)
  requireOk(manifest.version===version && Object.keys(manifest.skill).length===Object.keys(files).length,
    'Source version or file set mismatch')
  for(const [key,value] of Object.entries(files)){
    const digest=createHash('sha256').update(value.replaceAll('\r\n','\n')).digest('hex')
    requireOk(manifest.skill[key]===digest,'Source file mismatch: '+key)
  }
  return snapshot(version,files)
}

export async function manage(action,project,source=root) {
  requireOk(['install','upgrade','rollback','remove','status'].includes(action)&&project,
    'Usage: node tools/install.mjs install|upgrade|rollback|remove|status <project>')
  await directory(resolve(project))
  const release=action==='install'||action==='upgrade'?await verifiedSource(source):null
  const projectRoot=await realpath(project)
  const parent=join(projectRoot,'.agents')
  const skills=join(parent,'skills')
  const target=join(skills,'designweave')
  const missing={status:'absent',target}
  for(const path of [parent,skills]){
    if(!await stat(path) && action!=='install'){
      requireOk(action==='status'||action==='remove','Skill not installed')
      return missing
    }
    await directory(path,action==='install')
  }
  if(action==='status'){
    if(!await stat(target))return missing
    const {current,previous}=await inspect(target)
    return {status:'installed',version:current.version,rollback:previous?.version??null,target}
  }
  const lock=join(parent,'.designweave.lock')
  await writeFile(lock,String(process.pid),{flag:'wx'})
  try {
    const old=await stat(target)?await inspect(target):null
    if(!old && action==='remove')return missing
    if(!old && action!=='install')throw Error('Skill not installed')
    let current,previous=null
    if(action==='install'||action==='upgrade') {
      current=release
      const {version}=current
      if(old) {
        if(hash(current)===hash(old.current)) return {status:'unchanged',version,target}
        requireOk(action==='upgrade','Already installed. Choose upgrade explicitly')
        requireOk(newer(version,old.current.version),'Upgrade must increase version')
        previous=old.current
      }
    } else if(action==='rollback') {
      requireOk(old.previous,'No rollback available')
      current=old.previous
    }
    const id=randomUUID()
    const next=join(parent,'.designweave-next-'+id)
    const prior=join(parent,'.designweave-prior-'+id)
    if(current) await stage(next,current,previous)
    if(old) {
      requireOk(hash(old)===hash(await inspect(target)),'Concurrent change')
      await rename(target,prior)
    }
    try {
      if(current) {
        requireOk(!await stat(target),'Target was recreated')
        await rename(next,target)
      }
    } catch(e) {
      if(old && !await stat(target)) await rename(prior,target)
      if(current && await stat(next)) await discard(next,{current,previous})
      throw e
    }
    if(old) await discard(prior,old)
    return {status:({install:'installed',upgrade:'upgraded',rollback:'rolled-back',remove:'removed'})[action],
      version:current?.version??null,rollback:previous?.version??null,target}
  } finally {await unlink(lock)}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const [action,project,...rest]=process.argv.slice(2)
    requireOk(!rest.length,'Unexpected arguments')
    console.log(JSON.stringify(await manage(action,project),null,2))
  } catch(e){console.error(e.message);process.exitCode=2}
}
