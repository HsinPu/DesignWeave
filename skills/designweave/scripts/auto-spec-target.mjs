// The editable source, trusted generated files and verified revision chain form a closed set.
// Extra files and evidence stores always keep the target under the author's control.
import {join} from 'node:path'
import {readdir,lstat} from 'node:fs/promises'
import {readBytes,stat,directory} from './spec-io.mjs'
import {digest,ensure,json,parse,sha} from './spec-model.mjs'
import {pages} from './spec-view.mjs'
import {publicData} from './auto-spec-scope.mjs'
import {checkProject,openProject} from './spec-project.mjs'

const outputs=[...Object.keys(pages).map(p=>p+'.html'),'assets/spec.css','assets/spec.js','data/spec.json',
  'data/requirements.json','data/acceptance.json','data/build.json']
export const ownedFile=name=>outputs.includes(name)||/^data\/history\/[0-9a-f]{64}\.json$/.test(name)
export const docPath=root=>join(root,'docs','spec')
export const guardPath=root=>join(root,'docs','.designweave-spec.lock')
export async function identity(path){
  const entry=await lstat(path,{bigint:true})
  ensure(!entry.isSymbolicLink(),'Linked destination')
  return [entry.dev,entry.ino,entry.birthtimeNs].join('-')
}
export async function inspectFile(path){
  if(!await stat(path))return null
  const id=await identity(path)
  const bytes=await readBytes(path,24*1024*1024)
  const info=await lstat(path)
  ensure(info.isFile()&&info.nlink===1&&id===await identity(path),'Concurrent file change')
  return {id,hash:sha(bytes),mode:info.mode&0o777}
}
export async function closedTree(path){
  const open=await openProject(path)
  const {meta,data}=open
  ensure(open.previous['data/build.json'].equals(Buffer.from(json(meta)))&&Object.keys(meta).every(k=>
    ['schemaVersion','source','hash','files','revisions','proof'].includes(k)),'Edited build record')
  ensure(!meta.proof,'Keep existing product evidence and its original files')
  ensure(!data.example,'Do not replace a reference example')
  publicData(data)
  ensure(meta.hash===digest(data)&&open.previous['data/spec.json'].equals(Buffer.from(json(data))),'Author changed the source')
  await checkProject(path)
  const expected=new Set([...outputs,...(meta.revisions||[]).map(id=>'data/history/'+id+'.json')])
  const files={},dirs={}
  const expectedDirs=['assets','data',...(meta.revisions?.length?['data/history']:[])]
  async function visit(dir){
    const parent=await directory(join(path,dir))
    dirs[dir]=await identity(parent)
    for(const item of await readdir(parent,{withFileTypes:true})){
      const name=dir?dir+'/'+item.name:item.name
      ensure(!item.isSymbolicLink(),'Linked entry in the destination')
      if(item.isDirectory()&&expectedDirs.includes(name)){await visit(name);continue}
      ensure(item.isFile()&&ownedFile(name)&&expected.delete(name),'Additional or unknown file in the destination')
      const filename=join(path,name)
      const measured=await inspectFile(filename)
      if(name.startsWith('data/history/')){
        ensure(name==='data/history/'+measured.hash+'.json','History changed')
        publicData(parse(await readBytes(filename)))
      }else ensure(sha(open.previous[name])===measured.hash,'Tree changed during inspection')
      files[name]=measured
    }
  }
  await visit('')
  ensure(!expected.size&&expectedDirs.every(d=>dirs[d]),'Incomplete document tree')
  return {status:'readable',data,meta,files,dirs,fingerprint:digest({files,dirs})}
}
export async function prior(root){
  const docs=join(root,'docs'),target=docPath(root)
  if(!await stat(docs))return {status:'absent',fingerprint:'absent'}
  try{
    await directory(docs)
    if(!await stat(target))return {status:'absent',fingerprint:'absent'}
    return await closedTree(target)
  }catch{return {status:'protected',fingerprint:'protected'}}
}
