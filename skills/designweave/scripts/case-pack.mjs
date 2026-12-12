// Only consume files under an explicitly named, verified project pack.
import {lstat,realpath,readFile,readdir} from 'node:fs/promises'
import {isAbsolute,relative,resolve,join,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'

const sha=data=>createHash('sha256').update(data).digest('hex')
const size=value=>Buffer.byteLength(JSON.stringify(value)+'\n')
function requireOk(test){if(!test)throw Error('pack-mismatch')}
async function directory(path){
  const info=await lstat(path)
  requireOk(info.isDirectory()&&!info.isSymbolicLink()&&!relative(path,await realpath(path)))
}
async function regular(path,limit){
  const info=await lstat(path)
  requireOk(info.isFile()&&!info.isSymbolicLink()&&info.nlink===1&&info.size<=limit&&
    !relative(path,await realpath(path)))
  return readFile(path)
}
function compare(left,right){
  const parse=v=>{
    requireOk(/^\d+\.\d+\.\d+$/.test(v))
    return v.split('.').map(Number)
  }
  const a=parse(left),b=parse(right)
  for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]-b[i]
  return 0
}
async function openPack(project,{catalog,signature},ids){
  const root=resolve(project)
  await directory(root)
  const parent=join(root,'.designweave')
  const folder=join(parent,'cases')
  const pointer=join(folder,'active.json')
  try {
    await directory(parent)
    await directory(folder)
    await lstat(pointer)
  } catch(err) {
    if(err.code==='ENOENT')return null
    throw err
  }
  const before=await regular(pointer,32768)
  const state=JSON.parse(before)
  requireOk(state.manager==='designweave-cases/v1'&&isDeepStrictEqual(state.current,signature))
  requireOk(/^[-a-z0-9]+$/.test(signature.packId)&&signature.packId===catalog.packId&&
    signature.catalogVersion===catalog.catalogVersion&&/^\d+\.\d+\.\d+$/.test(catalog.catalogVersion))
  const dir=join(folder,signature.packId,catalog.catalogVersion)
  await directory(dirname(dir))
  await directory(dir)
  const raw=await regular(join(dir,'pack.json'),1024*1024)
  requireOk(sha(raw)===signature.manifestSha256)
  const meta=JSON.parse(raw)
  const skill=await readFile(new URL('../SKILL.md',import.meta.url),'utf8')
  const version=skill.match(/^  version: "(\d+\.\d+\.\d+)"\r?$/m)?.[1]
  requireOk(meta.schemaVersion===1&&meta.packId===catalog.packId&&meta.indexSha256===signature.indexSha256&&
    meta.catalogVersion===catalog.catalogVersion&&compare(version,meta.minimumSkill)>=0&&
    compare(version,meta.maximumSkillExclusive)<0)
  const expected=catalog.entries.map(({id,version,source,states})=>({id,version,source,states:states.map(s=>s.id)}))
  requireOk(isDeepStrictEqual(meta.cases,expected))
  const allowed=new Set(['pack.json']), detail=new Map()
  const wanted=new Set(ids.map(id=>'details/'+id+'.json'))
  for(const file of meta.files){
    const path=resolve(dir,file.path), rel=relative(dir,path)
    requireOk(!isAbsolute(rel)&&!rel.startsWith('..')&&rel.replaceAll('\\','/')===file.path)
    const parts=file.path.split('/')
    for(let i=1;i<parts.length;i++)allowed.add(parts.slice(0,i).join('/'))
    allowed.add(file.path)
    const data=await regular(path,8*1024*1024)
    requireOk(data.length===file.bytes&&sha(data)===file.sha256)
    if(wanted.has(file.path)){
      const item=JSON.parse(data)
      requireOk(file.path==='details/'+item.id+'.json')
      detail.set(item.id,item)
    }
  }
  async function walk(path,prefix=''){
    for(const entry of await readdir(path,{withFileTypes:true})){
      const key=prefix+entry.name
      requireOk(!entry.isSymbolicLink()&&allowed.delete(key))
      if(entry.isDirectory()){
        await directory(join(path,entry.name))
        await walk(join(path,entry.name),key+'/')
      }else requireOk(entry.isFile())
    }
  }
  await walk(dir)
  requireOk(!allowed.size&&before.equals(await regular(pointer,32768)))
  return {detail,dir:relative(root,dir).replaceAll('\\','/')}
}

export async function enrich(result,loaded,project,device,budget,focus){
  if(!project||!result.items.length)return result
  try {
    const pack=await openPack(project,loaded,result.items.map(i=>i.id))
    if(!pack)return {...result,pack:'not-installed'}
    const output=structuredClone(result)
    output.pack='verified'
    output.access='verified-text'
    for(const [n,item] of output.items.entries()){
      const row=pack.detail.get(item.id)
      requireOk(row?.version===item.version)
      const target=focus?.id===item.id?focus.state:item.states[0].id
      const state=row.states.find(s=>s.id===target)
      requireOk(state)
      const base=pack.dir+'/previews/'+item.id+'/'+target+'/'
      const devices=n===0?['390x844','1440x900']:[device==='desktop'?'1440x900':'390x844']
      item.reference={state:target,expect:state.expect,reason:row.design.reason,how:state.how,
        source:pack.dir+'/examples/'+item.id+'/'+state.source,line:state.line,
        images:devices.map(s=>base+s+'.png')}
      if(size(output)>budget-64){
        delete item.reference
        output.truncated=true
      }
    }
    for(const item of output.items){
      if(!item.reference)continue
      const row=pack.detail.get(item.id)
      item.reference.excerpt=row.states.find(s=>s.id===item.reference.state).excerpt
      if(size(output)>budget-64){
        delete item.reference.excerpt
        output.truncated=true
      }
    }
    if(!output.items.some(i=>i.reference))output.access='summary-only'
    return output
  }catch{return {...result,pack:'pack-mismatch'}}
}
