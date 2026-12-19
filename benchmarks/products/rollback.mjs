// Use a trusted previous checkout. NEW_DIRECTORY must not exist.
// The fixture and comparison receipts remain available for local inspection.
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {manage} from '../../tools/install.mjs'

const [prior,out,...extra]=process.argv.slice(2)
assert.ok(prior&&out&&!extra.length,'Usage: node benchmarks/products/rollback.mjs PREVIOUS NEW_DIRECTORY')
const version=JSON.parse(await readFile('package.json')).version
const old=JSON.parse(await readFile(join(prior,'tools/release.json')))
const folder=resolve(out),project=join(folder,'本機專案')
await mkdir(folder)
await mkdir(project)
const keep={'settings.json':'{"theme":"existing"}\n','DESIGN.md':'# 保留原設計\r\n','index.html':'<p>original</p>'}
for(const [key,v] of Object.entries(keep))await writeFile(join(project,key),v,{flag:'wx'})
const checkUser=async()=>{
  assert.deepEqual((await readdir(project)).sort(),[...Object.keys(keep),'.agents'].sort())
  for(const [key,v] of Object.entries(keep))assert.equal(await readFile(join(project,key),'utf8'),v)
}
const first=await manage('install',project,prior)
const target=first.target
assert.equal(first.version,old.version)
const query=(name,params,input)=>JSON.parse(execFileSync(process.execPath,
  [join(target,'scripts',name+'.mjs'),...params],{input,encoding:'utf8',cwd:project,windowsHide:true}))
const hashes=async()=>{
  const files=await readdir(target,{recursive:true,withFileTypes:true})
  const map={}
  for(const f of files){
    if(f.isDirectory())continue
    assert.ok(f.isFile())
    const path=join(f.parentPath,f.name)
    const key=path.slice(target.length+1).replaceAll('\\','/')
    map[key]=createHash('sha256').update(await readFile(path)).digest('hex')
  }
  return map
}
const receipt=async()=>readFile(join(target,'.designweave.json'))
const snapshot=await hashes()
assert.deepEqual(Object.keys(snapshot).sort(),[...Object.keys(old.skill),'.designweave.json'].sort())
const initial=query('search',['營運台'])
assert.equal(initial.results[0].id,'admin')
await checkUser()
const upgraded=await manage('upgrade',project)
assert.deepEqual([upgraded.version,upgraded.rollback],[version,old.version])
const raw=await receipt()
assert.ok(raw.length<2_000_000)
assert.equal((await manage('status',project)).rollback,old.version)
const picked=query('product-cases',['--stdin'],JSON.stringify({mode:'fix',enabled:true,compare:true,
  readOnly:true,text:'訂單逐行配貨'}))
assert.deepEqual([picked.purpose,picked.items.length,picked.items[0].id],['read-only',1,'filters'])
await checkUser()
const restored=await manage('rollback',project)
assert.deepEqual([restored.version,restored.rollback],[old.version,null])
assert.deepEqual(await hashes(),snapshot,'The restored directory must match, including encoding and receipt')
assert.deepEqual(query('search',['營運台']),initial)
await checkUser()
const result={from:old.version,via:version,restored:restored.version,format:JSON.parse(raw).schema,bytes:raw.length,
  skillFiles:Object.keys(old.skill).length,receipt:true,projectFiles:Object.keys(keep).length,first:picked.items[0].id}
await writeFile(join(folder,'checked.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
console.log(result)
