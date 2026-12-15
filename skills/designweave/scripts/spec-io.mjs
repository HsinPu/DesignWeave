import {lstat,mkdir,readFile,realpath,writeFile} from 'node:fs/promises'
import {dirname,join,resolve,parse as pathInfo} from 'node:path'
import {ensure,parse} from './spec-model.mjs'

export async function stat(path){
  try{return await lstat(path)}catch(e){if(e.code!=='ENOENT')throw e}
}
// Reject aliases before traversing or creating any child. No project scan or network paths.
export async function directory(input,create=false){
  ensure(typeof input==='string'&&input.trim()&&!/^[/\\]{2}/.test(input),'Expected a local directory')
  const folder=resolve(input)
  const {root}=pathInfo(folder)
  let current=root
  for(const part of folder.slice(root.length).split(/[/\\]/).filter(Boolean)){
    current=join(current,part)
    if(create&&!await stat(current))await mkdir(current)
    const info=await stat(current)
    ensure(info?.isDirectory()&&!info.isSymbolicLink(),'Expected a real directory: '+current)
  }
  return folder
}
export async function readBytes(input,limit=1024*1024){
  const file=resolve(input)
  await directory(dirname(file))
  const info=await stat(file)
  ensure(info?.isFile()&&!info.isSymbolicLink()&&info.nlink===1&&info.size<=limit,'Missing, linked or oversized file: '+input)
  return readFile(file)
}
export const readJSON=async (file,limit)=>parse(await readBytes(file,limit))

export async function fresh(input){
  const root=resolve(input)
  ensure(input&&input.trim()&&!/^[/\\]{2}/.test(input),'Expected a new local folder')
  await directory(dirname(root),true)
  ensure(!await stat(root),'Output must be a new folder: '+root)
  await mkdir(root)
  return realpath(root)
}
export async function writeNew(root,files){
  for(const [name,value] of Object.entries(files)){
    ensure(/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.[a-z0-9]+$/.test(name),'Invalid output name')
    const path=join(root,name)
    await directory(dirname(path),true)
    await writeFile(path,value,{flag:'wx'})
  }
}
