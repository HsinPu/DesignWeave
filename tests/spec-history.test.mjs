import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtemp,writeFile,readFile,rm,mkdir,symlink,readdir} from 'node:fs/promises'
import {main} from '../skills/designweave/scripts/spec.mjs'
import {readJSON} from '../skills/designweave/scripts/spec-io.mjs'
import {json} from '../skills/designweave/scripts/spec-model.mjs'
async function setup(t){
  const temp=await mkdtemp(join(tmpdir(),'dw-versions-'))
  t.after(()=>rm(temp,{recursive:true,force:true}))
  const dir=join(temp,'spec')
  await main(['example','SP-07',dir])
  const source=join(dir,'data/spec.json')
  return {dir,temp,source,base:await readJSON(source),meta:join(dir,'data/build.json'),history:join(dir,'data/history'),
    draft:join(temp,'draft.json'),log:join(dir,'changelog.html')}
}
test('compare stable IDs and order, apply a draft, retain exact prior content and guard archived bytes',async t=>{
  const {dir,source,base,meta,history,draft,log}=await setup(t)
  assert.equal((await readJSON(meta)).revisions,undefined)
  const next=structuredClone(base)
  next.version='0.4.1'
  next.title='<img src=x onerror=bad()>'
  next.requirements.reverse()
  next.requirements[0].priority='P2'
  next.requirements[0].rule='changed rule'
  next.acceptance.splice(1,1)
  for(const point of next.flows[0].process)point.refs=point.refs.filter(id=>id!=='AC-02')
  next.acceptance.push({...next.acceptance[0],id:'AC-20'})
  await writeFile(draft,json(next))
  const diff=await main(['diff',source,draft])
  assert.deepEqual(diff.groups.acceptance,{added:['AC-20'],removed:['AC-02'],modified:[],reordered:false})
  assert.equal(diff.groups.requirements.reordered,true)
  assert.deepEqual(diff.groups.requirements.modified.map(m=>m.id),['FR-10'])
  assert.ok(diff.groups.requirements.modified[0].fields.includes('rule'))
  assert.deepEqual((await main(['update',dir,draft])).delta,diff)
  assert.equal((await readJSON(meta)).revisions,undefined)
  assert.deepEqual((await main(['update',dir,draft,'--apply'])).delta,diff)
  const snap=join(history,(await readdir(history))[0])
  assert.deepEqual(await readJSON(snap),base)
  const html=await readFile(log,'utf8')
  for(const key of ['版本比較','功能需求 · 排序','驗收條件 · 移除','AC-02','FR-10','AC-20'])assert.ok(html.includes(key))
  await writeFile(source,JSON.stringify(next))
  await main(['build',dir])
  assert.deepEqual(await readFile(log,'utf8'),html)
  await writeFile(source,json({...next,title:'Final'}))
  await main(['build',dir])
  assert.equal((await readJSON(meta)).revisions.length,2)
  assert.match(await readFile(log,'utf8'),/&lt;img src=x/)
  assert.ok((await main(['check',dir])).consistent)
  await writeFile(snap,'tamper')
  await assert.rejects(main(['check',dir]),/Changed prior/)
  await assert.rejects(main(['build',dir]),/Changed prior/)
  assert.equal(await readFile(snap,'utf8'),'tamper')
})
test('history paths reject aliases and malformed indexes, leaving sources and external data intact',async t=>{
  const {dir,temp,source,base,meta,history}=await setup(t)
  const other=join(temp,'other')
  await mkdir(other)
  await symlink(other,history,process.platform==='win32'?'junction':'dir')
  await writeFile(source,json({...base,title:'revision'}))
  await assert.rejects(main(['build',dir]),/real directory/)
  assert.deepEqual(await readdir(other),[])
  await writeFile(source,json(base))
  await writeFile(meta,json({...await readJSON(meta),revisions:['../../bad']}))
  await assert.rejects(main(['check',dir]),/Invalid revision/)
})
