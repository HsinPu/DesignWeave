import {mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises'
import {join,dirname,resolve} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

export const cli=resolve('skills/designweave/scripts/redesign.mjs')
export const brief={schemaVersion:1,id:'duty',goal:'Make the selected event clear',mode:'implement',
  roles:['operator'],files:['site/ui.css'],preserve:['Do not change the selected object'],
  environment:'Local test data',recovery:'Restore only the changed files'}
export async function write(root,name,value){
  const path=join(root,name)
  await mkdir(dirname(path),{recursive:true})
  await writeFile(path,typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value))
  return path
}
export async function fixture(t,request=brief){
  await mkdir('.artifacts',{recursive:true})
  const root=await mkdtemp(resolve('.artifacts','redesign-test-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  await write(root,'brief.json',request)
  const run=async(...args)=>{
    const {stdout}=await promisify(execFile)(process.execPath,[cli,...args],{cwd:root,windowsHide:true,maxBuffer:8*1024*1024})
    return JSON.parse(stdout)
  }
  return {root,run,work:join(root,'.artifacts','redesign'),put:(...args)=>write(root,...args)}
}
