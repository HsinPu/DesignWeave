import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,writeFile,readFile,chmod,readdir,stat,symlink} from 'node:fs/promises'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fixture,localCase,httpCase} from './auto-spec-fixture.mjs'
import {prepare,reopen} from '../skills/designweave/scripts/auto-spec-work.mjs'
import {decision,finish} from '../skills/designweave/scripts/auto-spec-deliver.mjs'
import {docPath,prior,guardPath,closedTree} from '../skills/designweave/scripts/auto-spec-target.mjs'
import {transact,recover} from '../skills/designweave/scripts/auto-spec-transaction.mjs'
import {inventory} from '../skills/designweave/scripts/auto-spec-scope.mjs'
import {createProject,openProject} from '../skills/designweave/scripts/spec-project.mjs'
import {digest,json} from '../skills/designweave/scripts/spec-model.mjs'
import {prompt} from '../benchmarks/auto-spec/protocol.mjs'

const update='使用 DesignWeave 更新這份 spec'
const read=path=>readFile(path,'utf8')
const proof=async folder=>({status:'complete',source:digest((await openProject(folder)).data)})
const before=async c=>[await read(join(c.root,'index.html')),await readdir(c.root)]
async function credentials(job){
  await writeFile(join(job.work,'readback.json'),json({input:job.scope.input,source:job.trace.source,
    checks:job.doc.acceptance.map(r=>({id:r.id,verdict:'match',note:'development fixture '+r.id}))}),{flag:'wx'})
}
async function next(c,name,request=update,changes={}){
  const scope=await inventory(c.root,request)
  const data={...c.brief,input:scope.input,...changes}
  const brief=join(c.parent,name+'.json'),work=join(c.parent,name)
  await writeFile(brief,json(data))
  const args=[c.root,request,brief,work],job=await prepare(...args)
  return {job,args}
}
test('AS8 | document permissions, author edits, existing evidence and hard boundaries',async t=>{
  for(const kind of ['extra','unbuilt','changed','formatting','evidence','unknown','junction']){
    const c=await localCase(t),first=await prepare(...c.args),dir=docPath(c.root)
    await mkdir(join(c.root,'docs'))
    if(kind==='junction')await symlink(c.parent,dir,'junction')
    else if(kind==='unknown')await writeFile(dir,'existing file')
    else{
      await createProject(dir,first.doc)
      const path=join(dir,'data/spec.json')
      if(kind==='extra')await writeFile(join(dir,'hand.md'),'preserve')
      if(kind==='unbuilt')await writeFile(path,json({...first.doc,title:'local author edits'}))
      if(kind==='changed')await writeFile(join(dir,'index.html'),'<main>local author edits</main>')
      if(kind==='formatting')await writeFile(path,JSON.stringify(first.doc))
      if(kind==='evidence'){
        const build=join(dir,'data/build.json')
        await writeFile(build,json({...JSON.parse(await read(build)),proof:{existing:true}}))
      }
    }
    const state=await prior(c.root)
    assert.equal(state.status,'protected',kind)
    assert.equal(decision({...first,before:state},{doc:first.doc,report:await proof(first.candidate)}).status,'preserved')
    await assert.rejects(transact({...first,before:state},first.candidate,proof),/permission/)
  }
})
test('AS8 | existing approved revision needs a higher version and a named update',async t=>{
  const c=await localCase(t),first=await prepare(...c.args)
  await createProject(docPath(c.root),{...first.doc,phase:'approved'})
  const decide=async (...args)=>{
    const {job}=await next(c,...args)
    return decision(job,{doc:job.doc,report:await proof(job.candidate)})
  }
  assert.equal((await decide('no-permission',prompt,{version:'0.2.0'})).status,'preserved')
  assert.equal((await decide('same-version',update)).status,'preserved')
  assert.equal((await decide('new-version',update,{version:'0.2.0'})).status,'update')
  const blocked=await next(c,'concurrent')
  await writeFile(join(docPath(c.root),'notes.md'),'human')
  await assert.rejects(reopen(...blocked.args),/Destination changed/)
})
test('AS8 | local transaction restores old bytes and permissions on failure, no blind clobber',async t=>{
  const c=await localCase(t),job=await prepare(...c.args),snapshot=await before(c)
  const fail=await transact(job,job.candidate,async()=>({status:'draft'}))
  assert.equal(fail.status,'restored')
  assert.deepEqual(await before(c),snapshot)
  await createProject(docPath(c.root),job.doc)
  const existing=join(docPath(c.root),'index.html')
  await chmod(existing,0o640)
  const bytes=await read(existing),mode=(await stat(existing)).mode
  const {job:revision}=await next(c,'update',update,{title:'revision'})
  const r=await transact(revision,revision.candidate,async()=>{throw Error('final check failed')})
  assert.equal(r.status,'restored')
  assert.equal(await read(existing),bytes)
  assert.equal((await stat(existing)).mode,mode)
  assert.equal((await prior(c.root)).fingerprint,revision.before.fingerprint)
  assert.equal((await closedTree(revision.candidate)).data.title,'revision')
})
test('AS8 | collision, active lock and concurrent edits cannot be overwritten',async t=>{
  const c=await localCase(t),job=await prepare(...c.args)
  await mkdir(guardPath(c.root),{recursive:true})
  await assert.rejects(transact(job,job.candidate,proof),/EEXIST/)
  const d=await localCase(t),second=await prepare(...d.args)
  await mkdir(docPath(d.root),{recursive:true})
  await writeFile(join(docPath(d.root),'notes.txt'),'author')
  await assert.rejects(transact(second,second.candidate,proof),/Destination changed/)
  assert.equal(await read(join(docPath(d.root),'notes.txt')),'author')
  const z=await localCase(t),third=await prepare(...z.args)
  let name
  const tx=await transact(third,third.candidate,proof,async(stage,i,n)=>{
    if(stage==='written'&&i===1){
      name=n
      await writeFile(join(docPath(z.root),name),'new external content')
      throw Error('interrupted')
    }
  })
  assert.equal(tx.status,'recovery-conflict')
  assert.deepEqual(tx.conflicts,[name])
  assert.equal(await read(join(docPath(z.root),name)),'new external content')
  await assert.rejects(recover(z.root,z.work),/may still be active/)
})
test('AS8 | terminate a writer after two files and use its journal for controlled recovery',async t=>{
  const c=await localCase(t)
  await prepare(...c.args)
  const script=`import {reopen} from './skills/designweave/scripts/auto-spec-work.mjs'
    import {transact} from './skills/designweave/scripts/auto-spec-transaction.mjs'
    const job=await reopen(...JSON.parse(process.argv[1]))
    await transact(job,job.candidate,null,async(s,i)=>{if(s==='written'&&i===1)process.exit(74)})`
  const result=spawnSync(process.execPath,['--input-type=module','-e',script,JSON.stringify(c.args)],{encoding:'utf8',windowsHide:true})
  assert.equal(result.status,74,result.stderr)
  const other=await fixture(t,{'index.html':'external'})
  await assert.rejects(recover(other.root,c.work))
  assert.equal((await recover(c.root,c.work)).status,'restored')
  assert.deepEqual(await readdir(c.root),['index.html'])
  await assert.rejects(recover(c.root,c.work))
})
test('AS8 | installed outcome checks include repair, creation, unchanged replay, protected original and update history',
  {skip:process.env.DW_SPEC_BROWSER!=='1'?'Run with DW_SPEC_BROWSER=1 and system Chromium':false,timeout:360000},async t=>{
  const c=await httpCase(t)
  const baseline=await read(join(c.root,'index.html'))
  c.brief.journeys[0].moves[1].effect='清空搜尋條件，直接要求下一頁。'
  await c.save(c.brief)
  const job=await prepare(...c.args)
  await credentials(job)
  const first=await finish(c.args)
  assert.equal(first.status,'created',JSON.stringify(first))
  assert.equal(first.quality,'complete')
  assert.equal(first.repairs,1)
  assert.equal(first.product,'not-run')
  const state=await prior(c.root)
  assert.match(state.data.flows[0].process[2].branch.detail,/保留/)
  delete c.brief.journeys[0].moves[1].effect
  for(const [name,request,changes,status] of [
    ['same',prompt,{},'unchanged'],['hold',prompt,{title:'新增標題'},'preserved'],['update',update,{title:'新增標題',version:'0.2.0'},'updated']
  ]){
    const revision=await next(c,name,request,changes)
    await credentials(revision.job)
    const r=await finish(revision.args)
    assert.equal(r.status,status,JSON.stringify(r))
    if(status!=='updated')assert.equal((await prior(c.root)).fingerprint,state.fingerprint)
  }
  const after=await prior(c.root)
  assert.equal(after.data.phase,'draft')
  assert.equal(after.data.title,'新增標題')
  assert.equal(after.meta.revisions.length,1)
  assert.equal(await read(join(docPath(c.root),'data/history',after.meta.revisions[0]+'.json')),json(state.data))
  assert.equal(await read(join(c.root,'index.html')),baseline)
})
