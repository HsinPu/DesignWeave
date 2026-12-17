import assert from 'node:assert/strict'
import {readFile,readdir,lstat} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {digest,baseline,verifyPublication,verifyTasks,schedule} from './protocol.mjs'

export const root=fileURLToPath(new URL('../../',import.meta.url))
export const pinned=JSON.parse(await readFile(new URL('./candidate.json',import.meta.url)))
export const seal=JSON.parse(await readFile(new URL('./seal.json',import.meta.url)))
export const fingerprint=digest(JSON.stringify([pinned,seal]))
const hash=async name=>digest(await readFile(name))
export async function verifyRuntime(){
  await verifyPublication()
  assert.equal(pinned.baseline,seal.sha256)
  assert.equal(pinned.matrix,await hash(new URL('./matrix.json',import.meta.url)))
  const assets=join(root,'skills/designweave')
  const files=await readdir(assets,{recursive:true,withFileTypes:true})
  assert.ok(files.every(f=>f.isFile()||f.isDirectory()))
  const names=files.filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(assets.length+1).replaceAll('\\','/')).sort()
  assert.deepEqual(names,Object.keys(pinned.runtime).sort())
  const version=JSON.parse(await readFile(join(root,'package.json'))).version
  for(const name of names){
    const path=join(assets,name)
    assert.equal((await lstat(path)).nlink,1)
    const text=(await readFile(path,'utf8')).replaceAll('\r\n','\n')
    const value=name==='SKILL.md'?text.replace('\n  version: "'+version+'"\n','\n  version: "*"\n'):text
    assert.equal(digest(value),pinned.runtime[name],name+' changed after the trial freeze')
  }
  return {candidate:pinned.version,version,files:names.length,fingerprint}
}
export async function verifyArchives(dir){
  const {archives}=pinned
  const required={...archives,'DesignWeave-1.65.0-skill.zip':baseline.archives['DesignWeave-1.65.0-skill.zip']}
  for(const [file,sha] of Object.entries(required)){
    const path=join(dir,file),s=await lstat(path)
    assert.ok(s.isFile()&&s.nlink===1&&s.size<=64*1024*1024)
    assert.equal(await hash(path),sha,file)
  }
  return required
}
export async function heldout(path){
  const stat=await lstat(path)
  assert.ok(stat.isFile()&&stat.size<8*1024*1024)
  const bytes=await readFile(path)
  return verifyTasks(bytes,seal)
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  console.log(await verifyRuntime())
  if(process.argv[2])console.log('Verified',Object.keys(await verifyArchives(resolve(process.argv[2]))).length,'archives')
  if(process.argv[3]){
    const {tasks,natural,limits}=await heldout(process.argv[3])
    console.log({tasks:tasks.length,paired:schedule().length,limits:limits.length,natural:natural.length})
  }
}
