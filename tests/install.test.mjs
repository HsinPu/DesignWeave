import {test} from 'node:test'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,readdir,writeFile,mkdir,rm,realpath,symlink,cp,unlink} from 'node:fs/promises'
import {basename,dirname,join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {manage} from '../tools/install.mjs'

async function sandbox(t) {
  const base=await realpath(tmpdir())
  const dir=await mkdtemp(join(base,'dw-check-'))
  t.after(async()=>{
    const root=await realpath(dir)
    assert.equal(dirname(root),base)
    assert.ok(basename(root).startsWith('dw-check-'))
    await rm(root,{recursive:true,force:true,maxRetries:3})
  })
  const project=join(dir,'訂單 範例')
  await mkdir(project)
  const target=join(project,'.agents','skills','designweave')
  return {dir,project,target}
}
test('installer: direct CLI, independent resource paths, upgrade, rollback and removal keep project data',async t=>{
  const {dir,project,target}=await sandbox(t)
  const originals=['DESIGN.md','README.md','evidence.json']
  for(const f of originals)await writeFile(join(project,f),'keep '+f)
  const cli=action=>JSON.parse(execFileSync(process.execPath,['tools/install.mjs',action,project],{encoding:'utf8'}))
  assert.equal(cli('status').status,'absent')
  const installed=cli('install')
  assert.equal(installed.status,'installed')
  assert.equal(cli('install').status,'unchanged')
  const output=JSON.parse(execFileSync(process.execPath,[join(target,'scripts/search.mjs'),'營運台'],{encoding:'utf8',cwd:dir}))
  assert.equal(output.results[0].id,'admin')
  const source=join(dir,'future')
  await cp('skills/designweave',join(source,'skills','designweave'),{recursive:true})
  const original=await readFile(join(target,'SKILL.md'),'utf8')
  await writeFile(join(source,'skills','designweave','SKILL.md'),original+'\nFuture version\n')
  await writeFile(join(source,'package.json'),JSON.stringify({version:'999.0.0'}))
  await mkdir(join(source,'tools'))
  const manifest=JSON.parse(await readFile('tools/release.json','utf8'))
  const record=join(source,'tools','release.json')
  manifest.version='999.0.0'
  await writeFile(record,JSON.stringify(manifest))
  await assert.rejects(manage('upgrade',project,source),/Source file mismatch/)
  assert.equal(await readFile(join(target,'SKILL.md'),'utf8'),original)
  manifest.skill['SKILL.md']=createHash('sha256').update((original+'\nFuture version\n').replaceAll('\r\n','\n')).digest('hex')
  await writeFile(record,JSON.stringify(manifest))
  await assert.rejects(manage('install',project,source),/upgrade/)
  assert.equal((await manage('upgrade',project,source)).version,'999.0.0')
  assert.equal(cli('status').rollback,installed.version)
  assert.match(await readFile(join(target,'SKILL.md'),'utf8'),/Future version/)
  await assert.rejects(manage('upgrade',project),/increase/)
  assert.equal(cli('rollback').version,installed.version)
  assert.equal(await readFile(join(target,'SKILL.md'),'utf8'),original)
  await assert.rejects(manage('rollback',project),/No rollback/)
  assert.equal(cli('remove').status,'removed')
  assert.equal(cli('remove').status,'absent')
  assert.equal(cli('status').status,'absent')
  for(const f of originals) assert.equal(await readFile(join(project,f),'utf8'),'keep '+f)
})
test('installer: never overwrite untracked, edited, unexpected or locked content',async t=>{
  const {project,target}=await sandbox(t)
  const lock=join(project,'.agents','.designweave.lock')
  await mkdir(target,{recursive:true})
  await writeFile(join(target,'SKILL.md'),'handwritten')
  for(const action of ['install','upgrade','remove'])await assert.rejects(manage(action,project),/Unmanaged/)
  assert.equal(await readFile(join(target,'SKILL.md'),'utf8'),'handwritten')
  const second=await sandbox(t)
  await manage('install',second.project)
  const note=join(second.target,'important.txt')
  await writeFile(note,'do not delete')
  await assert.rejects(manage('remove',second.project),/Unmanaged path/)
  assert.equal(await readFile(note,'utf8'),'do not delete')
  await unlink(note)
  await writeFile(join(second.target,'SKILL.md'),'local edit')
  await assert.rejects(manage('upgrade',second.project),/Edited/)
  await assert.rejects(manage('remove',second.project),/Edited/)
  await writeFile(lock,'busy')
  await assert.rejects(manage('install',project),/EEXIST/)
  assert.equal(await readFile(lock,'utf8'),'busy')
})
test('installer: refuse directory junctions, including nested resources',async t=>{
  const {dir,project,target}=await sandbox(t)
  const other=join(dir,'unrelated')
  await mkdir(other)
  const alias=join(project,'.agents')
  await symlink(other,alias,'junction')
  await assert.rejects(manage('install',project),/real directory/)
  await unlink(alias)
  await manage('install',project)
  const file=join(target,'references','outside')
  await symlink(other,file,'junction')
  await assert.rejects(manage('remove',project),/Unmanaged path/)
  await unlink(file)
  assert.equal((await manage('remove',project)).status,'removed')
})

async function migrationSource(dir,version,files){
  const source=join(dir,version)
  const manifest={version,skill:{}}
  for(const [name,text] of Object.entries(files)){
    const destination=join(source,'skills','designweave',name)
    await mkdir(dirname(destination),{recursive:true})
    await writeFile(destination,text)
    manifest.skill[name]=createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex')
  }
  await writeFile(join(source,'package.json'),JSON.stringify({version}))
  await mkdir(join(source,'tools'))
  await writeFile(join(source,'tools','release.json'),JSON.stringify(manifest))
  return source
}
test('P9 | read v1 receipts, compress large previous versions and restore their exact bytes',async t=>{
  for(const large of [false,true]){
    const {dir,project,target}=await sandbox(t)
    const files={'SKILL.md':'開發\r\n'.repeat(large?160000:1),'assets/project.json':'[]\n'.repeat(large?210000:1)}
    const source=await migrationSource(dir,'0.0.1',files)
    await manage('install',project,source)
    const receipt=join(target,'.designweave.json')
    const original=await readFile(receipt)
    assert.equal(JSON.parse(original).schema,'designweave/1')
    const update=await manage('upgrade',project)
    const active=await readFile(receipt)
    const saved=JSON.parse(active)
    assert.equal(saved.schema,large?'designweave/2':'designweave/1')
    assert.ok(active.length<2_000_000)
    assert.equal((await manage('status',project)).rollback,'0.0.1')
    if(large){
      assert.ok(typeof saved.previous==='string')
      const edited=active.toString().replace(saved.previous,saved.previous.slice(0,-8))
      const before=await readFile(join(target,'SKILL.md'))
      await writeFile(receipt,edited)
      for(const op of ['status','rollback','remove'])await assert.rejects(manage(op,project),/damaged receipt/)
      assert.deepEqual(await readFile(join(target,'SKILL.md')),before)
      assert.equal(await readFile(receipt,'utf8'),edited)
      await writeFile(receipt,active)
      assert.equal((await manage('status',project)).version,update.version)
    }
    assert.equal((await manage('rollback',project)).version,'0.0.1')
    assert.deepEqual(await readFile(receipt),original)
    for(const [name,value] of Object.entries(files))assert.equal(await readFile(join(target,name),'utf8'),value)
    await manage('remove',project)
  }
})
test('P9 | excessive previous content stops before a staged installation is written',async t=>{
  const {dir,project,target}=await sandbox(t)
  const big='a'.repeat(1_400_000)
  const source=await migrationSource(dir,'0.0.1',{'SKILL.md':big,'references/style.md':big,'references/rules.md':big})
  await manage('install',project,source)
  const previous=await readFile(join(target,'.designweave.json'),'utf8')
  await assert.rejects(manage('upgrade',project),/rollback budget/)
  assert.equal((await manage('status',project)).version,'0.0.1')
  assert.equal(await readFile(join(target,'.designweave.json'),'utf8'),previous)
  assert.deepEqual(await readdir(join(project,'.agents')),['skills'])
})
