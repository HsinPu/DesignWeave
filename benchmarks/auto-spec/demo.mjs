// Reproducible installed-tool example. Fixed input and readback, no assistant score.
import {execFileSync} from 'node:child_process'
import {join,dirname,resolve} from 'node:path'
import {mkdtemp,readFile,writeFile,rm,mkdir,cp,realpath} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {manage} from '../../tools/install.mjs'
import {httpCase} from '../../tests/auto-spec-fixture.mjs'
import {prompt,digest} from './protocol.mjs'

await mkdir('.artifacts',{recursive:true})
const base=await realpath('.artifacts')
const output=await mkdtemp(join(base,'spec-public-'))
const c=await httpCase()
try{
  const {target,version}=await manage('install',c.root)
  function run(...args){
    return JSON.parse(execFileSync(process.execPath,[join(target,'scripts/auto-spec.mjs'),...args],{
      cwd:c.root,encoding:'utf8',windowsHide:true,timeout:240000}))
  }
  const scan=run('scan','.',prompt)
  c.brief.input=scan.input
  c.brief.journeys[0].moves[1].effect='清空搜尋條件後，直接要求下一頁。'
  await c.save(c.brief)
  const params=['.',prompt,c.file,c.work]
  const draft=run('draft',...params)
  const checks=c.brief.rules.flatMap(r=>r.checks.map(a=>({id:a.id,verdict:'match',note:'固定對照資料 · '+a.id})))
  await writeFile(join(c.work,'readback.json'),JSON.stringify({input:scan.input,source:draft.source,checks}),{flag:'wx'})
  const delivered=run('finish',...params)
  const {quality,screen,layout,counts,product,status,repairs}=delivered
  assert.equal(status,'created',JSON.stringify({status,quality,screen}))
  assert.equal(repairs,1)
  const from=dirname(delivered.index)
  const bytes=await readFile(join(from,'data/spec.json'))
  const result=JSON.parse(bytes)
  assert.match(result.flows[0].process[2].branch.detail,/保留搜尋條件/)
  assert.equal(resolve(delivered.index),join(c.root,'docs/spec/index.html'))
  await cp(from,join(output,'spec'),{recursive:true,errorOnExist:true,force:false})
  const report={version,method:'controlled fixture, not a model trial',status,quality,screen,layout,counts,
    product,repairs,sourceSha256:digest(bytes)}
  await writeFile(join(output,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify({...report,index:join(output,'spec/index.html')}))
}finally{await rm(c.parent,{recursive:true,force:true,maxRetries:5})}
