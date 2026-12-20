// File primitives for the existing redesign writer. New files cannot replace an existing name.
import {lstat,open,link,unlink,rename,readFile,readdir} from 'node:fs/promises'
import {dirname,basename,join} from 'node:path'
import {ensure,sha,digest} from './spec-model.mjs'
import {directory,stat} from './spec-io.mjs'
import {local,source} from './redesign-core.mjs'
import {replaceSource,reconcileSource} from './redesign-edit.mjs'

const alias=name=>name.normalize('NFC').toLowerCase().replace(/[. ]+$/,'')
export async function address(root,file){
  source(file)
  let base=await directory(root)
  const parts=local(file).split('/')
  for(const [i,part] of parts.entries()){
    const aliases=(await readdir(base)).filter(k=>alias(k)===alias(part))
    ensure(!aliases.length||aliases.length===1&&aliases[0]===part,'Spelling collision at '+file)
    if(i<parts.length-1)base=await directory(join(base,part))
  }
  return join(base,parts.at(-1))
}
export async function fileState(path,allowPair=false){
  await directory(dirname(path))
  if(!await stat(path))return null
  const info=await lstat(path,{bigint:true})
  ensure(info.isFile()&&!info.isSymbolicLink()&&info.ino>0n&&
    (info.nlink===1n||allowPair&&info.nlink===2n)&&info.size<=2097152n,'Unsafe file: '+basename(path))
  const token=x=>digest([x.dev,x.ino,x.birthtimeNs].map(String))
  const bytes=await readFile(path)
  const post=await lstat(path,{bigint:true})
  ensure(token(info)===token(post)&&post.mtimeNs===info.mtimeNs&&post.mode===info.mode&&post.nlink===info.nlink,
    'File changed while reading')
  return {hash:sha(bytes),token:token(info),mode:Number(info.mode&0o777n)}
}
export async function durable(path,bytes,mode=0o600){
  await directory(dirname(path),true)
  const handle=await open(path,'wx',mode)
  try{
    await handle.writeFile(bytes)
    await handle.chmod(mode)
    await handle.sync()
  }finally{await handle.close()}
  const state=await fileState(path)
  ensure(state.hash===sha(bytes),'Staged content changed')
  return state
}
export async function checkFile(root,file,expected){
  const path=await address(root,file)
  const state=await fileState(path)
  ensure(digest(state)===digest(expected),'Conflicting bytes, identity or mode at '+file)
  return path
}
export async function publish(root,entry,bytes,id,ready){
  const {path:file,before,after,prior}=entry
  const path=await checkFile(root,file,prior)
  ensure(sha(bytes)===after,'Unapproved replacement')
  let staged
  const prepare=async temp=>{
    staged=await fileState(temp)
    ensure(staged.hash===after&&(!prior||staged.mode===prior.mode),'Incorrect replacement file')
    await ready(staged)
    await checkFile(root,file,prior)
    ensure(digest(await fileState(temp))===digest(staged),'Staged child changed')
  }
  if(before===null){
    const temp=path+'.dw-'+id+'.tmp'
    const created=await durable(temp,bytes,0o644)
    try{
      await prepare(temp)
      await link(temp,path)
    }finally{
      if(digest(await fileState(temp,true))===digest(created))await unlink(temp)
    }
  }else await replaceSource(path,before,bytes,id,prepare)
  ensure(staged,'No publication receipt')
  await checkFile(root,file,staged)
  return staged
}
const matches=(a,b)=>a&&b&&digest(a)===digest(b)
export async function tidyMoves(root,entry,id,installed,apply){
  const path=await address(root,entry.path)
  const temp=path+'.dw-'+id+'.tmp',old=path+'.dw-'+id+'.old'
  if(entry.before!==null){
    const staged=await fileState(temp,true)
    const moved=await fileState(old,true)
    if(staged)ensure(matches(staged,installed),'Do not touch an unrecorded temp')
    if(moved)ensure(matches(moved,entry.prior)||matches(moved,installed),'Unexpected displaced source')
    return reconcileSource(path,id,entry.before,entry.after,apply)
  }
  const state=await fileState(temp,true)
  if(!state)return false
  const actual=await fileState(path,true)
  ensure(matches(state,installed)&&(!actual||matches(actual,installed)),'Unknown new file or temp')
  if(apply)await unlink(temp)
  return true
}
export async function restoreEntry(root,entry,installed,backup,id,permit){
  const path=await address(root,entry.path)
  const old=path+'.dw-'+id+'.old'
  if(entry.before===null){
    const pending=await fileState(old)
    if(pending){
      ensure(matches(pending,installed)&&!await stat(path),'Conflicting interrupted child removal')
      await permit()
      await unlink(old)
      return
    }
    const state=await fileState(path)
    if(!state)return
    ensure(matches(state,installed),'New child was changed or replaced')
    await permit()
    await checkFile(root,entry.path,installed)
    ensure(!await stat(old),'Undo move already exists')
    await rename(path,old)
    try{
      ensure(matches(await fileState(old),installed),'New child changed during recovery')
      await unlink(old)
    }catch(error){
      if(!await stat(path)&&await stat(old)){await link(old,path);await unlink(old)}
      throw error
    }
    return
  }
  await reconcileSource(path,id,entry.after,entry.before,true)
  const current=await fileState(path)
  if(current?.hash===entry.before&&current.mode===entry.prior.mode)return
  ensure(matches(current,installed)&&sha(backup)===entry.before,'Preserve a concurrent edit or missing original')
  await permit()
  await replaceSource(path,entry.after,backup,id,async()=>{
    await permit()
    await checkFile(root,entry.path,installed)
  })
  const restored=await fileState(path)
  ensure(restored?.hash===entry.before&&restored.mode===entry.prior.mode,'Unverified restoration')
}
