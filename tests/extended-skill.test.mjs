import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtemp,readFile,realpath,rm,writeFile} from 'node:fs/promises'
import {basename,dirname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {manage} from '../tools/install.mjs'
import {loadIndex,lookup,textBudget} from '../skills/designweave/scripts/cases.mjs'
import {workflows} from '../skills/designweave/scripts/extended-cases.mjs'

const rows=JSON.parse(await readFile(new URL('../library/extended/workflows.json',import.meta.url)))
const {catalog}=await loadIndex()

test('Workflow lookup | every installed ID and task maps to its approved source and a distinct check',async t=>{
  const root=await realpath(tmpdir())
  const dir=await mkdtemp(join(root,'dw-extended-'))
  t.after(async()=>{
    const target=await realpath(dir)
    assert.equal(dirname(target),root)
    assert.ok(basename(target).startsWith('dw-extended-'))
    await rm(target,{recursive:true,force:true,maxRetries:3})
  })
  await manage('install',dir)
  const skill=join(dir,'.agents','skills','designweave')
  const script=join(skill,'scripts','extended-cases.mjs')
  const installed=await import(pathToFileURL(script))
  assert.equal(rows.length,81)
  assert.equal(new Set(rows.map(row=>row.accept)).size,81)
  for(const row of rows){
    const original=catalog.entries.find(v=>v.id===row.id)
    const result=await installed.workflows({mode:'redesign',caseId:row.id,requiredDevices:['desktop','mobile']})
    assert.equal(result.status,'matched',row.id)
    assert.equal(result.catalogVersion,catalog.catalogVersion)
    assert.equal(result.access,'summary-only')
    assert.equal(result.items.length,1)
    const item=result.items[0]
    for(const field of ['version','avoidWhen','id','title'])assert.equal(item[field],original[field])
    for(const field of ['action','task','accept','recover','result','pattern'])assert.equal(item[field],row[field])
    assert.equal(item.example,'examples/extended/index.html?case='+row.id)
    assert.equal((await installed.workflows({text:row.task})).items[0]?.id,row.id)
  }
  const cli=(args,input,expected=0)=>{
    const result=spawnSync(process.execPath,[script,...args],{input,cwd:dir,encoding:'utf8'})
    assert.equal(result.status,expected,result.stderr+result.stdout)
    return JSON.parse(result.stdout)
  }
  assert.equal(cli(['--case','beacon']).items[0].id,'beacon')
  assert.equal(cli(['--json'],'{"text":"後臺 訂單"}').items[0].id,'filters')
  assert.equal(cli(['--case','../secrets'],undefined,2).status,'invalid-query')
  assert.equal(cli(['--json'],'[]',2).status,'invalid-query')
  assert.equal(cli(['--json'],' '.repeat(8193),2).status,'invalid-query')
  assert.equal(cli(['--project-rule']).status,'project-rule')
  const index=join(skill,'assets','extended-cases.json')
  const data=await readFile(index)
  await writeFile(index,Buffer.concat([data,Buffer.from(' ')]))
  assert.equal(cli(['--case','beacon'],undefined,2).status,'index-unavailable')
  assert.equal(cli(['--skip']).status,'skipped')
  await writeFile(index,data)
  await writeFile(join(skill,'assets','cases.json'),'{}')
  assert.equal(cli(['--case','beacon'],undefined,2).status,'index-unavailable')
  assert.equal(cli(['--json'],'{"mode":"memory"}').status,'skipped')
})

test('Workflow lookup | bilingual filters, action exclusions and mode boundaries preserve the original ranking',async()=>{
  const query={mode:'create',actions:['host-trends','host-ack'],page:'fleet'}
  const before=await lookup(query)
  assert.equal(before.items[0].id,'beacon')
  for(const [text,id] of [['server 交班','beacon'],['video timeline','cutline'],['login passkey','keyring'],
    ['ＳＡＡＳ 會議','slotty'],['導播 直播','cuecast'],['後臺 庫存 訂單','filters']]){
    const result=await workflows({text})
    assert.equal(result.items[0]?.id,id,text)
  }
  const list=await workflows({text:'SaaS',limit:5})
  assert.equal(list.items.length,5)
  assert.ok(Buffer.byteLength(JSON.stringify(list)+'\n')<=textBudget)
  for(const spec of [{mode:'memory'},{skip:true},{mode:'fix'},{mode:'audit',compare:false}])
    assert.equal((await workflows({caseId:'beacon',...spec})).status,'skipped')
  assert.equal((await workflows({caseId:'beacon',mode:'audit',compare:true})).status,'matched')
  assert.equal((await workflows({caseId:'beacon',projectRule:true})).status,'project-rule')
  for(const spec of [{text:'不要登入'},{text:'no video'},{caseId:'not-an-id'},{text:'unrelated task'},
    {caseId:'beacon',excludeActions:['host-ack']},{text:'server 交班',excludeActions:['host-ack']}]){
    const result=await workflows(spec)
    assert.equal(result.status,'no-match')
    assert.deepEqual(result.items,[])
  }
  for(const spec of [{},{caseId:'beacon',text:'server'},{limit:0,text:'saas'},{text:' '},{caseId:'../beacon'},
    {text:'https://example.com'},{text:'xx@example.org'},{text:'secret abc'},{text:'s'.repeat(161)},
    {mode:'fix',compare:1},{caseId:'filters',excludeActions:['unknown']},{caseId:'filters',primaryDevice:'watch'},
    {text:'server',project:'elsewhere'},{text:'-'.repeat(3),limit:9}]){
    const result=await workflows(spec)
    assert.equal(result.status,'invalid-query')
    assert.equal(result.access,'none')
  }
  assert.deepEqual(await lookup(query),before)
})
