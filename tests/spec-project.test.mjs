import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtemp,writeFile,readFile,rm,link,mkdir,symlink,readdir} from 'node:fs/promises'
import {main} from '../skills/designweave/scripts/spec.mjs'
import {readJSON} from '../skills/designweave/scripts/spec-io.mjs'
import {openProject,saveProject} from '../skills/designweave/scripts/spec-project.mjs'

async function setup(t){
  const temp=await mkdtemp(join(tmpdir(),'dw-spec-project-'))
  t.after(()=>rm(temp,{recursive:true,force:true}))
  const dir=join(temp,'文件 目錄','spec')
  const source=join(dir,'data/spec.json')
  const html=join(dir,'index.html')
  const incoming=join(temp,'draft.json')
  return {temp,dir,source,html,incoming}
}
test('init, author, rebuild and check retain user formatting, flag gaps, reject tampering and preserve other files',async t=>{
  const {dir,source,html}=await setup(t)
  const args=['init',dir,'--title','中文 <test>','--id','abc','--theme','dark']
  await main(args)
  assert.equal((await main(['check',dir])).consistent,true)
  assert.match(await readFile(html,'utf8'),/中文 &lt;test&gt;/)
  await assert.rejects(main(args),/new folder/)
  const spec=await readJSON(source)
  spec.requirements=[{id:'R1',title:'測試列',rule:'內容不變',priority:'P0'}]
  const author=JSON.stringify(spec)
  await writeFile(source,author)
  await writeFile(join(dir,'notes.txt'),'unrelated')
  await assert.rejects(main(['check',dir]),/Source changed/)
  const result=await main(['build',dir])
  assert.deepEqual(result.uncovered,['R1'])
  assert.equal(await readFile(source,'utf8'),author)
  assert.equal(await readFile(join(dir,'notes.txt'),'utf8'),'unrelated')
  assert.match(await readFile(html,'utf8'),/缺少驗收條件/)
  const state=await readFile(join(dir,'data/build.json'),'utf8')
  await main(['build',dir])
  assert.equal(await readFile(join(dir,'data/build.json'),'utf8'),state)
  await writeFile(html,'manual change')
  await assert.rejects(main(['build',dir]),/Edited generated/)
  assert.equal(await readFile(html,'utf8'),'manual change')
})
test('validates before creating, checks project identity and versions, supports non-writing update preview',async t=>{
  const {temp,dir,source,incoming}=await setup(t)
  await writeFile(incoming,'{"schemaVersion":55}')
  await assert.rejects(main(['create',incoming,dir]))
  assert.deepEqual(await readdir(temp),['draft.json'])
  await main(['example','SP-02',dir])
  const doc=await readJSON(source)
  const write=patch=>writeFile(incoming,JSON.stringify({...doc,...patch}))
  const apply=()=>main(['update',dir,incoming,'--apply'])
  await write({id:'other'})
  await assert.rejects(apply(),/project ID/)
  await write({version:'0.1.0'})
  await assert.rejects(apply(),/backwards/)
  await write({title:'改版',version:doc.version,phase:'approved'})
  const before=await main(['update',dir,incoming])
  assert.equal(before.applied,false)
  assert.ok(before.delta.changed.includes('title'))
  assert.deepEqual(doc,await readJSON(source))
  await apply()
  assert.equal((await readJSON(source)).title,'改版')
  await write({title:'新名稱',version:doc.version,phase:'approved'})
  await assert.rejects(apply(),/approved spec/)
  const copy=join(temp,'copy')
  await main(['create',source,copy])
  assert.equal((await main(['check',copy])).version,doc.version)
  await writeFile(source,JSON.stringify({...doc,version:'0.5.0'}))
  await assert.rejects(apply(),/Unbuilt author edits/)
})
test('stale handles and linked output files do not overwrite external data',async t=>{
  const {temp,dir,html,source}=await setup(t)
  await main(['example','SP-07',dir])
  const open=await openProject(dir)
  const before=await readFile(html)
  await writeFile(source,JSON.stringify({...open.data,title:'other writer'}))
  await assert.rejects(saveProject(open,{...open.data,title:'second'},{replaceSource:true}),/Concurrent edit/)
  assert.deepEqual(await readFile(html),before)
  assert.equal((await readJSON(source)).title,'other writer')
  await link(html,join(temp,'protected'))
  await assert.rejects(main(['build',dir]),/linked/)
  const external=join(temp,'external')
  await mkdir(external)
  await symlink(external,join(temp,'alias'),process.platform==='win32'?'junction':'dir')
  await assert.rejects(main(['init',join(temp,'alias','spec')]),/real directory/)
  assert.deepEqual(await readdir(external),[])
})
